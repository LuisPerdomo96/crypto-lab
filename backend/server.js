require('dotenv').config();
const express = require('express');
const cors = require('cors');

// ============================================
// 1. IMPORTS (TODOS AL PRINCIPIO)
// ============================================
const { BinanceService } = require('./services/binance');
const { SimulatorService } = require('./services/simulator');
const { NewsService } = require('./services/newsService');
const { SignalService } = require('./services/signalService');
const { DefiLlamaService } = require('./services/defillamaService');
const { CoinalyzeService } = require('./services/coinalyzeService'); // REEMPLAZÓ CoinglassService
const { CoinGeckoService } = require('./services/coingeckoService'); // NUEVO
const { BacktestService } = require('./services/backtestService');
const { MLService } = require('./services/mlService');
const { TelegramService } = require('./services/telegramService');
const { TradingBotService } = require('./services/tradingBotService');
// ============================================
// 2. CONFIGURACIÓN EXPRESS
// ============================================
const app = express();
app.use(cors());
app.use(express.json());

// ============================================
// 3. CONFIGURACIÓN DE CRIPTOMONEDAS
// ============================================
const SUPPORTED_SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT'];
const binanceServices = {};
const signalServices = {};

// ============================================
// 4. INSTANCIAR SERVICIOS (EN ORDEN)
// ============================================

// 4.1 Crear servicios de Binance para cada crypto
SUPPORTED_SYMBOLS.forEach(symbol => {
  binanceServices[symbol] = new BinanceService(symbol, process.env.INTERVAL || '1m');
  binanceServices[symbol].connect();
});

// 4.2 Crear otros servicios
const simulator = new SimulatorService();
const newsService = new NewsService();
const defillamaService = new DefiLlamaService();
const coinalyzeService = new CoinalyzeService(); // REEMPLAZÓ coinglassService
const coingeckoService = new CoinGeckoService(); // NUEVO
const backtestService = new BacktestService();
const mlService = new MLService();
const telegramService = new TelegramService();
const tradingBotService = new TradingBotService(mlService, telegramService, binanceServices);

// 4.3 Crear SignalService para cada crypto (después de que todo exista)
SUPPORTED_SYMBOLS.forEach(symbol => {
  signalServices[symbol] = new SignalService(
    binanceServices[symbol], 
    newsService,
    defillamaService,
    coinalyzeService // REEMPLAZÓ coinglassService
  );
});

// Servicio principal (BTC por defecto)
const binance = binanceServices['BTCUSDT'];

// ============================================
// 5. ENDPOINTS BÁSICOS
// ============================================

app.get('/api/price', (req, res) => {
  const symbol = req.query.symbol || 'BTCUSDT';
  const service = binanceServices[symbol];
  if (!service) {
    return res.status(400).json({ error: `Símbolo ${symbol} no soportado` });
  }
  res.json({ 
    price: service.getCurrentPrice(), 
    symbol,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/klines', (req, res) => {
  const symbol = req.query.symbol || 'BTCUSDT';
  const service = binanceServices[symbol];
  if (!service) {
    return res.status(400).json({ error: `Símbolo ${symbol} no soportado` });
  }
  console.log(`📡 Petición recibida en /api/klines para ${symbol}`);
  try {
    const klines = service.getKlines();
    console.log(`✅ Enviando ${klines.length} velas de ${symbol}`);
    res.json(klines);
  } catch (err) {
    console.error('❌ Error en /api/klines:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/indicators', (req, res) => {
  const symbol = req.query.symbol || 'BTCUSDT';
  const service = binanceServices[symbol];
  if (!service) {
    return res.status(400).json({ error: `Símbolo ${symbol} no soportado` });
  }
  
  const klines = service.getKlines();
  if (klines.length < 30) {
    return res.json({ error: 'Esperando datos...' });
  }
  
  const closes = klines.map(k => k.close);
  const indicators = require('./services/indicators');
  
  res.json({
    symbol,
    rsi: indicators.calculateRSI(closes, 14),
    macd: indicators.calculateMACD(closes),
    bollinger: indicators.calculateBollingerBands(closes, 20, 2),
    currentPrice: service.getCurrentPrice(),
    timestamp: new Date().toISOString()
  });
});

app.get('/api/symbols', (req, res) => {
  res.json({
    symbols: SUPPORTED_SYMBOLS,
    count: SUPPORTED_SYMBOLS.length
  });
});

// ============================================
// 6. SIMULADOR DE TRADING
// ============================================

app.get('/api/portfolio', (req, res) => {
  const portfolio = simulator.getPortfolio();
  const currentPrice = binance.getCurrentPrice();
  const totalValue = portfolio.balance + (portfolio.position * currentPrice);
  const pnl = totalValue - portfolio.initialBalance;
  const pnlPercent = (pnl / portfolio.initialBalance) * 100;
  
  res.json({
    ...portfolio,
    currentPrice,
    totalValue,
    pnl,
    pnlPercent
  });
});

app.post('/api/trade', (req, res) => {
  const { type, amount, reason, symbol } = req.body;
  
  if (!type || !amount || amount <= 0) {
    return res.status(400).json({ error: 'Tipo y cantidad requeridos' });
  }
  
  const targetSymbol = symbol || 'BTCUSDT';
  const service = binanceServices[targetSymbol];
  
  if (!service) {
    return res.status(400).json({ error: `Símbolo ${targetSymbol} no soportado` });
  }
  
  const price = service.getCurrentPrice();
  if (!price) {
    return res.status(500).json({ error: 'Precio no disponible aún' });
  }
  
  try {
    const trade = simulator.executeTrade(type, amount, price, reason);
    res.json({ 
      success: true, 
      trade, 
      portfolio: simulator.getPortfolio(),
      symbol: targetSymbol
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/trades', (req, res) => {
  res.json(simulator.getTrades());
});

app.get('/api/stats', (req, res) => {
  res.json(simulator.getStats());
});

app.post('/api/reset', (req, res) => {
  simulator.reset();
  res.json({ success: true, message: 'Simulador reseteado' });
});

// ============================================
// 7. NOTICIAS Y SENTIMIENTO
// ============================================

app.get('/api/news', (req, res) => {
  const ticker = req.query.ticker || 'ALL';
  res.json({
    news: newsService.getNews(ticker),
    lastUpdate: newsService.lastUpdate
  });
});

app.get('/api/news/summary', (req, res) => {
  res.json(newsService.getSentimentSummary());
});

app.post('/api/news/refresh', async (req, res) => {
  await newsService.refreshNews();
  res.json({ success: true, message: 'Noticias actualizadas' });
});

// Análisis NLP de un texto específico
app.post('/api/nlp/analyze', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Texto requerido' });
    }
    
    const nlpService = new (require('./services/nlpService').NLPService)();
    const result = await nlpService.analyzeSentiment(text);
    const narratives = nlpService.extractNarratives(text);
    
    res.json({
      ...result,
      narratives,
      summary: nlpService.summarizeText(text)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Limpiar caché de NLP
app.post('/api/nlp/clear-cache', (req, res) => {
  const nlpService = new (require('./services/nlpService').NLPService)();
  nlpService.clearCache();
  res.json({ success: true, message: 'Caché de NLP limpiado' });
});

// ============================================
// 8. SEÑALES DE TRADING CON IA
// ============================================

app.get('/api/signals', async (req, res) => {
  try {
    const allSignals = [];
    
    for (const symbol of SUPPORTED_SYMBOLS) {
      const ticker = symbol.replace('USDT', '');
      const signal = await signalServices[symbol].generateSignal(ticker);
      allSignals.push(signal);
    }
    
    allSignals.sort((a, b) => b.confidence - a.confidence);
    res.json(allSignals);
  } catch (err) {
    console.error('❌ Error generando señales:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/signals/:ticker', async (req, res) => {
  const ticker = req.params.ticker.toUpperCase();
  const symbol = ticker + 'USDT';
  
  const service = signalServices[symbol];
  if (!service) {
    return res.status(400).json({ error: `Ticker ${ticker} no soportado` });
  }
  
  try {
    const signal = await service.generateSignal(ticker);
    res.json(signal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// 9. DATOS ON-CHAIN (DEFILLAMA)
// ============================================

// ⚠️ IMPORTANTE: Esta ruta debe ir PRIMERO
app.get('/api/onchain/chains', async (req, res) => {
  try {
    const chains = await defillamaService.getAllChains();
    console.log(`✅ Enviando ${chains.length} chains`);
    res.json(chains);
  } catch (err) {
    console.error('❌ Error en /api/onchain/chains:', err);
    res.json([]);
  }
});

// Esta ruta va DESPUÉS (para que no capture "chains" como ticker)
app.get('/api/onchain/:ticker', async (req, res) => {
  try {
    const ticker = req.params.ticker.toUpperCase();
    const metrics = await defillamaService.getMetricsByTicker(ticker);
    
    if (!metrics) {
      return res.status(404).json({ error: 'No hay datos on-chain disponibles' });
    }
    
    const score = defillamaService.calculateFundamentalScore(metrics);
    
    res.json({
      ticker,
      ...metrics,
      fundamentalScore: score
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/onchain/refresh/:ticker', async (req, res) => {
  const ticker = req.params.ticker.toUpperCase();
  const metrics = await defillamaService.getMetricsByTicker(ticker);
  res.json({ success: true, metrics });
});

// ============================================
// 10. DERIVADOS (COINALYZE) - REEMPLAZÓ COINGLASS
// ============================================

app.get('/api/derivatives/:ticker', async (req, res) => {
  try {
    const ticker = req.params.ticker.toUpperCase();
    const data = await coinalyzeService.getAllDerivativesData(ticker);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/derivatives/open-interest/:ticker', async (req, res) => {
  try {
    const ticker = req.params.ticker.toUpperCase();
    const data = await coinalyzeService.getOpenInterest(ticker);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/derivatives/funding/:ticker', async (req, res) => {
  try {
    const ticker = req.params.ticker.toUpperCase();
    const data = await coinalyzeService.getFundingRate(ticker);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/derivatives/liquidations/:ticker', async (req, res) => {
  try {
    const ticker = req.params.ticker.toUpperCase();
    const data = await coinalyzeService.getLiquidations(ticker);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/derivatives/refresh', (req, res) => {
  coinalyzeService.clearCache();
  res.json({ success: true, message: 'Caché de derivados limpiado' });
});

// ============================================
// 11. DATOS SPOT (COINGECKO) - NUEVO
// ============================================

app.get('/api/coingecko/coin/:symbol', async (req, res) => {
  try {
    const data = await coingeckoService.getCoinData(req.params.symbol.toUpperCase());
    if (!data) {
      return res.status(404).json({ error: 'No hay datos disponibles' });
    }
    
    const score = coingeckoService.calculateFundamentalScore(data);
    const narratives = coingeckoService.detectNarratives(data);
    
    res.json({ 
      ...data, 
      coingeckoScore: score, 
      narratives 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/coingecko/prices', async (req, res) => {
  try {
    const symbols = (req.query.symbols || 'BTC,ETH,SOL,BNB,XRP').split(',');
    const prices = await coingeckoService.getMultiplePrices(symbols);
    res.json(prices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/coingecko/top', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;
    const topCoins = await coingeckoService.getTopCoins(limit);
    res.json(topCoins);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/coingecko/refresh', (req, res) => {
  coingeckoService.clearCache();
  res.json({ success: true, message: 'Caché de CoinGecko limpiado' });
});

// ============================================
// 12. BACKTESTING
// ============================================

// Ejecutar backtest personalizado
app.post('/api/backtest/run', async (req, res) => {
  try {
    const strategy = req.body;
    const result = await backtestService.runBacktest(strategy);
    res.json(result);
  } catch (err) {
    console.error('Error en backtest:', err);
    res.status(500).json({ error: err.message });
  }
});

// Obtener estrategias predefinidas
app.get('/api/backtest/strategies', (req, res) => {
  const strategies = backtestService.getPredefinedStrategies();
  res.json(strategies);
});

// Ejecutar estrategia predefinida
app.post('/api/backtest/run-strategy/:id', async (req, res) => {
  try {
    const strategies = backtestService.getPredefinedStrategies();
    const strategy = strategies.find(s => s.id === req.params.id);
    
    if (!strategy) {
      return res.status(404).json({ error: 'Estrategia no encontrada' });
    }

    const params = req.body;
    const result = await backtestService.runBacktest({
      ...strategy,
      ...params
    });
    
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// MACHINE LEARNING & PREDICCIONES
// ============================================

app.get('/api/ml/predict/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const service = binanceServices[symbol + 'USDT'];
    if (!service) {
      return res.status(400).json({ error: 'Símbolo no soportado' });
    }
    
    const klines = service.getKlines();
    const prediction = await mlService.predictNextMovement(symbol, klines);
    res.json(prediction);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/ml/signal/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const service = binanceServices[symbol + 'USDT'];
    if (!service) {
      return res.status(400).json({ error: 'Símbolo no soportado' });
    }
    
    const klines = service.getKlines();
    const mlPrediction = await mlService.predictNextMovement(symbol, klines);
    
    // Obtener indicadores técnicos
    const closes = klines.map(k => k.close);
    const indicators = require('./services/indicators');
    const technicalIndicators = {
      rsi: indicators.calculateRSI(closes, 14),
      macd: indicators.calculateMACD(closes)
    };
    
    const signal = mlService.generateTradingSignal(mlPrediction, technicalIndicators, null);
    res.json(signal);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// TRADING BOT
// ============================================

app.post('/api/bot/toggle', (req, res) => {
  const { enabled } = req.body;
  res.json(tradingBotService.toggleBot(enabled));
});

app.post('/api/bot/paper-trading', (req, res) => {
  const { mode } = req.body;
  res.json(tradingBotService.setPaperTrading(mode));
});

app.post('/api/bot/analyze/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const result = await tradingBotService.analyzeAndTrade(symbol);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/bot/stats', (req, res) => {
  res.json(tradingBotService.getStats());
});

app.get('/api/bot/positions', (req, res) => {
  res.json({ positions: tradingBotService.activePositions });
});

app.post('/api/bot/reset', (req, res) => {
  res.json(tradingBotService.reset());
});

// ============================================
// TELEGRAM
// ============================================

app.post('/api/telegram/setup', (req, res) => {
  const { chatId } = req.body;
  if (!chatId) {
    return res.status(400).json({ error: 'chatId requerido' });
  }
  telegramService.setChatId(chatId);
  res.json({ success: true, message: 'Chat ID configurado' });
});

app.post('/api/telegram/test', async (req, res) => {
  try {
    await telegramService.sendMessage('🤖 *CryptoLab Bot*\n\n✅ Conexión exitosa!');
    res.json({ success: true, message: 'Mensaje de prueba enviado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================
// 13. INICIAR SERVIDOR
// ============================================
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`\n🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📊 Criptomonedas soportadas: ${SUPPORTED_SYMBOLS.join(', ')}`);
  console.log(`⏱️  Intervalo: ${process.env.INTERVAL || '1m'}`);
  console.log(`\n🔌 APIs configuradas:`);
  console.log(`   📰 CryptoPanic: ${process.env.CRYPTOPANIC_API_KEY ? '✅' : '⚠️ Mock'}`);
  console.log(`   🤖 HuggingFace: ${process.env.HUGGINGFACE_API_KEY ? '✅' : '⚠️ Básico'}`);
  console.log(`   📈 Coinalyze: ${process.env.COINALYZE_API_KEY ? '✅' : '⚠️ Mock'}`);
  console.log(`   🦎 CoinGecko: ${process.env.COINGECKO_API_KEY ? '✅ Pro' : '⚠️ Free'}`);
  console.log('');
});