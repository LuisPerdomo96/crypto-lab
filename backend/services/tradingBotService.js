class TradingBotService {
  constructor(mlService, telegramService, binanceServices) {
    this.mlService = mlService;
    this.telegramService = telegramService;
    this.binanceServices = binanceServices;
    this.activePositions = {};
    this.tradingHistory = [];
    this.paperTrading = true; // Modo paper trading por defecto
    this.enabled = false;
  }

  // ============================================
  // ACTIVAR/DESACTIVAR BOT
  // ============================================
  toggleBot(enabled) {
    this.enabled = enabled;
    console.log(`🤖 Trading Bot ${enabled ? 'ACTIVADO' : 'DESACTIVADO'}`);
    return { success: true, enabled };
  }

  // ============================================
  // MODO PAPER TRADING
  // ============================================
  setPaperTrading(mode) {
    this.paperTrading = mode;
    console.log(`📝 Modo ${mode ? 'PAPER TRADING' : 'REAL'} activado`);
    return { success: true, paperTrading: mode };
  }

  // ============================================
  // EJECUTAR ANÁLISIS Y SEÑALES
  // ============================================
  async analyzeAndTrade(symbol) {
    if (!this.enabled) {
      return { error: 'Bot desactivado' };
    }

    try {
      const service = this.binanceServices[symbol + 'USDT'];
      if (!service) {
        return { error: `Servicio ${symbol} no encontrado` };
      }

      const klines = service.getKlines();
      const currentPrice = service.getCurrentPrice();

      // 1. Predicción ML
      const mlPrediction = await this.mlService.predictNextMovement(symbol, klines);
      if (mlPrediction.error) {
        return mlPrediction;
      }

      // 2. Verificar si hay posición activa
      const position = this.activePositions[symbol];
      
      // 3. Decisión de trading
      if (mlPrediction.signal === 'BUY' && mlPrediction.confidence > 75 && !position) {
        // NUEVA COMPRA
        await this.executeBuy(symbol, mlPrediction);
      } else if (mlPrediction.signal === 'SELL' && position) {
        // CERRAR POSICIÓN
        await this.executeSell(symbol, mlPrediction);
      } else if (position) {
        // VERIFICAR STOP LOSS / TAKE PROFIT
        await this.checkPosition(symbol, position, currentPrice);
      }

      return {
        symbol,
        mlPrediction,
        hasPosition: !!position,
        paperTrading: this.paperTrading
      };
    } catch (err) {
      console.error('❌ Error en analyzeAndTrade:', err.message);
      return { error: err.message };
    }
  }

  // ============================================
  // EJECUTAR COMPRA
  // ============================================
  async executeBuy(symbol, mlData) {
    const trade = {
      symbol,
      type: 'BUY',
      entryPrice: mlData.currentPrice,
      amount: 0.001, // Ejemplo: 0.001 BTC
      targetPrice: mlData.action?.targetPrice,
      stopLoss: mlData.action?.stopLoss,
      confidence: mlData.confidence,
      timestamp: new Date().toISOString(),
      paperTrading: this.paperTrading
    };

    // Guardar posición
    this.activePositions[symbol] = trade;
    this.tradingHistory.push(trade);

    console.log(`🟢 COMPRA ${symbol}: $${trade.entryPrice} (confianza: ${trade.confidence}%)`);

    // Enviar alerta por Telegram
    await this.telegramService.sendBuyAlert(symbol, {
      currentPrice: trade.entryPrice,
      targetPrice: trade.targetPrice,
      stopLoss: trade.stopLoss,
      confidence: trade.confidence,
      reason: mlData.action?.reason
    });

    return trade;
  }

  // ============================================
  // EJECUTAR VENTA
  // ============================================
  async executeSell(symbol, mlData) {
    const position = this.activePositions[symbol];
    if (!position) {
      return { error: 'No hay posición activa' };
    }

    const pnl = ((mlData.currentPrice - position.entryPrice) / position.entryPrice) * 100;
    
    const trade = {
      symbol,
      type: 'SELL',
      exitPrice: mlData.currentPrice,
      entryPrice: position.entryPrice,
      pnl,
      timestamp: new Date().toISOString()
    };

    // Cerrar posición
    delete this.activePositions[symbol];
    this.tradingHistory.push(trade);

    console.log(`🔴 VENTA ${symbol}: $${trade.exitPrice} (P&L: ${pnl.toFixed(2)}%)`);

    // Enviar alerta por Telegram
    await this.telegramService.sendSellAlert(symbol, {
      currentPrice: trade.exitPrice,
      reason: `P&L: ${pnl.toFixed(2)}% - ${mlData.action?.reason || ''}`
    });

    return trade;
  }

  // ============================================
  // VERIFICAR POSICIÓN (SL/TP)
  // ============================================
  async checkPosition(symbol, position, currentPrice) {
    // Verificar Take Profit
    if (position.targetPrice && currentPrice >= position.targetPrice) {
      console.log(`✅ TAKE PROFIT ${symbol}: $${currentPrice}`);
      await this.executeSell(symbol, { currentPrice, action: { reason: 'Take Profit alcanzado' } });
      return;
    }

    // Verificar Stop Loss
    if (position.stopLoss && currentPrice <= position.stopLoss) {
      console.log(`🛑 STOP LOSS ${symbol}: $${currentPrice}`);
      await this.executeSell(symbol, { currentPrice, action: { reason: 'Stop Loss activado' } });
      return;
    }

    // Verificar caída brusca (oportunidad de compra adicional)
    const dropPercent = ((currentPrice - position.entryPrice) / position.entryPrice) * 100;
    if (dropPercent < -3) {
      await this.telegramService.sendDropAlert(symbol, {
        currentPrice,
        change24h: dropPercent,
        rsi: 30 // Simplificado
      });
    }
  }

  // ============================================
  // OBTENER ESTADÍSTICAS
  // ============================================
  getStats() {
    const totalTrades = this.tradingHistory.filter(t => t.type === 'SELL').length;
    const winningTrades = this.tradingHistory.filter(t => t.type === 'SELL' && t.pnl > 0).length;
    const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;
    
    const totalPnl = this.tradingHistory
      .filter(t => t.type === 'SELL')
      .reduce((sum, t) => sum + (t.pnl || 0), 0);

    return {
      enabled: this.enabled,
      paperTrading: this.paperTrading,
      activePositions: Object.keys(this.activePositions).length,
      totalTrades,
      winningTrades,
      winRate: Math.round(winRate * 100) / 100,
      totalPnl: Math.round(totalPnl * 100) / 100,
      history: this.tradingHistory.slice(-20) // Últimos 20 trades
    };
  }

  // ============================================
  // RESET
  // ============================================
  reset() {
    this.activePositions = {};
    this.tradingHistory = [];
    console.log('🗑️  Trading Bot reseteado');
    return { success: true };
  }
}

module.exports = { TradingBotService };