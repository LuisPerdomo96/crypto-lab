import { useEffect, useState } from 'react';

export default function NewsPage() {
  const [news, setNews] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);

  const fetchData = async () => {
    try {
      const [newsRes, summaryRes] = await Promise.all([
        fetch(`http://localhost:4000/api/news?ticker=${filter}`),
        fetch('http://localhost:4000/api/news/summary')
      ]);
      
      const newsData = await newsRes.json();
      setNews(newsData.news);
      setLastUpdate(newsData.lastUpdate);
      setSummary(await summaryRes.json());
    } catch (err) {
      console.error('Error cargando noticias:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000); // Actualizar cada minuto
    return () => clearInterval(interval);
  }, [filter]);

  const handleRefresh = async () => {
    setLoading(true);
    await fetch('http://localhost:4000/api/news/refresh', { method: 'POST' });
    await fetchData();
  };

  const getSentimentColor = (score) => {
    if (score > 20) return 'text-bull bg-green-900/20 border-bull';
    if (score < -20) return 'text-bear bg-red-900/20 border-bear';
    return 'text-yellow-400 bg-yellow-900/20 border-yellow-400';
  };

  const getSentimentIcon = (score) => {
    if (score > 20) return '📈';
    if (score < -20) return '📉';
    return '➡️';
  };

  const tickers = ['ALL', 'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE'];

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">📰 Noticias y Sentimiento del Mercado</h1>
        <button 
          onClick={handleRefresh}
          disabled={loading}
          className="btn-primary"
        >
          {loading ? '⏳ Actualizando...' : '🔄 Actualizar Ahora'}
        </button>
      </div>

      {/* Resumen de Sentimiento */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card">
            <p className="text-sm text-gray-400">Total Noticias</p>
            <p className="text-3xl font-bold">{summary.total}</p>
          </div>
          <div className="card border-l-4 border-l-bull">
            <p className="text-sm text-gray-400">Positivas 📈</p>
            <p className="text-3xl font-bold text-bull">{summary.positive}</p>
          </div>
          <div className="card border-l-4 border-l-bear">
            <p className="text-sm text-gray-400">Negativas 📉</p>
            <p className="text-3xl font-bold text-bear">{summary.negative}</p>
          </div>
          <div className="card border-l-4 border-l-yellow-400">
            <p className="text-sm text-gray-400">Sentimiento Promedio</p>
            <p className={`text-3xl font-bold ${
              summary.averageSentiment > 0 ? 'text-bull' : 
              summary.averageSentiment < 0 ? 'text-bear' : 'text-yellow-400'
            }`}>
              {summary.averageSentiment > 0 ? '+' : ''}{summary.averageSentiment.toFixed(0)}
            </p>
          </div>
        </div>
      )}

      {/* Filtros por Ticker */}
      <div className="card">
        <h2 className="text-lg font-bold mb-3">🔍 Filtrar por Criptomoneda</h2>
        <div className="flex flex-wrap gap-2">
          {tickers.map(ticker => (
            <button
              key={ticker}
              onClick={() => setFilter(ticker)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === ticker 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              {ticker}
            </button>
          ))}
        </div>
      </div>

      {/* Sentimiento por Ticker */}
      {summary && summary.byTicker && Object.keys(summary.byTicker).length > 0 && (
        <div className="card">
          <h2 className="text-lg font-bold mb-3">📊 Sentimiento por Criptomoneda</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {Object.entries(summary.byTicker).map(([ticker, data]) => (
              <div 
                key={ticker}
                className={`p-3 rounded-lg border ${getSentimentColor(data.avgSentiment)}`}
              >
                <p className="font-bold text-lg">{ticker}</p>
                <p className="text-sm">{data.count} noticias</p>
                <p className="text-xs mt-1">
                  {getSentimentIcon(data.avgSentiment)} {data.avgSentiment.toFixed(0)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lista de Noticias */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">
            📰 Noticias {filter !== 'ALL' ? `sobre ${filter}` : 'Recientes'}
          </h2>
          {lastUpdate && (
            <p className="text-xs text-gray-400">
              Actualizado: {new Date(lastUpdate).toLocaleTimeString()}
            </p>
          )}
        </div>

        {loading && news.length === 0 ? (
          <p className="text-center text-gray-400 py-8">Cargando noticias...</p>
        ) : news.length === 0 ? (
          <p className="text-center text-gray-400 py-8">No hay noticias para este filtro</p>
        ) : (
          <div className="space-y-3">
            {news.map(item => (
              <div 
                key={item.id}
                className="bg-gray-800 p-4 rounded-lg hover:bg-gray-750 transition border-l-4"
                style={{
                  borderLeftColor: 
                    item.sentiment > 20 ? '#26a69a' : 
                    item.sentiment < -20 ? '#ef5350' : '#fbbf24'
                }}
              >
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <a 
                      href={item.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="font-semibold hover:text-blue-400 transition"
                    >
                      {item.title}
                    </a>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {item.tickers.map(ticker => (
                        <span 
                          key={ticker}
                          className="text-xs bg-blue-900/50 text-blue-300 px-2 py-1 rounded"
                        >
                          ${ticker}
                        </span>
                      ))}
                      <span className="text-xs text-gray-400">
                        {item.source} • {new Date(item.publishedAt).toLocaleString()}
                      </span>
                    </div>
                    {item.matchedWords.length > 0 && (
                      <p className="text-xs text-gray-500 mt-1">
                        Palabras detectadas: {item.matchedWords.join(', ')}
                      </p>
                    )}
                  </div>
                  <div className={`text-right ${getSentimentColor(item.sentiment)}`}>
                    <p className="text-2xl">{getSentimentIcon(item.sentiment)}</p>
                    <p className="text-sm font-bold">{item.sentiment > 0 ? '+' : ''}{item.sentiment}</p>
                    <p className="text-xs">{item.sentimentLabel}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}