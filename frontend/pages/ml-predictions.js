import { useEffect, useState } from 'react';

const SYMBOLS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP'];

export default function MLPredictionsPage() {
  const [predictions, setPredictions] = useState({});
  const [botStats, setBotStats] = useState(null);
  const [botEnabled, setBotEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchPredictions = async () => {
    setLoading(true);
    try {
      const results = {};
      for (const symbol of SYMBOLS) {
        const res = await fetch(`http://localhost:4000/api/ml/predict/${symbol}`);
        results[symbol] = await res.json();
      }
      setPredictions(results);
      
      const statsRes = await fetch('http://localhost:4000/api/bot/stats');
      setBotStats(await statsRes.json());
      setBotEnabled(botStats?.enabled || false);
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPredictions();
    const interval = setInterval(fetchPredictions, 30000);
    return () => clearInterval(interval);
  }, []);

  const toggleBot = async () => {
    await fetch('http://localhost:4000/api/bot/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !botEnabled })
    });
    setBotEnabled(!botEnabled);
  };

  const analyzeSymbol = async (symbol) => {
    await fetch(`http://localhost:4000/api/bot/analyze/${symbol}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    fetchPredictions();
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card text-center py-12">
          <p className="text-xl">🤖 Cargando predicciones ML...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">🤖 Predicciones ML & Trading Bot</h1>
        <div className="flex gap-4">
          <button
            onClick={toggleBot}
            className={`px-6 py-2 rounded-lg font-bold ${
              botEnabled ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-600 hover:bg-gray-700'
            }`}
          >
            Bot: {botEnabled ? '✅ ACTIVADO' : '❌ DESACTIVADO'}
          </button>
          <button onClick={fetchPredictions} className="btn-primary">
            🔄 Actualizar
          </button>
        </div>
      </div>

      {/* Stats del Bot */}
      {botStats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <p className="text-sm text-gray-400">Modo</p>
            <p className="text-xl font-bold">{botStats.paperTrading ? '📝 Paper Trading' : '💰 Real'}</p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-400">Posiciones Activas</p>
            <p className="text-xl font-bold">{botStats.activePositions}</p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-400">Win Rate</p>
            <p className={`text-xl font-bold ${botStats.winRate >= 60 ? 'text-bull' : 'text-gray-400'}`}>
              {botStats.winRate}%
            </p>
          </div>
          <div className="card">
            <p className="text-sm text-gray-400">P&L Total</p>
            <p className={`text-xl font-bold ${botStats.totalPnl >= 0 ? 'text-bull' : 'text-bear'}`}>
              {botStats.totalPnl >= 0 ? '+' : ''}{botStats.totalPnl}%
            </p>
          </div>
        </div>
      )}

      {/* Predicciones por símbolo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {SYMBOLS.map(symbol => {
          const pred = predictions[symbol];
          if (!pred || pred.error) return null;

          return (
            <div key={symbol} className="card">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-xl font-bold">{symbol}</h3>
                <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                  pred.signal === 'BUY' ? 'bg-green-900 text-green-300' :
                  pred.signal === 'SELL' ? 'bg-red-900 text-red-300' :
                  'bg-gray-700 text-gray-300'
                }`}>
                  {pred.signal}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Precio Actual:</span>
                  <span className="font-bold">${pred.currentPrice.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Predicción:</span>
                  <span className={`font-bold ${pred.predictedChange >= 0 ? 'text-bull' : 'text-bear'}`}>
                    ${pred.predictedPrice} ({pred.predictedChange >= 0 ? '+' : ''}{pred.predictedChange}%)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">RSI:</span>
                  <span className="font-bold">{pred.rsi}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Confianza:</span>
                  <span className={`font-bold ${pred.confidence >= 70 ? 'text-bull' : 'text-gray-400'}`}>
                    {pred.confidence}%
                  </span>
                </div>
              </div>

              {pred.action && (
                <div className="mt-4 p-3 bg-gray-800 rounded text-xs">
                  <p className="text-gray-400 mb-1">📝 Acción sugerida:</p>
                  <p className="text-white">{pred.action.reason}</p>
                  {pred.action.targetPrice && (
                    <p className="text-bull mt-1">🎯 Target: ${pred.action.targetPrice}</p>
                  )}
                  {pred.action.stopLoss && (
                    <p className="text-bear">🛑 Stop: ${pred.action.stopLoss}</p>
                  )}
                </div>
              )}

              <button
                onClick={() => analyzeSymbol(symbol)}
                className="btn-primary w-full mt-4 text-sm"
              >
                🤖 Analizar y Operar
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}