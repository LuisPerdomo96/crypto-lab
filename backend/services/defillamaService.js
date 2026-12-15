const axios = require('axios');

// Mapeo de símbolos a protocolos/chains de DefiLlama
const PROTOCOL_MAPPING = {
  BTC: { type: 'chain', name: 'Bitcoin' },
  ETH: { type: 'chain', name: 'Ethereum' },
  SOL: { type: 'chain', name: 'Solana' },
  BNB: { type: 'chain', name: 'BSC' },
  XRP: { type: 'mock', name: 'XRP' },
  
  // Protocolos DeFi específicos (opcional)
  UNI: { type: 'protocol', slug: 'uniswap' },
  AAVE: { type: 'protocol', slug: 'aave' },
  LDO: { type: 'protocol', slug: 'lido' },
  CRV: { type: 'protocol', slug: 'curve' },
};

const BASE_URL = 'https://api.llama.fi';

class DefiLlamaService {
  constructor() {
    this.cache = {};
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutos
  }

  // Obtener métricas de una cadena (chain)
  async getChainMetrics(chainName) {
    const cacheKey = `chain_${chainName}`;
    
    // Verificar caché
    if (this.cache[cacheKey] && (Date.now() - this.cache[cacheKey].timestamp) < this.cacheTimeout) {
      console.log(` Usando caché para ${chainName}`);
      return this.cache[cacheKey].data;
    }

    try {
      console.log(`📡 Obteniendo métricas de ${chainName}...`);
      
      // Obtener TVL histórico de la chain
      const { data } = await axios.get(`${BASE_URL}/v2/historicalChainTvl/${chainName}`, {
        timeout: 10000
      });
      
      // Calcular métricas
      const tvlHistory = data || [];
      const currentTVL = tvlHistory.length > 0 ? tvlHistory[tvlHistory.length - 1].tvl : 0;
      
      // TVL de hace 7 días
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      const tvl7d = tvlHistory.find(d => d.date * 1000 <= sevenDaysAgo)?.tvl || currentTVL;
      
      const tvlChange7d = tvl7d > 0 ? ((currentTVL - tvl7d) / tvl7d) * 100 : 0;
      
      // Obtener métricas adicionales de la chain
      let fees24h = 0;
      let revenue24h = 0;
      
      try {
        const feesData = await axios.get(`${BASE_URL}/v2/chainsFees`, {
          timeout: 10000
        });
        const chainData = feesData.chains?.find(c => c.name === chainName);
        if (chainData) {
          fees24h = chainData.fees1d || 0;
          revenue24h = chainData.revenue1d || 0;
        }
      } catch (err) {
        console.log(`⚠️  No se pudieron obtener fees de ${chainName}`);
      }

      const metrics = {
        tvl: currentTVL,
        tvlChange7d: Math.round(tvlChange7d * 100) / 100,
        fees24h: Math.round(fees24h * 100) / 100,
        revenue24h: Math.round(revenue24h * 100) / 100,
        tvlHistory: tvlHistory.slice(-30), // Últimos 30 días
        timestamp: new Date().toISOString()
      };

      // Guardar en caché
      this.cache[cacheKey] = {
        data: metrics,
        timestamp: Date.now()
      };

      console.log(`✅ Métricas on-chain de ${chainName}: TVL $${(currentTVL / 1e9).toFixed(2)}B`);
      return metrics;
    } catch (err) {
      console.error(`❌ Error obteniendo métricas de ${chainName}:`, err.message);
      return null;
    }
  }

  // Obtener métricas de un protocolo
  async getProtocolMetrics(slug) {
    const cacheKey = `protocol_${slug}`;
    
    if (this.cache[cacheKey] && (Date.now() - this.cache[cacheKey].timestamp) < this.cacheTimeout) {
      return this.cache[cacheKey].data;
    }

    try {
      const { data } = await axios.get(`${BASE_URL}/protocol/${slug}`, {
        timeout: 10000
      });
      
      const tvlHistory = data.tvl || [];
      const currentTVL = tvlHistory.length > 0 ? tvlHistory[tvlHistory.length - 1].totalLiquidityUSD : 0;
      
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      const tvl7d = tvlHistory.find(d => d.date * 1000 <= sevenDaysAgo)?.totalLiquidityUSD || currentTVL;
      
      const tvlChange7d = tvl7d > 0 ? ((currentTVL - tvl7d) / tvl7d) * 100 : 0;

      const metrics = {
        name: data.name || slug,
        category: data.category || 'DeFi',
        tvl: currentTVL,
        tvlChange7d: Math.round(tvlChange7d * 100) / 100,
        fees24h: data.fees24h || 0,
        revenue24h: data.revenue24h || 0,
        mcap: data.mcap || 0,
        timestamp: new Date().toISOString()
      };

      this.cache[cacheKey] = {
        data: metrics,
        timestamp: Date.now()
      };

      return metrics;
    } catch (err) {
      console.error(`❌ Error obteniendo métricas de ${slug}:`, err.message);
      return null;
    }
  }

  // Obtener métricas para un ticker (auto-detecta si es chain o protocol)
  async getMetricsByTicker(ticker) {
  const mapping = PROTOCOL_MAPPING[ticker.toUpperCase()];
  
  if (!mapping) {
    console.log(`⚠️  No hay mapeo para ${ticker}`);
    return null;
  }

  // Manejar datos mock para cryptos sin datos on-chain
  if (mapping.type === 'mock') {
    console.log(`📝 Usando datos mock para ${ticker} (no disponible en DefiLlama)`);
    return {
      tvl: 0,
      tvlChange7d: 0,
      fees24h: 0,
      revenue24h: 0,
      tvlHistory: [],
      timestamp: new Date().toISOString(),
      isMock: true,
      note: `${ticker} no tiene datos on-chain disponibles`
    };
  }

  if (mapping.type === 'chain') {
    return await this.getChainMetrics(mapping.name);
  } else {
    return await this.getProtocolMetrics(mapping.slug);
  }
}
  // Calcular score fundamental (0-100)
  calculateFundamentalScore(metrics) {
    if (!metrics) return 50; // Neutral si no hay datos

    let score = 50;

    // TVL creciente (+20 puntos)
    if (metrics.tvlChange7d > 10) score += 20;
    else if (metrics.tvlChange7d > 5) score += 10;
    else if (metrics.tvlChange7d < -10) score -= 20;
    else if (metrics.tvlChange7d < -5) score -= 10;

    // Fees altos indican uso real (+15 puntos)
    if (metrics.fees24h > 1000000) score += 15; // > $1M
    else if (metrics.fees24h > 100000) score += 10; // > $100k
    else if (metrics.fees24h < 1000) score -= 5; // < $1k

    // TVL absoluto (confianza en el ecosistema)
    if (metrics.tvl > 1e9) score += 10; // > $1B
    else if (metrics.tvl > 100e6) score += 5; // > $100M

    return Math.min(100, Math.max(0, score));
  }

  // Obtener todas las chains principales
  async getAllChains() {
    const cacheKey = 'all_chains';
    
    // Verificar caché
    if (this.cache[cacheKey] && (Date.now() - this.cache[cacheKey].timestamp) < this.cacheTimeout) {
      console.log('⚡ Usando caché para allChains');
      return this.cache[cacheKey].data;
    }

    try {
      console.log('📡 Obteniendo lista de chains...');
      
      const { data } = await axios.get(`${BASE_URL}/v2/chains`, {
        timeout: 10000
      });
      
      // Validar que data sea un array
      if (!Array.isArray(data)) {
        console.warn('⚠️  DefiLlama no devolvió un array de chains');
        return [];
      }
      
      const chains = data.slice(0, 20).map(chain => ({
        name: chain.name || 'Unknown',
        tvl: chain.tvl || 0,
        tvlPrevDay: chain.tvlPrevDay || chain.tvl || 0,
        change24h: chain.tvlPrevDay 
          ? ((chain.tvl - chain.tvlPrevDay) / chain.tvlPrevDay) * 100
          : 0
      }));
      
      // Ordenar por TVL descendente
      chains.sort((a, b) => b.tvl - a.tvl);
      
      // Guardar en caché
      this.cache[cacheKey] = {
        data: chains,
        timestamp: Date.now()
      };
      
      console.log(`✅ ${chains.length} chains obtenidas de DefiLlama`);
      return chains;
    } catch (err) {
      console.error('❌ Error obteniendo chains de DefiLlama:', err.message);
      return []; // Retornar array vacío en caso de error
    }
  }

  // Limpiar caché (útil para debugging)
  clearCache() {
    this.cache = {};
    console.log('🗑️  Caché de DefiLlama limpiado');
  }
}

module.exports = { DefiLlamaService };