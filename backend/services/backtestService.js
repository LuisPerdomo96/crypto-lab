const axios = require('axios');
const { calculateRSI, calculateMACD, calculateBollingerBands } = require('./indicators');

class BacktestService {
  constructor() {
    this.binanceUrl = 'https://api.binance.com/api/v3';
  }

  async getHistoricalKlines(symbol, interval, startTime, endTime, limit = 1000) {
    try {
      const { data } = await axios.get(`${this.binanceUrl}/klines`, {
        params: {
          symbol: symbol + 'USDT',
          interval,
          startTime,
          endTime,
          limit: Math.min(limit, 1000)
        },
        timeout: 15000
      });

      return data.map(k => ({
        time: k[0],
        open: parseFloat(k[1]),
        high: parseFloat(k[2]),
        low: parseFloat(k[3]),
        close: parseFloat(k[4]),
        volume: parseFloat(k[5])
      }));
    } catch (err) {
      console.error('Error obteniendo klines históricos:', err.message);
      return [];
    }
  }

  calculateIndicators(klines) {
    const closes = klines.map(k => k.close);

    return klines.map((kline, index) => ({
      ...kline,
      rsi: index >= 14 ? calculateRSI(closes.slice(0, index + 1), 14) : null,
      macd: index >= 26 ? calculateMACD(closes.slice(0, index + 1)) : null,
      bollinger: index >= 20 ? calculateBollingerBands(closes.slice(0, index + 1), 20, 2) : null
    }));
  }

  async runBacktest(strategy) {
    const {
      symbol = 'BTC',
      interval = '1h',
      days = 30,
      initialBalance = 10000,
      stopLossPercent = 2,
      takeProfitPercent = 4,
      positionSize = 0.1
    } = strategy;

    console.log(`🔍 Iniciando backtest para ${symbol}...`);

    const endTime = Date.now();
    const startTime = endTime - (days * 24 * 60 * 60 * 1000);

    const klines = await this.getHistoricalKlines(symbol, interval, startTime, endTime, 1000);
    if (klines.length === 0) {
      return { error: 'No se pudieron obtener datos históricos' };
    }

    console.log(`📊 ${klines.length} velas obtenidas`);

    const data = this.calculateIndicators(klines);

    const trades = [];
    let balance = initialBalance;
    let position = 0;
    let entryPrice = 0;
    let entryTime = null;
    let investedAmount = 0; // NUEVO: Rastrear cuánto dinero está invertido
    let maxDrawdown = 0;
    let peakBalance = initialBalance;

    for (let i = 0; i < data.length; i++) {
      const candle = data[i];
      const prevCandle = data[i - 1];

      // Verificar si hay posición abierta
      if (position > 0) {
        const pnlPercent = ((candle.close - entryPrice) / entryPrice) * 100;

        // Verificar stop loss
        if (pnlPercent <= -stopLossPercent) {
          const tradeValue = position * candle.close;
          const pnl = tradeValue - investedAmount;
          
          // ✅ CORRECCIÓN: Sumar solo el valor de la venta (que incluye la ganancia/pérdida)
          balance += tradeValue;
          
          trades.push({
            type: 'SELL',
            entryTime,
            exitTime: candle.time,
            entryPrice,
            exitPrice: candle.close,
            amount: position,
            investedAmount,
            pnl,
            pnlPercent,
            reason: 'STOP_LOSS'
          });

          position = 0;
          entryPrice = 0;
          entryTime = null;
          investedAmount = 0;
        }
        // Verificar take profit
        else if (pnlPercent >= takeProfitPercent) {
          const tradeValue = position * candle.close;
          const pnl = tradeValue - investedAmount;
          
          // ✅ CORRECCIÓN: Sumar solo el valor de la venta
          balance += tradeValue;
          
          trades.push({
            type: 'SELL',
            entryTime,
            exitTime: candle.time,
            entryPrice,
            exitPrice: candle.close,
            amount: position,
            investedAmount,
            pnl,
            pnlPercent,
            reason: 'TAKE_PROFIT'
          });

          position = 0;
          entryPrice = 0;
          entryTime = null;
          investedAmount = 0;
        }
      }

      // Verificar señal de compra (si no hay posición)
      if (position === 0 && this.checkEntrySignal(candle, prevCandle, strategy)) {
        const tradeAmount = balance * positionSize;
        
        // ✅ CORRECCIÓN: Verificar que haya suficiente balance
        if (tradeAmount > balance) continue;
        
        const amount = tradeAmount / candle.close;
        
        // ✅ CORRECCIÓN: Restar el monto invertido del balance
        balance -= tradeAmount;
        investedAmount = tradeAmount;
        
        position = amount;
        entryPrice = candle.close;
        entryTime = candle.time;
      }

      // Actualizar peak y drawdown
      const currentEquity = balance + (position * candle.close);
      if (currentEquity > peakBalance) {
        peakBalance = currentEquity;
      }
      const drawdown = ((peakBalance - currentEquity) / peakBalance) * 100;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }

    // Cerrar posición final si está abierta
    if (position > 0 && data.length > 0) {
      const lastCandle = data[data.length - 1];
      const tradeValue = position * lastCandle.close;
      const pnl = tradeValue - investedAmount;
      const pnlPercent = ((lastCandle.close - entryPrice) / entryPrice) * 100;
      
      // ✅ CORRECCIÓN: Sumar el valor de la venta
      balance += tradeValue;
      
      trades.push({
        type: 'SELL',
        entryTime,
        exitTime: lastCandle.time,
        entryPrice,
        exitPrice: lastCandle.close,
        amount: position,
        investedAmount,
        pnl,
        pnlPercent,
        reason: 'CLOSE_POSITION'
      });
    }

    const metrics = this.calculateMetrics(trades, initialBalance, balance, maxDrawdown);

    console.log(`✅ Backtest completado: ${trades.length} trades`);
    console.log(`💰 Balance final: $${balance.toFixed(2)} (Inicial: $${initialBalance})`);

    return {
      symbol,
      interval,
      days,
      initialBalance,
      finalBalance: Math.round(balance * 100) / 100,
      totalReturn: Math.round(((balance - initialBalance) / initialBalance) * 100 * 100) / 100,
      trades,
      metrics,
      tradesCount: trades.length,
      timestamp: new Date().toISOString()
    };
  }

  checkEntrySignal(candle, prevCandle, strategy) {
    const { useRSI, useMACD, useBollinger, rsiOversold = 30, rsiOverbought = 70 } = strategy;

    let signal = false;

    if (useRSI && candle.rsi !== null) {
      if (candle.rsi < rsiOversold) {
        signal = true;
      }
    }

    if (useMACD && candle.macd !== null && prevCandle?.macd !== null) {
      if (candle.macd.macd > candle.macd.signal && 
          prevCandle.macd.macd <= prevCandle.macd.signal) {
        signal = true;
      }
    }

    if (useBollinger && candle.bollinger !== null) {
      if (candle.low <= candle.bollinger.lower) {
        signal = true;
      }
    }

    if (!useRSI && !useMACD && !useBollinger) {
      if (candle.rsi !== null && candle.rsi < 30) {
        signal = true;
      }
    }

    return signal;
  }

  calculateMetrics(trades, initialBalance, finalBalance, maxDrawdown) {
    if (trades.length === 0) {
      return {
        winRate: 0,
        profitFactor: 0,
        totalPnl: 0,
        avgPnl: 0,
        maxDrawdown: 0,
        sharpeRatio: 0,
        bestTrade: 0,
        worstTrade: 0,
        avgTradeDuration: 0,
        consecutiveWins: 0,
        consecutiveLosses: 0
      };
    }

    const winningTrades = trades.filter(t => t.pnl > 0);
    const losingTrades = trades.filter(t => t.pnl < 0);
    
    const totalProfit = winningTrades.reduce((sum, t) => sum + t.pnl, 0);
    const totalLoss = Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0));
    
    const winRate = (winningTrades.length / trades.length) * 100;
    const profitFactor = totalLoss > 0 ? totalProfit / totalLoss : totalProfit > 0 ? 999 : 0;
    
    const pnls = trades.map(t => t.pnl);
    const bestTrade = Math.max(...pnls);
    const worstTrade = Math.min(...pnls);
    const avgPnl = pnls.reduce((a, b) => a + b, 0) / pnls.length;

    const durations = trades
      .filter(t => t.entryTime && t.exitTime)
      .map(t => (t.exitTime - t.entryTime) / (1000 * 60 * 60));
    const avgDuration = durations.length > 0 
      ? durations.reduce((a, b) => a + b, 0) / durations.length 
      : 0;

    let maxConsecutiveWins = 0;
    let maxConsecutiveLosses = 0;
    let currentWins = 0;
    let currentLosses = 0;

    for (const trade of trades) {
      if (trade.pnl > 0) {
        currentWins++;
        currentLosses = 0;
        maxConsecutiveWins = Math.max(maxConsecutiveWins, currentWins);
      } else {
        currentLosses++;
        currentWins = 0;
        maxConsecutiveLosses = Math.max(maxConsecutiveLosses, currentLosses);
      }
    }

    const returns = trades.map(t => t.pnlPercent);
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const stdDev = Math.sqrt(
      returns.map(r => Math.pow(r - avgReturn, 2)).reduce((a, b) => a + b, 0) / returns.length
    );
    const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(365) : 0;

    return {
      winRate: Math.round(winRate * 100) / 100,
      profitFactor: Math.round(profitFactor * 100) / 100,
      totalPnl: Math.round((finalBalance - initialBalance) * 100) / 100,
      avgPnl: Math.round(avgPnl * 100) / 100,
      maxDrawdown: Math.round(maxDrawdown * 100) / 100,
      sharpeRatio: Math.round(sharpeRatio * 100) / 100,
      bestTrade: Math.round(bestTrade * 100) / 100,
      worstTrade: Math.round(worstTrade * 100) / 100,
      avgTradeDuration: Math.round(avgDuration * 100) / 100,
      consecutiveWins: maxConsecutiveWins,
      consecutiveLosses: maxConsecutiveLosses,
      totalTrades: trades.length,
      winningTrades: winningTrades.length,
      losingTrades: losingTrades.length
    };
  }

  getPredefinedStrategies() {
    return [
      {
        id: 'rsi_oversold',
        name: 'RSI Sobreventa',
        description: 'Compra cuando RSI < 30, venta en TP/SL',
        useRSI: true,
        useMACD: false,
        useBollinger: false,
        rsiOversold: 30,
        rsiOverbought: 70,
        stopLossPercent: 2,
        takeProfitPercent: 4
      },
      {
        id: 'macd_crossover',
        name: 'Cruce MACD',
        description: 'Compra en cruce alcista de MACD',
        useRSI: false,
        useMACD: true,
        useBollinger: false,
        stopLossPercent: 3,
        takeProfitPercent: 6
      },
      {
        id: 'bollinger_bounce',
        name: 'Rebote Bollinger',
        description: 'Compra cuando precio toca banda inferior',
        useRSI: false,
        useMACD: false,
        useBollinger: true,
        stopLossPercent: 2.5,
        takeProfitPercent: 5
      },
      {
        id: 'combined_conservative',
        name: 'Combinada Conservadora',
        description: 'RSI + MACD + Bollinger (señales fuertes)',
        useRSI: true,
        useMACD: true,
        useBollinger: true,
        rsiOversold: 35,
        stopLossPercent: 2,
        takeProfitPercent: 5
      }
    ];
  }
}

module.exports = { BacktestService };