const axios = require('axios');

class CoinalyzeService {
  constructor() {
    this.apiKey = process.env.COINALYZE_API_KEY || null;
    this.baseUrl = 'https://api.coinalyze.net/v1';
    this.cache = {};
    this.cacheTimeout = 2 * 60 * 1000; // 2 minutos
    
    // ✅ CORREGIDO: Formato correcto de símbolos para Coinalyze
    this.symbolMap = {
      'BTC': 'BTCUSDT_PERP.A',
      'ETH': 'ETHUSDT_PERP.A',
      'SOL': 'SOLUSDT_PERP.A',
      'BNB': 'BNBUSDT_PERP.A',
      'XRP': 'XRPUSDT_PERP.A'
    };
  }

  // ============================================
  // OPEN INTEREST ACTUAL
  // ============================================
  async getOpenInterest(symbol) {
    const cacheKey = `oi_${symbol}`;
    
    if (this.cache[cacheKey] && (Date.now() - this.cache[cacheKey].timestamp) < this.cacheTimeout) {
      return this.cache[cacheKey].data;
    }

    try {
      if (!this.apiKey) {
        console.log('⚠️  Sin API key de Coinalyze, usando mock');
        const mockData = this.generateMockData(symbol);
        this.cache[cacheKey] = { data: mockData, timestamp: Date.now() };
        return mockData;
      }

      const coinalyzeSymbol = this.symbolMap[symbol];
      if (!coinalyzeSymbol) {
        console.log(`⚠️  ${symbol} no soportado en Coinalyze`);
        return this.generateMockData(symbol);
      }

      // ✅ ENDPOINT CORRECTO
      const { data } = await axios.get(`${this.baseUrl}/open-interest`, {
        params: {
          symbols: coinalyzeSymbol,
          convert_to_usd: 'true'
        },
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {},
        timeout: 10000
      });

      if (!data || !data.data || data.data.length === 0) {
        console.log(`⚠️  Sin datos OI para ${symbol}, usando mock`);
        return this.generateMockData(symbol);
      }

      const latest = data.data[0];
      
      const metrics = {
        openInterest: latest.openInterest || latest.open_interest || 0,
        oiChange24h: latest.openInterestChange24hPercent || latest.open_interest_change_24h_percent || 0,
        fundingRate: latest.fundingRate || latest.funding_rate || 0,
        timestamp: latest.t ? new Date(latest.t * 1000).toISOString() : new Date().toISOString()
      };

      this.cache[cacheKey] = { data: metrics, timestamp: Date.now() };
      console.log(`✅ OI ${symbol}: $${(metrics.openInterest / 1e6).toFixed(2)}M (24h: ${metrics.oiChange24h}%)`);
      return metrics;
    } catch (err) {
      console.error(`❌ Error OI ${symbol}:`, err.response?.status, err.message);
      return this.generateMockData(symbol);
    }
  }

  // ============================================
  // FUNDING RATE ACTUAL
  // ============================================
  async getFundingRate(symbol) {
    try {
      if (!this.apiKey) {
        return { fundingRate: 0.0001, nextFundingTime: Date.now() + 8 * 3600000 };
      }

      const coinalyzeSymbol = this.symbolMap[symbol];
      if (!coinalyzeSymbol) return null;

      // ✅ ENDPOINT CORRECTO
      const { data } = await axios.get(`${this.baseUrl}/funding-rate`, {
        params: { symbols: coinalyzeSymbol },
        headers: { 'Authorization': `Bearer ${this.apiKey}` },
        timeout: 10000
      });

      if (!data || !data.data || data.data.length === 0) {
        return { fundingRate: 0.0001, nextFundingTime: Date.now() + 8 * 3600000 };
      }

      const latest = data.data[0];
      return {
        fundingRate: latest.fundingRate || latest.funding_rate || 0,
        nextFundingTime: latest.nextFundingTime ? latest.nextFundingTime * 1000 : Date.now() + 8 * 3600000,
        exchange: latest.exchange || 'Binance'
      };
    } catch (err) {
      console.error(`❌ Error funding ${symbol}:`, err.response?.status);
      return { fundingRate: 0.0001, nextFundingTime: Date.now() + 8 * 3600000 };
    }
  }

  // ============================================
  // HISTORIAL DE LIQUIDACIONES
  // ============================================
  async getLiquidations(symbol) {
    try {
      if (!this.apiKey) {
        return { longLiquidations: 125000, shortLiquidations: 89000, totalLiquidations: 214000 };
      }

      const coinalyzeSymbol = this.symbolMap[symbol];
      if (!coinalyzeSymbol) return null;

      // ✅ ENDPOINT CORRECTO con parámetros obligatorios
      const to = Math.floor(Date.now() / 1000);
      const from = to - (24 * 60 * 60); // Últimas 24h

      const { data } = await axios.get(`${this.baseUrl}/liquidation-history`, {
        params: {
          symbols: coinalyzeSymbol,
          interval: '1hour',
          from: from,
          to: to,
          convert_to_usd: 'true'
        },
        headers: { 'Authorization': `Bearer ${this.apiKey}` },
        timeout: 10000
      });

      if (!data || !data.data) {
        return { longLiquidations: 0, shortLiquidations: 0, totalLiquidations: 0 };
      }

      // Procesar datos
      let longLiq = 0, shortLiq = 0;
      if (Array.isArray(data.data)) {
        data.data.forEach(item => {
          longLiq += item.longLiquidations || item.long_liquidations || 0;
          shortLiq += item.shortLiquidations || item.short_liquidations || 0;
        });
      }

      return {
        longLiquidations: longLiq,
        shortLiquidations: shortLiq,
        totalLiquidations: longLiq + shortLiq
      };
    } catch (err) {
      console.error(`❌ Error liquidations ${symbol}:`, err.response?.status);
      return { longLiquidations: 0, shortLiquidations: 0, totalLiquidations: 0 };
    }
  }

  // ============================================
  // LONG/SHORT RATIO (estimado desde funding)
  // ============================================
  async getLongShortRatio(symbol) {
    try {
      if (!this.apiKey) {
        return { longAccount: 0.52, shortAccount: 0.48, longShortRatio: 1.08 };
      }

      const fundingData = await this.getFundingRate(symbol);
      if (!fundingData) return null;

      const fundingRate = fundingData.fundingRate;
      let longRatio = 0.5;
      
      if (fundingRate > 0.01) longRatio = 0.65;
      else if (fundingRate > 0.005) longRatio = 0.58;
      else if (fundingRate > 0) longRatio = 0.52;
      else if (fundingRate < -0.01) longRatio = 0.35;
      else if (fundingRate < -0.005) longRatio = 0.42;
      else longRatio = 0.48;

      return {
        longAccount: longRatio,
        shortAccount: 1 - longRatio,
        longShortRatio: longRatio / (1 - longRatio)
      };
    } catch (err) {
      return null;
    }
  }

  // ============================================
  // DATOS MOCK
  // ============================================
  generateMockData(symbol) {
    const baseOI = {
      'BTC': 15000000000, 'ETH': 8000000000, 'SOL': 500000000,
      'BNB': 300000000, 'XRP': 200000000
    };
    const oi = baseOI[symbol] || 100000000;
    const oiChange = (Math.random() - 0.5) * 20;
    const fundingRate = (Math.random() - 0.5) * 0.02;

    return {
      openInterest: oi * (1 + oiChange / 100),
      oiChange24h: Math.round(oiChange * 100) / 100,
      fundingRate: Math.round(fundingRate * 10000) / 10000,
      timestamp: new Date().toISOString(),
      isMock: true
    };
  }

  // ============================================
  // SCORE DE DERIVADOS
  // ============================================
  calculateDerivativesScore(oiData, lsData, liqData) {
    let score = 50;
    if (!oiData && !lsData) return score;

    if (oiData) {
      if (oiData.oiChange24h > 10) {
        if (oiData.fundingRate > 0.01) score += 15;
        else if (oiData.fundingRate < -0.01) score -= 10;
      } else if (oiData.oiChange24h < -10) {
        score -= 15;
      }
      if (oiData.fundingRate > 0.02) score -= 20;
      else if (oiData.fundingRate < -0.02) score += 15;
      else if (oiData.fundingRate > 0) score += 5;
    }

    if (lsData) {
      if (lsData.longShortRatio > 2) score -= 10;
      else if (lsData.longShortRatio < 0.5) score += 10;
      else if (lsData.longShortRatio > 1.2) score += 5;
    }

    if (liqData && liqData.totalLiquidations > 1000000) {
      if (liqData.longLiquidations > liqData.shortLiquidations * 2) score += 10;
    }

    return Math.min(100, Math.max(0, score));
  }

  // ============================================
  // TODOS LOS DATOS DE DERIVADOS
  // ============================================
  async getAllDerivativesData(symbol) {
    const [oiData, lsData, liqData] = await Promise.all([
      this.getOpenInterest(symbol),
      this.getLongShortRatio(symbol),
      this.getLiquidations(symbol)
    ]);

    return {
      symbol,
      openInterest: oiData,
      longShortRatio: lsData,
      liquidations: liqData,
      derivativesScore: this.calculateDerivativesScore(oiData, lsData, liqData),
      timestamp: new Date().toISOString()
    };
  }

  clearCache() {
    this.cache = {};
    console.log('🗑️  Caché de Coinalyze limpiado');
  }
}

module.exports = { CoinalyzeService };