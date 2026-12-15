import { useEffect, useState } from 'react';

export default function SignalsPage() {
  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);

  const fetchSignals = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/signals');
      const data = await res.json();
      setSignals(data);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSignals();
    const interval = setInterval(fetchSignals, 30000); // Cada 30s
    return () => clearInterval(interval);
  }, []);

  const getDirectionStyle = (direction) => {
    switch (direction) {
      case 'COMPRA': return 'bg-bull text-white';
      case 'VENTA': return 'bg-bear text-white';
      default: return 'bg-gray-600 text-gray-300';
    }
  };

  const getDirectionIcon = (direction) => {
    switch (direction) {
      case 'COMPRA': return '🟢';
      case 'VENTA': return '🔴';
      default: return '⚪';
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">🤖 Señales de Trading con IA</h1>
        <button onClick={fetchSignals} disabled={loading} className="btn-primary">
          {loading ? '⏳ Analizando...' : '🔄 Actualizar Análisis'}
        </button>
      </div>

      <div className="card bg-blue-900/20 border-blue-800">
        <p className="text-sm">
          🧠 <strong>Cómo funciona:</strong> El sistema analiza indicadores técnicos (RSI, MACD, Bollinger) 
          y los cruza con el sentimiento de las noticias para generar una señal. 
          La <strong>confianza</strong> indica qué tan fuerte es la señal (0-100%).
        </p>
      </div>

      {lastUpdate && (
        <p className="text-sm text-gray-400">
          Última actualización: {lastUpdate.toLocaleTimeString()}
        </p>
      )}

      {loading && signals.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-xl">🤖 Analizando mercado...</p>
          <p className="text-gray-400 mt-2">Esto puede tomar unos segundos</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {signals.map(signal => (
            <div key={signal.ticker} className="card hover:border-blue-500 transition">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="text-2xl font-bold">${signal.ticker}</h3>
                  <p className="text-sm text-gray-400">
                    ${signal.currentPrice?.toFixed(2)}
                  </p>
                </div>
                <div className={`px-3 py-1 rounded-lg font-bold ${getDirectionStyle(signal.direction)}`}>
                  {getDirectionIcon(signal.direction)} {signal.direction}
                </div>
              </div>

              {/* Barra de confianza */}
              <div className="mb-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-400">Confianza</span>
                  <span className="font-bold">{signal.confidence}%</span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all ${
                      signal.confidence > 70 ? 'bg-bull' :
                      signal.confidence > 40 ? 'bg-yellow-400' : 'bg-bear'
                    }`}
                    style={{ width: `${signal.confidence}%` }}
                  />
                </div>
              </div>

              {/* Scores desglosados */}
              <div className="grid grid-cols-2 gap-2 mb-3 text-sm">
                <div className="bg-gray-800 p-2 rounded">
                  <p className="text-xs text-gray-400">Técnico</p>
                  <p className={`font-bold ${
                    signal.technicalScore > 60 ? 'text-bull' :
                    signal.technicalScore < 40 ? 'text-bear' : 'text-yellow-400'
                  }`}>
                    {signal.technicalScore}
                  </p>
                </div>
                <div className="bg-gray-800 p-2 rounded">
                  <p className="text-xs text-gray-400">Sentimiento</p>
                  <p className={`font-bold ${
                    signal.sentimentScore > 60 ? 'text-bull' :
                    signal.sentimentScore < 40 ? 'text-bear' : 'text-yellow-400'
                  }`}>
                    {signal.sentimentScore}
                  </p>
                </div>
              </div>

              {/* Indicadores */}
              <div className="text-xs text-gray-400 mb-3 space-y-1">
                <p>RSI: <span className="text-white">{signal.indicators?.rsi || 'N/A'}</span></p>
                <p>MACD: <span className="text-white">{signal.indicators?.macd?.histogram?.toFixed(2) || 'N/A'}</span></p>
                <p>Noticias analizadas: <span className="text-white">{signal.newsCount}</span></p>
              </div>

              {/* Justificación */}
              {signal.justification && signal.justification.length > 0 && (
                <div className="border-t border-gray-700 pt-2">
                  <p className="text-xs font-bold text-gray-300 mb-1">🧠 Análisis:</p>
                  {signal.justification.map((j, i) => (
                    <p key={i} className="text-xs text-gray-400">{j}</p>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}