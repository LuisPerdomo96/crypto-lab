const { HfInference } = require('@huggingface/inference');

class NLPService {
  constructor() {
    this.apiKey = process.env.HUGGINGFACE_API_KEY || null;
    this.hf = this.apiKey ? new HfInference(this.apiKey) : null;
    this.cache = {};
    this.cacheTimeout = 30 * 60 * 1000; // 30 minutos
  }

  // ============================================
  // ANÁLISIS DE SENTIMIENTO CON FINBERT
  // ============================================
  async analyzeSentiment(text) {
    const cacheKey = `sentiment_${Buffer.from(text).toString('base64').slice(0, 50)}`;
    
    // Verificar caché
    if (this.cache[cacheKey] && (Date.now() - this.cache[cacheKey].timestamp) < this.cacheTimeout) {
      return this.cache[cacheKey].data;
    }

    try {
      // Si no hay API key, usar método básico
      if (!this.hf) {
        console.log('⚠️  Sin API key de HuggingFace, usando análisis básico');
        return this.basicSentimentAnalysis(text);
      }

      // ✅ CORRECCIÓN: Usar textClassification en lugar de fillMask
      const result = await this.hf.textClassification({
        model: 'ProsusAI/finbert',
        inputs: text
      });

      // Parsear resultado
      const sentiment = this.parseFinBERTResult(result);
      
      const resultData = {
        score: sentiment.score, // -1 a +1
        label: sentiment.label, // POSITIVE, NEGATIVE, NEUTRAL
        confidence: sentiment.confidence,
        emotions: this.detectEmotions(text),
        isIrony: this.detectIrony(text),
        timestamp: new Date().toISOString()
      };

      // Guardar en caché
      this.cache[cacheKey] = {
        data: resultData,
        timestamp: Date.now()
      };

      console.log(`🤖 NLP análisis: "${text.slice(0, 50)}..." → ${sentiment.label} (${(sentiment.confidence * 100).toFixed(0)}%)`);

      return resultData;
    } catch (err) {
      console.error('Error en análisis NLP:', err.message);
      // Fallback a análisis básico
      return this.basicSentimentAnalysis(text);
    }
  }

  // ============================================
  // PARSEAR RESULTADO DE FINBERT (CORREGIDO)
  // ============================================
  parseFinBERTResult(result) {
    let score = 0;
    let label = 'NEUTRAL';
    let confidence = 0;

    // textClassification devuelve un array como:
    // [
    //   { label: "positive", score: 0.95 },
    //   { label: "negative", score: 0.03 },
    //   { label: "neutral", score: 0.02 }
    // ]
    if (Array.isArray(result) && result.length > 0) {
      // Buscar los scores de cada label
      const positiveResult = result.find(r => r.label.toLowerCase() === 'positive');
      const negativeResult = result.find(r => r.label.toLowerCase() === 'negative');
      const neutralResult = result.find(r => r.label.toLowerCase() === 'neutral');
      
      const positiveScore = positiveResult?.score || 0;
      const negativeScore = negativeResult?.score || 0;
      const neutralScore = neutralResult?.score || 0;
      
      // Determinar el label con mayor confianza
      if (positiveScore > negativeScore && positiveScore > neutralScore) {
        label = 'POSITIVE';
        confidence = positiveScore;
        score = positiveScore; // +1 para positivo
      } else if (negativeScore > positiveScore && negativeScore > neutralScore) {
        label = 'NEGATIVE';
        confidence = negativeScore;
        score = -negativeScore; // -1 para negativo
      } else {
        label = 'NEUTRAL';
        confidence = neutralScore;
        score = 0;
      }
    }

    return { score, label, confidence };
  }

  // ============================================
  // DETECTAR EMOCIONES ESPECÍFICAS
  // ============================================
  detectEmotions(text) {
    const lowerText = text.toLowerCase();
    const emotions = {
      fear: 0,
      greed: 0,
      uncertainty: 0,
      excitement: 0
    };

    // Palabras clave para cada emoción
    const fearWords = ['crash', 'colapso', 'miedo', 'pánico', 'caída', 'pérdida', 'riesgo', 'peligro', 'hack', 'estafa', 'quiebra'];
    const greedWords = ['rally', 'luna', 'moon', 'ganancia', 'rico', 'fortuna', 'oportunidad', 'récord', 'histórico', 'all-time high'];
    const uncertaintyWords = ['incertidumbre', 'quizás', 'tal vez', 'posible', 'probable', 'duda', 'podría', 'rumor'];
    const excitementWords = ['emocionante', 'increíble', 'revolucionario', 'breakthrough', 'histórico', 'masivo', 'impresionante'];

    const fearCount = fearWords.filter(word => lowerText.includes(word)).length;
    const greedCount = greedWords.filter(word => lowerText.includes(word)).length;
    const uncertaintyCount = uncertaintyWords.filter(word => lowerText.includes(word)).length;
    const excitementCount = excitementWords.filter(word => lowerText.includes(word)).length;

    // Normalizar a 0-1
    const maxCount = 5;
    emotions.fear = Math.min(1, fearCount / maxCount);
    emotions.greed = Math.min(1, greedCount / maxCount);
    emotions.uncertainty = Math.min(1, uncertaintyCount / maxCount);
    emotions.excitement = Math.min(1, excitementCount / maxCount);

    return emotions;
  }

  // ============================================
  // DETECTAR IRONÍA/SARCASMO
  // ============================================
  detectIrony(text) {
    const ironyIndicators = [
      /\b(obviously|clearly|sure|yeah right|claro|por supuesto)\b/i,
      /🙄|😏|🤦|🙃/,
      /\b(not gonna lie|no cap|\/s)\b/i,
      /jaja|jajaja|lol/i
    ];

    return ironyIndicators.some(pattern => pattern.test(text));
  }

  // ============================================
  // ANÁLISIS BÁSICO (FALLBACK)
  // ============================================
  basicSentimentAnalysis(text) {
    const lowerText = text.toLowerCase();
    
    const positiveWords = [
      'bullish', 'sube', 'subió', 'rally', 'alcista', 'crece', 'crecimiento',
      'récord', 'histórico', 'adopta', 'aprobado', 'éxito', 'positivo',
      'optimista', 'impulso', 'avance', 'gana', 'fortaleza', 'institucional',
      'etf aprobado', 'adopción', 'acumula', 'soporte', 'breakout', 'moon'
    ];
    
    const negativeWords = [
      'bearish', 'baja', 'bajó', 'caída', 'bajista', 'crash', 'colapso',
      'hackeo', 'hack', 'estafa', 'scam', 'prohibido', 'ilegal', 'demanda',
      'pesimista', 'miedo', 'pánico', 'vende', 'liquidación', 'quiebra',
      'ftx', 'controversia', 'regulación', 'rechazado', 'problema', 'vulnerabilidad'
    ];
    
    let score = 0;
    positiveWords.forEach(word => {
      if (lowerText.includes(word)) score += 1;
    });
    negativeWords.forEach(word => {
      if (lowerText.includes(word)) score -= 1;
    });

    const normalizedScore = Math.max(-1, Math.min(1, score / 10));
    const absScore = Math.abs(normalizedScore);
    
    return {
      score: normalizedScore,
      label: normalizedScore > 0.2 ? 'POSITIVE' : normalizedScore < -0.2 ? 'NEGATIVE' : 'NEUTRAL',
      confidence: absScore,
      emotions: this.detectEmotions(text),
      isIrony: this.detectIrony(text),
      timestamp: new Date().toISOString()
    };
  }

  // ============================================
  // EXTRAER NARRATIVAS/TEMAS PRINCIPALES
  // ============================================
  extractNarratives(text) {
    const narratives = {
      etf: /\b(etf|blackrock|fidelity|sec approval|vaneck)\b/i.test(text),
      regulation: /\b(regulación|regulation|sec|prohibido|legal|demanda|ley|law)\b/i.test(text),
      adoption: /\b(adopción|adoption|paypal|visa|mastercard|tesla|microstrategy|amazon)\b/i.test(text),
      technology: /\b(actualización|upgrade|fork|hard fork|scalability|layer 2|halving)\b/i.test(text),
      security: /\b(hack|breach|vulnerability|exploit|seguridad|scam|estafa)\b/i.test(text),
      market: /\b(rally|crash|bull market|bear market|consolidation|correction)\b/i.test(text),
      defi: /\b(defi|uniswap|aave|curve|lido|tvl|staking)\b/i.test(text),
      nft: /\b(nft|opensea|collection|mint)\b/i.test(text)
    };

    return Object.entries(narratives)
      .filter(([_, value]) => value)
      .map(([key, _]) => key);
  }

  // ============================================
  // RESUMIR TEXTO
  // ============================================
  summarizeText(text, maxLength = 100) {
    if (text.length <= maxLength) return text;

    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const summary = sentences.slice(0, 3).join('. ') + '.';
    
    return summary.length > maxLength ? summary.substring(0, maxLength) + '...' : summary;
  }

  // ============================================
  // LIMPIAR CACHÉ
  // ============================================
  clearCache() {
    this.cache = {};
    console.log('🗑️  Caché de NLP limpiado');
  }
}

module.exports = { NLPService };