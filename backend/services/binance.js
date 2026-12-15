const WebSocket = require('ws');
const axios = require('axios');

class BinanceService {
  constructor(symbol = 'BTCUSDT', interval = '1m') {
    this.symbol = symbol;
    this.interval = interval;
    this.wsUrl = `wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@kline_${interval}`;
    this.ws = null;
    this.klines = [];
    this.currentPrice = 0;
    this.currentCandle = null;
  }

  connect() {
    console.log(`🔌 Conectando a Binance WebSocket: ${this.wsUrl}`);
    
    this.ws = new WebSocket(this.wsUrl);
    
    this.ws.on('open', () => {
      console.log('✅ Conectado a Binance WebSocket');
    });
    
    this.ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data);
        if (msg.k) {
          const k = msg.k;
          const candle = {
            time: k.t,
            open: parseFloat(k.o),
            high: parseFloat(k.h),
            low: parseFloat(k.l),
            close: parseFloat(k.c),
            volume: parseFloat(k.v),
            isClosed: k.x
          };
          
          this.currentPrice = candle.close;
          
          // Si la vela está cerrada, agregarla al historial
          if (candle.isClosed) {
            this.klines.push(candle);
            // Mantener solo las últimas 500 velas
            if (this.klines.length > 500) {
              this.klines.shift();
            }
            this.currentCandle = null;
          } else {
            // Actualizar la vela actual
            this.currentCandle = candle;
          }
        }
      } catch (err) {
        console.error('Error procesando mensaje:', err);
      }
    });
    
    this.ws.on('error', (err) => {
      console.error('❌ Error WebSocket:', err.message);
    });
    
    this.ws.on('close', () => {
      console.log('🔌 WebSocket cerrado. Reconectando en 5s...');
      setTimeout(() => this.connect(), 5000);
    });
    
    // Cargar velas históricas iniciales
    this.loadHistoricalKlines();
  }

  async loadHistoricalKlines() {
    try {
      const url = `https://api.binance.com/api/v3/klines?symbol=${this.symbol}&interval=${this.interval}&limit=200`;
      const { data } = await axios.get(url);
      
      this.klines = data.map(k => ({
        time: k[0],
        open: parseFloat(k[1]),
        high: parseFloat(k[2]),
        low: parseFloat(k[3]),
        close: parseFloat(k[4]),
        volume: parseFloat(k[5]),
        isClosed: true
      }));
      
      console.log(`📊 ${this.klines.length} velas históricas cargadas`);
    } catch (err) {
      console.error('Error cargando velas históricas:', err.message);
    }
  }

  getCurrentPrice() {
    return this.currentPrice;
  }

  getKlines() {
    // 1. Combinar historial con la vela actual (si existe)
    let allData = [...this.klines];
    if (this.currentCandle) {
      allData.push(this.currentCandle);
    }
    
    // 2. Eliminar duplicados basados en el timestamp (time)
    const uniqueData = allData.filter((v, i, a) => 
      a.findIndex(t => t.time === v.time) === i
    );

    // 3. Ordenar estrictamente de forma ASCENDENTE por tiempo (Requisito de TradingView)
    uniqueData.sort((a, b) => a.time - b.time);

    return uniqueData;
  }
}

module.exports = { BinanceService };