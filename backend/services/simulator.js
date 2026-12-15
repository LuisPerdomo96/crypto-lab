const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '../data/trades.json');

class SimulatorService {
  constructor() {
    this.initialBalance = 10000;
    this.portfolio = this.loadPortfolio();
  }

  loadPortfolio() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        return data;
      }
    } catch (err) {
      console.error('Error cargando portafolio:', err.message);
    }
    
    // Portafolio inicial
    return {
      initialBalance: this.initialBalance,
      balance: this.initialBalance,
      position: 0,
      trades: []
    };
  }

  savePortfolio() {
    try {
      const dir = path.dirname(DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.portfolio, null, 2));
    } catch (err) {
      console.error('Error guardando portafolio:', err.message);
    }
  }

  executeTrade(type, amount, price, reason = '') {
    if (type === 'BUY') {
      const cost = price * amount;
      if (cost > this.portfolio.balance) {
        throw new Error(`Saldo insuficiente. Tienes $${this.portfolio.balance.toFixed(2)}`);
      }
      
      this.portfolio.balance -= cost;
      this.portfolio.position += amount;
      
      const trade = {
        id: Date.now(),
        type: 'BUY',
        amount,
        price,
        total: cost,
        reason,
        date: new Date().toISOString()
      };
      
      this.portfolio.trades.push(trade);
      this.savePortfolio();
      return trade;
      
    } else if (type === 'SELL') {
      if (amount > this.portfolio.position) {
        throw new Error(`Posición insuficiente. Tienes ${this.portfolio.position.toFixed(6)}`);
      }
      
      const revenue = price * amount;
      this.portfolio.balance += revenue;
      this.portfolio.position -= amount;
      
      // Calcular P&L de esta venta
      const avgBuyPrice = this.calculateAvgBuyPrice();
      const pnl = (price - avgBuyPrice) * amount;
      const pnlPercent = (pnl / (avgBuyPrice * amount)) * 100;
      
      const trade = {
        id: Date.now(),
        type: 'SELL',
        amount,
        price,
        total: revenue,
        pnl: Math.round(pnl * 100) / 100,
        pnlPercent: Math.round(pnlPercent * 100) / 100,
        reason,
        date: new Date().toISOString()
      };
      
      this.portfolio.trades.push(trade);
      this.savePortfolio();
      return trade;
    }
    
    throw new Error('Tipo de operación inválido');
  }

  calculateAvgBuyPrice() {
    const buys = this.portfolio.trades.filter(t => t.type === 'BUY');
    if (buys.length === 0) return 0;
    
    const totalCost = buys.reduce((sum, t) => sum + t.total, 0);
    const totalAmount = buys.reduce((sum, t) => sum + t.amount, 0);
    
    return totalAmount > 0 ? totalCost / totalAmount : 0;
  }

  getPortfolio() {
    return this.portfolio;
  }

  getTrades() {
    return this.portfolio.trades;
  }

  getStats() {
    const trades = this.portfolio.trades;
    const sells = trades.filter(t => t.type === 'SELL');
    
    if (sells.length === 0) {
      return {
        totalTrades: trades.length,
        winRate: 0,
        profitFactor: 0,
        totalPnl: 0,
        avgPnl: 0,
        maxDrawdown: 0,
        bestTrade: 0,
        worstTrade: 0
      };
    }
    
    const wins = sells.filter(t => t.pnl > 0);
    const losses = sells.filter(t => t.pnl < 0);
    
    const totalProfit = wins.reduce((sum, t) => sum + t.pnl, 0);
    const totalLoss = Math.abs(losses.reduce((sum, t) => sum + t.pnl, 0));
    
    const pnls = sells.map(t => t.pnl);
    const maxDrawdown = this.calculateMaxDrawdown();
    
    return {
      totalTrades: trades.length,
      completedTrades: sells.length,
      winRate: (wins.length / sells.length) * 100,
      profitFactor: totalLoss > 0 ? totalProfit / totalLoss : totalProfit,
      totalPnl: Math.round(sells.reduce((sum, t) => sum + t.pnl, 0) * 100) / 100,
      avgPnl: Math.round((sells.reduce((sum, t) => sum + t.pnl, 0) / sells.length) * 100) / 100,
      maxDrawdown: Math.round(maxDrawdown * 100) / 100,
      bestTrade: Math.round(Math.max(...pnls) * 100) / 100,
      worstTrade: Math.round(Math.min(...pnls) * 100) / 100,
      wins: wins.length,
      losses: losses.length
    };
  }

  calculateMaxDrawdown() {
    let peak = this.initialBalance;
    let maxDrawdown = 0;
    let balance = this.initialBalance;
    
    for (const trade of this.portfolio.trades) {
      if (trade.type === 'BUY') {
        balance -= trade.total;
      } else if (trade.type === 'SELL') {
        balance += trade.total;
        if (balance > peak) peak = balance;
        const drawdown = ((peak - balance) / peak) * 100;
        if (drawdown > maxDrawdown) maxDrawdown = drawdown;
      }
    }
    
    return maxDrawdown;
  }

  reset() {
    this.portfolio = {
      initialBalance: this.initialBalance,
      balance: this.initialBalance,
      position: 0,
      trades: []
    };
    this.savePortfolio();
  }
}

module.exports = { SimulatorService };