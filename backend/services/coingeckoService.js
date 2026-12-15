const axios = require('axios');

class CoinGeckoService {
  constructor() {
    this.apiKey = process.env.COINGECKO_API_KEY || null;
    this.cache = {};
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutos
    
    // ✅ CORREGIDO: Cualquier key que empiece con "CG-" es DEMO
    if (this.apiKey && this.apiKey.startsWith('CG-')) {
      this.baseUrl = 'https://api.coingecko.com/api/v3';
      this.headers = {
        'Accept': 'application/json',
        'x-cg-demo-api-key': this.apiKey
      };
      console.log('🦎 CoinGecko: Plan DEMO activado (key: ' + this.apiKey.substring(0, 8) + '...)');
    } else if (this.apiKey) {
      // Solo si NO empieza con CG-, asumir Pro
      this.baseUrl = 'https://pro-api.coingecko.com/api/v3';
      this.headers = {
        'Accept': 'application/json',
        'x-cg-pro-api-key': this.apiKey
      };
      console.log('🦎 CoinGecko: Plan PRO activado');
    } else {
      this.baseUrl = 'https://api.coingecko.com/api/v3';
      this.headers = {
        'Accept': 'application/json',
        'User-Agent': 'CryptoLab/1.0'
      };
      console.log('🦎 CoinGecko: Modo público (sin API key)');
    }
    
    this.idMap = {
      'BTC': 'bitcoin',
      'ETH': 'ethereum',
      'SOL': 'solana',
      'BNB': 'binancecoin',
      'XRP': 'ripple',
      'ADA': 'cardano',
      'DOGE': 'dogecoin',
      'AVAX': 'avalanche-2',
      'DOT': 'polkadot',
      'MATIC': 'matic-network'
    };
  }

  // ============================================
  // DATOS DE UNA CRYPTO (CORREGIDO)
  // ============================================
  async getCoinData(symbol) {
    const cacheKey = `coin_${symbol}`;
    
    if (this.cache[cacheKey] && (Date.now() - this.cache[cacheKey].timestamp) < this.cacheTimeout) {
      return this.cache[cacheKey].data;
    }

    try {
      const id = this.idMap[symbol.toUpperCase()];
      if (!id) {
        console.log(`⚠️  ${symbol} no está en el mapeo`);
        return null;
      }

      // ✅ CORREGIDO: Parámetros como strings y simplificados
      const { data } = await axios.get(`${this.baseUrl}/coins/${id}`, {
        params: {
          localization: 'false',
          tickers: 'false',
          market_data: 'true',
          community_data: 'false',
          developer_data: 'false'
        },
        headers: this.headers,
        timeout: 15000
      });

      const metrics = {
        symbol: symbol.toUpperCase(),
        id: id,
        name: data.name,
        image: data.image?.large,
        currentPrice: data.market_data?.current_price?.usd || 0,
        priceChange24h: data.market_data?.price_change_percentage_24h || 0,
        priceChange7d: data.market_data?.price_change_percentage_7d || 0,
        priceChange30d: data.market_data?.price_change_percentage_30d || 0,
        ath: data.market_data?.ath?.usd || 0,
        athChangePercent: data.market_data?.ath_change_percentage?.usd || 0,
        marketCap: data.market_data?.market_cap?.usd || 0,
        marketCapRank: data.market_cap_rank || 0,
        volume24h: data.market_data?.total_volume?.usd || 0,
        volumeToMarketCapRatio: (data.market_data?.total_volume?.usd || 0) / (data.market_data?.market_cap?.usd || 1),
        circulatingSupply: data.market_data?.circulating_supply || 0,
        totalSupply: data.market_data?.total_supply || 0,
        maxSupply: data.market_data?.max_supply || 0,
        sentimentUp: data.sentiment_votes_up_percentage || 50,
        sentimentDown: data.sentiment_votes_down_percentage || 50,
        timestamp: new Date().toISOString()
      };

      this.cache[cacheKey] = { data: metrics, timestamp: Date.now() };
      console.log(`✅ CoinGecko ${symbol}: $${metrics.currentPrice.toLocaleString()} | Rank #${metrics.marketCapRank}`);
      return metrics;
    } catch (err) {
      console.error(`❌ CoinGecko ${symbol}:`, err.response?.status, err.response?.data?.error || err.message);
      
      // Si es error 401/403, intentar sin API key
      if (err.response?.status === 401 || err.response?.status === 403) {
        console.log('⚠️  API key inválida, usando modo público...');
        this.apiKey = null;
        this.baseUrl = 'https://api.coingecko.com/api/v3';
        this.headers = { 'Accept': 'application/json', 'User-Agent': 'CryptoLab/1.0' };
        return this.getCoinData(symbol);
      }
      
      return null;
    }
  }

  // ============================================
  // PRECIOS MÚLTIPLES
  // ============================================
  async getMultiplePrices(symbols = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP']) {
    const cacheKey = `prices_${symbols.join('_')}`;
    
    if (this.cache[cacheKey] && (Date.now() - this.cache[cacheKey].timestamp) < this.cacheTimeout) {
      return this.cache[cacheKey].data;
    }

    try {
      const ids = symbols.map(s => this.idMap[s]).filter(Boolean).join(',');
      if (!ids) return {};

      const { data } = await axios.get(`${this.baseUrl}/simple/price`, {
        params: {
          ids,
          vs_currencies: 'usd',
          include_24hr_change: 'true',
          include_24hr_vol: 'true',
          include_market_cap: 'true'
        },
        headers: this.headers,
        timeout: 10000
      });

      const result = {};
      for (const symbol of symbols) {
        const id = this.idMap[symbol];
        if (id && data[id]) {
          result[symbol] = {
            price: data[id].usd,
            change24h: data[id].usd_24h_change,
            volume24h: data[id].usd_24h_vol,
            marketCap: data[id].usd_market_cap
          };
        }
      }

      this.cache[cacheKey] = { data: result, timestamp: Date.now() };
      return result;
    } catch (err) {
      console.error('❌ CoinGecko precios:', err.response?.status);
      return {};
    }
  }

  // ============================================
  // TOP CRYPTOS
  // ============================================
  async getTopCoins(limit = 20) {
    const cacheKey = `top_${limit}`;
    
    if (this.cache[cacheKey] && (Date.now() - this.cache[cacheKey].timestamp) < this.cacheTimeout) {
      return this.cache[cacheKey].data;
    }

    try {
      const { data } = await axios.get(`${this.baseUrl}/coins/markets`, {
        params: {
          vs_currency: 'usd',
          order: 'market_cap_desc',
          per_page: Math.min(limit, 100),
          page: 1,
          sparkline: 'false',
          price_change_percentage: '1h,24h,7d'
        },
        headers: this.headers,
        timeout: 15000
      });

      const result = data.map(coin => ({
        rank: coin.market_cap_rank,
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        image: coin.image,
        price: coin.current_price,
        change1h: coin.price_change_percentage_1h_in_currency,
        change24h: coin.price_change_percentage_24h,
        change7d: coin.price_change_percentage_7d_in_currency,
        marketCap: coin.market_cap,
        volume24h: coin.total_volume,
        high24h: coin.high_24h,
        low24h: coin.low_24h
      }));

      this.cache[cacheKey] = { data: result, timestamp: Date.now() };
      console.log(`✅ CoinGecko Top ${limit} cryptos obtenidas`);
      return result;
    } catch (err) {
      console.error('❌ CoinGecko top:', err.response?.status);
      
      if (err.response?.status === 401 || err.response?.status === 403) {
        console.log('⚠️  API key inválida, reintentando sin key...');
        this.apiKey = null;
        this.baseUrl = 'https://api.coingecko.com/api/v3';
        this.headers = { 'Accept': 'application/json', 'User-Agent': 'CryptoLab/1.0' };
        return this.getTopCoins(limit);
      }
      
      return [];
    }
  }

  calculateFundamentalScore(coinData) {
    if (!coinData) return 50;
    let score = 50;
    if (coinData.volumeToMarketCapRatio > 0.1) score += 15;
    else if (coinData.volumeToMarketCapRatio > 0.05) score += 10;
    if (coinData.priceChange7d > 10) score += 15;
    else if (coinData.priceChange7d > 5) score += 10;
    else if (coinData.priceChange7d < -10) score -= 15;
    if (coinData.athChangePercent > -20) score += 10;
    if (coinData.sentimentUp > 70) score += 10;
    else if (coinData.sentimentUp < 30) score -= 10;
    return Math.min(100, Math.max(0, score));
  }

  detectNarratives(coinData) {
    const narratives = [];
    if (!coinData) return narratives;
    if (coinData.athChangePercent > -10) narratives.push('price_discovery');
    if (coinData.volumeToMarketCapRatio > 0.15) narratives.push('high_volume');
    if (coinData.priceChange7d > 10 && coinData.priceChange24h > 3) narratives.push('bullish_momentum');
    if (coinData.priceChange7d < -10 && coinData.priceChange24h < -3) narratives.push('bearish_momentum');
    return narratives;
  }

  clearCache() {
    this.cache = {};
    console.log('🗑️  Caché de CoinGecko limpiado');
  }
}

module.exports = { CoinGeckoService };