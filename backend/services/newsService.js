const axios = require('axios');

// Lista de palabras clave para detectar el ticker en las noticias
const TICKER_KEYWORDS = {
  BTC: ['bitcoin', 'btc', 'satoshi'],
  ETH: ['ethereum', 'eth', 'vitalik'],
  SOL: ['solana', 'sol'],
  BNB: ['binance', 'bnb'],
  XRP: ['ripple', 'xrp'],
  ADA: ['cardano', 'ada'],
  DOGE: ['dogecoin', 'doge'],
  AVAX: ['avalanche', 'avax'],
  DOT: ['polkadot', 'dot'],
  MATIC: ['polygon', 'matic'],
};

// Análisis de sentimiento simple basado en palabras clave
// (En producción usarías VADER, FinBERT o una API como OpenAI)
function analyzeSentiment(text) {
  const lowerText = text.toLowerCase();
  
  const positiveWords = [
    'bullish', 'sube', 'subió', 'rally', 'alcista', 'crece', 'crecimiento',
    'récord', 'histórico', 'adopta', 'aprobado', 'éxito', 'positivo',
    'optimista', 'impulso', 'avance', 'gana', 'fortaleza', 'institucional',
    'etf aprobado', 'adopción', 'acumula', 'soporte', 'breakout'
  ];
  
  const negativeWords = [
    'bearish', 'baja', 'bajó', 'caída', 'bajista', 'crash', 'colapso',
    'hackeo', 'hack', 'estafa', 'scam', 'prohibido', 'ilegal', 'demanda',
    'pesimista', 'miedo', 'pánico', 'vende', 'liquidación', 'quiebra',
    'ftx', 'controversia', 'regulación', 'rechazado', 'problema', 'vulnerabilidad'
  ];
  
  let score = 0;
  let matchedWords = [];
  
  positiveWords.forEach(word => {
    if (lowerText.includes(word)) {
      score += 1;
      matchedWords.push(`+${word}`);
    }
  });
  
  negativeWords.forEach(word => {
    if (lowerText.includes(word)) {
      score -= 1;
      matchedWords.push(`-${word}`);
    }
  });
  
  // Normalizar a escala -100 a +100
  const normalizedScore = Math.max(-100, Math.min(100, score * 20));
  
  return {
    score: normalizedScore,
    label: normalizedScore > 20 ? 'POSITIVO' : 
           normalizedScore < -20 ? 'NEGATIVO' : 'NEUTRO',
    matchedWords
  };
}

// Detecta qué criptomonedas menciona una noticia
function detectTickers(text) {
  const lowerText = text.toLowerCase();
  const detected = [];
  
  for (const [ticker, keywords] of Object.entries(TICKER_KEYWORDS)) {
    if (keywords.some(kw => lowerText.includes(kw))) {
      detected.push(ticker);
    }
  }
  
  return detected.length > 0 ? detected : ['GENERAL'];
}

// Genera noticias de ejemplo (mock) para pruebas offline
function generateMockNews() {
  const mockArticles = [
    {
      title: 'Bitcoin supera los $70,000 en un rally alcista histórico',
      source: 'CoinDesk',
      url: 'https://coindesk.com/mock/1',
      publishedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString()
    },
    {
      title: 'Ethereum prepara actualización importante para mejorar escalabilidad',
      source: 'The Block',
      url: 'https://theblock.com/mock/2',
      publishedAt: new Date(Date.now() - 1000 * 60 * 60).toISOString()
    },
    {
      title: 'Solana sufre interrupción en la red por tercera vez este mes',
      source: 'CryptoSlate',
      url: 'https://cryptoslate.com/mock/3',
      publishedAt: new Date(Date.now() - 1000 * 60 * 90).toISOString()
    },
    {
      title: 'BlackRock anuncia nuevo fondo de Bitcoin para inversores institucionales',
      source: 'Bloomberg',
      url: 'https://bloomberg.com/mock/4',
      publishedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString()
    },
    {
      title: 'Reguladores europeos advierten sobre riesgos de criptomonedas',
      source: 'Reuters',
      url: 'https://reuters.com/mock/5',
      publishedAt: new Date(Date.now() - 1000 * 60 * 150).toISOString()
    },
    {
      title: 'Cardano alcanza nuevo récord de transacciones diarias',
      source: 'CoinTelegraph',
      url: 'https://cointelegraph.com/mock/6',
      publishedAt: new Date(Date.now() - 1000 * 60 * 180).toISOString()
    },
    {
      title: 'Hackeo masivo en exchange descentralizado: millones en fondos perdidos',
      source: 'Decrypt',
      url: 'https://decrypt.com/mock/7',
      publishedAt: new Date(Date.now() - 1000 * 60 * 210).toISOString()
    },
    {
      title: 'Binance reporta volumen récord de trading en futures',
      source: 'CryptoNews',
      url: 'https://cryptonews.com/mock/8',
      publishedAt: new Date(Date.now() - 1000 * 60 * 240).toISOString()
    },
    {
      title: 'XRP gana caso legal importante contra la SEC',
      source: 'Law360',
      url: 'https://law360.com/mock/9',
      publishedAt: new Date(Date.now() - 1000 * 60 * 270).toISOString()
    },
    {
      title: 'Dogecoin experimenta fuerte caída tras comentarios de Elon Musk',
      source: 'CNBC',
      url: 'https://cnbc.com/mock/10',
      publishedAt: new Date(Date.now() - 1000 * 60 * 300).toISOString()
    }
  ];
  
  return mockArticles;
}

// Intenta obtener noticias reales de CryptoPanic (API gratuita)
async function fetchFromCryptoPanic() {
  const apiKey = process.env.CRYPTOPANIC_API_KEY;
  if (!apiKey) return null;
  
  try {
    const { data } = await axios.get(
      `https://cryptopanic.com/api/v1/posts/?auth_token=${apiKey}&public=true&kind=news`,
      { timeout: 5000 }
    );
    
    return data.results.slice(0, 20).map(item => ({
      title: item.title,
      source: item.source.title || 'CryptoPanic',
      url: item.url,
      publishedAt: item.published_at
    }));
  } catch (err) {
    console.log('⚠️  CryptoPanic no disponible, usando mock');
    return null;
  }
}

class NewsService {
  constructor() {
    this.news = [];
    this.lastUpdate = null;
    this.refreshNews(); // Cargar al iniciar
    
    // Actualizar cada 5 minutos automáticamente
    setInterval(() => this.refreshNews(), 5 * 60 * 1000);
  }
  
  async refreshNews() {
    try {
      console.log('📰 Actualizando noticias...');
      
      // Intentar API real primero, si no, usar mock
      let articles = await fetchFromCryptoPanic();
      if (!articles) {
        articles = generateMockNews();
      }
      
      // Procesar cada noticia
      this.news = articles.map(article => {
        const tickers = detectTickers(article.title);
        const sentiment = analyzeSentiment(article.title);
        
        return {
          id: Buffer.from(article.title).toString('base64').slice(0, 20),
          ...article,
          tickers,
          sentiment: sentiment.score,
          sentimentLabel: sentiment.label,
          matchedWords: sentiment.matchedWords
        };
      });
      
      this.lastUpdate = new Date().toISOString();
      console.log(`✅ ${this.news.length} noticias actualizadas`);
    } catch (err) {
      console.error('❌ Error actualizando noticias:', err.message);
    }
  }
  
  getNews(tickerFilter = null) {
    if (!tickerFilter || tickerFilter === 'ALL') {
      return this.news;
    }
    return this.news.filter(n => n.tickers.includes(tickerFilter.toUpperCase()));
  }
  
  getSentimentSummary() {
    const summary = {
      total: this.news.length,
      positive: this.news.filter(n => n.sentiment > 20).length,
      negative: this.news.filter(n => n.sentiment < -20).length,
      neutral: this.news.filter(n => n.sentiment >= -20 && n.sentiment <= 20).length,
      averageSentiment: 0,
      byTicker: {}
    };
    
    if (summary.total > 0) {
      summary.averageSentiment = 
        this.news.reduce((sum, n) => sum + n.sentiment, 0) / summary.total;
    }
    
    // Agrupar por ticker
    for (const ticker of Object.keys(TICKER_KEYWORDS)) {
      const tickerNews = this.news.filter(n => n.tickers.includes(ticker));
      if (tickerNews.length > 0) {
        summary.byTicker[ticker] = {
          count: tickerNews.length,
          avgSentiment: tickerNews.reduce((s, n) => s + n.sentiment, 0) / tickerNews.length,
          positive: tickerNews.filter(n => n.sentiment > 20).length,
          negative: tickerNews.filter(n => n.sentiment < -20).length
        };
      }
    }
    
    return summary;
  }
}

module.exports = { NewsService };