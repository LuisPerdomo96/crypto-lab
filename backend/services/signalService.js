const { calculateRSI, calculateMACD, calculateBollingerBands } = require('./indicators');

class SignalService {
  constructor(binanceService, newsService, defillamaService = null, coinglassService = null) {
    this.binance = binanceService;
    this.news = newsService;
    this.defillama = defillamaService
     this.coinglass = coinglassService;; // Nuevo: servicio de datos on-chain
  }

  // Genera una señal inteligente para un ticker específico
  async generateSignal(ticker) {
    try {
      const klines = this.binance.getKlines();
      if (klines.length < 30) {
        return { ticker, error: 'Datos insuficientes' };
      }

      const closes = klines.map(k => k.close);
      const currentPrice = this.binance.getCurrentPrice();
      
      // ============================================
      // 1. ANÁLISIS TÉCNICO
      // ============================================
      const rsi = calculateRSI(closes, 14);
      const macd = calculateMACD(closes);
      const bollinger = calculateBollingerBands(closes, 20, 2);
      
      let technicalScore = 50; // Neutral por defecto
      const technicalSignals = [];
      
      // RSI
      if (rsi < 30) {
        technicalScore += 20;
        technicalSignals.push('RSI en sobreventa');
      } else if (rsi > 70) {
        technicalScore -= 20;
        technicalSignals.push('RSI en sobrecompra');
      }
      
      // MACD
      if (macd.histogram > 0) {
        technicalScore += 15;
        technicalSignals.push('MACD alcista');
      } else if (macd.histogram < 0) {
        technicalScore -= 15;
        technicalSignals.push('MACD bajista');
      }
      
      // Bollinger
      if (currentPrice < bollinger.lower) {
        technicalScore += 15;
        technicalSignals.push('Precio bajo banda inferior');
      } else if (currentPrice > bollinger.upper) {
        technicalScore -= 15;
        technicalSignals.push('Precio sobre banda superior');
      }

      // ============================================
      // 2. ANÁLISIS DE SENTIMIENTO
      // ============================================
      const newsForTicker = this.news.getNews(ticker);
      let sentimentScore = 50;
      const sentimentSignals = [];
      
      if (newsForTicker.length > 0) {
        const avgSentiment = newsForTicker.reduce((s, n) => s + n.sentiment, 0) / newsForTicker.length;
        sentimentScore = 50 + (avgSentiment / 2);
        
        if (avgSentiment > 20) {
          sentimentSignals.push(`Sentimiento positivo (+${avgSentiment.toFixed(0)})`);
        } else if (avgSentiment < -20) {
          sentimentSignals.push(`Sentimiento negativo (${avgSentiment.toFixed(0)})`);
        }
      } else {
        sentimentSignals.push('Sin noticias recientes');
      }

      // ============================================
      // 3. ANÁLISIS FUNDAMENTAL (DEFILLAMA) - NUEVO
      // ============================================
      let fundamentalScore = 50;
      let fundamentalMetrics = null;
      const fundamentalSignals = [];
      
      if (this.defillama) {
        try {
          fundamentalMetrics = await this.defillama.getMetricsByTicker(ticker);
          
          if (fundamentalMetrics) {
            fundamentalScore = this.defillama.calculateFundamentalScore(fundamentalMetrics);
            
            // Generar señales fundamentales
            if (fundamentalMetrics.tvlChange7d > 10) {
              fundamentalSignals.push(`TVL creció ${fundamentalMetrics.tvlChange7d}% en 7d`);
            } else if (fundamentalMetrics.tvlChange7d > 5) {
              fundamentalSignals.push(`TVL estable (+${fundamentalMetrics.tvlChange7d}%)`);
            } else if (fundamentalMetrics.tvlChange7d < -10) {
              fundamentalSignals.push(`TVL cayó ${Math.abs(fundamentalMetrics.tvlChange7d)}%`);
            } else if (fundamentalMetrics.tvlChange7d < -5) {
              fundamentalSignals.push(`TVL bajando (${fundamentalMetrics.tvlChange7d}%)`);
            }
            
            if (fundamentalMetrics.fees24h > 1000000) {
              fundamentalSignals.push(`Fees altos: $${(fundamentalMetrics.fees24h/1e6).toFixed(2)}M`);
            } else if (fundamentalMetrics.fees24h > 100000) {
              fundamentalSignals.push(`Fees moderados: $${(fundamentalMetrics.fees24h/1e3).toFixed(0)}k`);
            }
          } else {
            fundamentalSignals.push('Sin datos on-chain disponibles');
          }
        } catch (err) {
          console.error(`Error en análisis fundamental de ${ticker}:`, err.message);
          fundamentalSignals.push('Error obteniendo datos on-chain');
        }
      } else {
        fundamentalSignals.push('Análisis fundamental desactivado');
      }
      
      // ============================================
// 4. ANÁLISIS DE DERIVADOS (COINGLASS) - NUEVO
// ============================================
let derivativesScore = 50;
let derivativesData = null;
const derivativesSignals = [];

if (this.coinglass) {
  try {
    derivativesData = await this.coinglass.getAllDerivativesData(ticker);
    derivativesScore = derivativesData.derivativesScore;
    
    const oi = derivativesData.openInterest;
    const ls = derivativesData.longShortRatio;
    const liq = derivativesData.liquidations;
    
    // Generar señales de derivados
    if (oi) {
      if (oi.oiChange24h > 10) {
        derivativesSignals.push(`OI creció ${oi.oiChange24h}%`);
      } else if (oi.oiChange24h < -10) {
        derivativesSignals.push(`OI cayó ${Math.abs(oi.oiChange24h)}%`);
      }
      
      if (oi.fundingRate > 0.01) {
        derivativesSignals.push(`Funding alto: ${(oi.fundingRate * 100).toFixed(3)}%`);
      } else if (oi.fundingRate < -0.01) {
        derivativesSignals.push(`Funding negativo: ${(oi.fundingRate * 100).toFixed(3)}%`);
      }
    }
    
    if (ls) {
      const ratio = ls.longShortRatio;
      if (ratio > 2) {
        derivativesSignals.push('Exceso de longs (contrarian)');
      } else if (ratio < 0.5) {
        derivativesSignals.push('Exceso de shorts (contrarian)');
      }
    }
    
    if (liq && liq.totalLiquidations > 500000) {
      derivativesSignals.push(`Liquidaciones: $${(liq.totalLiquidations / 1e6).toFixed(2)}M`);
    }
  } catch (err) {
    console.error(`Error en análisis de derivados de ${ticker}:`, err.message);
    derivativesSignals.push('Error obteniendo datos de derivados');
  }
}
      // ============================================
      // 4. SCORE FINAL (40% técnico, 30% sentimiento, 30% fundamental)
      // ============================================
                const finalScore = (
            (technicalScore * 0.35) +
            (sentimentScore * 0.25) +
            (fundamentalScore * 0.25) +
            (derivativesScore * 0.15)
          );
      // ============================================
      // 5. DETERMINAR DIRECCIÓN Y CONFIANZA
      // ============================================
      let direction = 'NEUTRAL';
      let confidence = Math.abs(finalScore - 50) * 2; // 0-100
      
      if (finalScore > 60) direction = 'COMPRA';
      else if (finalScore < 40) direction = 'VENTA';
      
      confidence = Math.min(100, Math.max(0, confidence));

      // ============================================
      // 6. GENERAR JUSTIFICACIÓN COMPLETA
      // ============================================
      const justification = [];
      if (technicalSignals.length > 0) {
        justification.push(`📊 Técnico: ${technicalSignals.join(', ')}`);
      }
      if (sentimentSignals.length > 0) {
        justification.push(`📰 Sentimiento: ${sentimentSignals.join(', ')}`);
      }
      if (fundamentalSignals.length > 0) {
        justification.push(`🏛️ Fundamental: ${fundamentalSignals.join(', ')}`);
      }

      // ============================================
      // 7. RETORNAR SEÑAL COMPLETA
      // ============================================
      return {
  ticker,
  direction,
  confidence: Math.round(confidence),
  finalScore: Math.round(finalScore),
  currentPrice,
  technicalScore: Math.round(technicalScore),
  sentimentScore: Math.round(sentimentScore),
  fundamentalScore: Math.round(fundamentalScore),
  derivativesScore: Math.round(derivativesScore), // NUEVO
  indicators: {
    rsi: rsi?.toFixed(2),
    macd: macd,
    bollinger: bollinger
  },
  fundamentalMetrics: fundamentalMetrics ? {
    tvl: fundamentalMetrics.tvl,
    tvlChange7d: fundamentalMetrics.tvlChange7d,
    fees24h: fundamentalMetrics.fees24h,
    revenue24h: fundamentalMetrics.revenue24h
  } : null,
  derivativesMetrics: derivativesData ? {
    openInterest: derivativesData.openInterest?.openInterest,
    oiChange24h: derivativesData.openInterest?.oiChange24h,
    fundingRate: derivativesData.openInterest?.fundingRate,
    longShortRatio: derivativesData.longShortRatio?.longShortRatio,
    longLiquidations: derivativesData.liquidations?.longLiquidations,
    shortLiquidations: derivativesData.liquidations?.shortLiquidations
  } : null, // NUEVO
  newsCount: newsForTicker.length,
  justification: [
    ...technicalSignals.map(s => `📊 ${s}`),
    ...sentimentSignals.map(s => `📰 ${s}`),
    ...fundamentalSignals.map(s => `🏛️ ${s}`),
    ...derivativesSignals.map(s => `📈 ${s}`) // NUEVO
  ],
  timestamp: new Date().toISOString()
};
    } catch (err) {
      console.error(`Error generando señal para ${ticker}:`, err);
      return { ticker, error: err.message };
    }
  }

  // Genera señales para múltiples tickers
  async generateAllSignals() {
    const tickers = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP'];
    const signals = [];
    
    for (const ticker of tickers) {
      const signal = await this.generateSignal(ticker);
      signals.push(signal);
    }
    
    // Ordenar por confianza (las más fuertes primero)
    return signals.sort((a, b) => b.confidence - a.confidence);
  }
}

module.exports = { SignalService };