export default function CoinGeckoPanel({ data }) {
  if (!data) {
    return (
      <div className="card">
        <h3 className="text-lg font-bold mb-2">🦎 Datos CoinGecko</h3>
        <p className="text-gray-400 text-center py-4">Cargando...</p>
      </div>
    );
  }

  const formatNumber = (num) => {
    if (num === undefined || num === null) return '$0';
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}k`;
    return `$${num.toFixed(2)}`;
  };

  const formatPrice = (price) => {
    if (price === undefined || price === null) return '$0.00';
    if (price >= 1000) return `$${price.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    if (price >= 1) return `$${price.toFixed(2)}`;
    return `$${price.toFixed(6)}`;
  };

  const getChangeColor = (change) => {
    if (change === undefined || change === null) return 'text-gray-400';
    if (change > 5) return 'text-bull font-bold';
    if (change > 0) return 'text-bull';
    if (change < -5) return 'text-bear font-bold';
    if (change < 0) return 'text-bear';
    return 'text-gray-400';
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-3">
          {data.image && <img src={data.image} alt={data.name} className="w-10 h-10 rounded-full" />}
          <div>
            <h3 className="text-xl font-bold">{data.name || 'Cargando...'}</h3>
            <p className="text-sm text-gray-400">Rank #{data.marketCapRank || 'N/A'} | {data.symbol?.toUpperCase() || 'N/A'}</p>
          </div>
        </div>
        <div className={`text-right ${getChangeColor((data.coingeckoScore || 50) - 50)}`}>
          <p className="text-xs text-gray-400">Score Fundamental</p>
          <p className="text-2xl font-bold">{data.coingeckoScore || 50}/100</p>
        </div>
      </div>

      {/* Precio actual */}
      <div className="bg-gray-800 p-4 rounded-lg mb-4">
        <p className="text-sm text-gray-400">Precio Actual</p>
        <p className="text-3xl font-bold">{formatPrice(data.currentPrice)}</p>
        <div className="flex gap-4 mt-2 text-sm">
          <span className={getChangeColor(data.priceChange24h)}>
            24h: {data.priceChange24h >= 0 ? '+' : ''}{(data.priceChange24h || 0).toFixed(2)}%
          </span>
          <span className={getChangeColor(data.priceChange7d)}>
            7d: {data.priceChange7d >= 0 ? '+' : ''}{(data.priceChange7d || 0).toFixed(2)}%
          </span>
          <span className={getChangeColor(data.priceChange30d)}>
            30d: {data.priceChange30d >= 0 ? '+' : ''}{(data.priceChange30d || 0).toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Métricas principales */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="bg-gray-800 p-3 rounded">
          <p className="text-xs text-gray-400">Market Cap</p>
          <p className="text-lg font-bold">{formatNumber(data.marketCap)}</p>
        </div>
        <div className="bg-gray-800 p-3 rounded">
          <p className="text-xs text-gray-400">Volumen 24h</p>
          <p className="text-lg font-bold">{formatNumber(data.volume24h)}</p>
        </div>
        <div className="bg-gray-800 p-3 rounded">
          <p className="text-xs text-gray-400">Vol/MCap</p>
          <p className="text-lg font-bold">{((data.volumeToMarketCapRatio || 0) * 100).toFixed(2)}%</p>
        </div>
        <div className="bg-gray-800 p-3 rounded">
          <p className="text-xs text-gray-400">ATH</p>
          <p className="text-lg font-bold">{formatPrice(data.ath)}</p>
          <p className="text-xs text-bear">{(data.athChangePercent || 0).toFixed(1)}%</p>
        </div>
      </div>

      {/* Supply */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-gray-800 p-3 rounded">
          <p className="text-xs text-gray-400">Circulante</p>
          <p className="text-sm font-bold">
            {data.circulatingSupply ? `${(data.circulatingSupply / 1e6).toFixed(2)}M` : 'N/A'}
          </p>
        </div>
        <div className="bg-gray-800 p-3 rounded">
          <p className="text-xs text-gray-400">Total</p>
          <p className="text-sm font-bold">
            {data.totalSupply ? `${(data.totalSupply / 1e6).toFixed(2)}M` : '∞'}
          </p>
        </div>
        <div className="bg-gray-800 p-3 rounded">
          <p className="text-xs text-gray-400">Máximo</p>
          <p className="text-sm font-bold">
            {data.maxSupply ? `${(data.maxSupply / 1e6).toFixed(2)}M` : '∞'}
          </p>
        </div>
      </div>

      {/* Comunidad y Desarrollo */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-800 p-3 rounded">
          <p className="text-xs text-gray-400 mb-1">🐦 Twitter</p>
          <p className="text-lg font-bold">{data.twitterFollowers ? `${(data.twitterFollowers / 1000).toFixed(1)}k` : 'N/A'}</p>
        </div>
        <div className="bg-gray-800 p-3 rounded">
          <p className="text-xs text-gray-400 mb-1">💻 GitHub (4 sem)</p>
          <p className="text-lg font-bold">{data.githubCommits4w || 0} commits</p>
        </div>
      </div>

      {/* Sentimiento comunidad */}
      <div className="bg-gray-800 p-3 rounded mb-4">
        <p className="text-xs text-gray-400 mb-2">Sentimiento de la comunidad</p>
        <div className="flex items-center gap-2">
          <div className="flex-1 bg-gray-700 rounded-full h-3 overflow-hidden">
            <div 
              className="h-full bg-bull"
              style={{ width: `${data.sentimentUp || 0}%` }}
            />
          </div>
          <span className="text-sm font-bold text-bull">{data.sentimentUp || 0}%</span>
          <span className="text-xs text-gray-400">vs</span>
          <span className="text-sm font-bold text-bear">{data.sentimentDown || 0}%</span>
        </div>
      </div>

      {/* Narrativas detectadas */}
      {data.narratives && data.narratives.length > 0 && (
        <div>
          <p className="text-xs text-gray-400 mb-2">🎯 Narrativas detectadas:</p>
          <div className="flex flex-wrap gap-2">
            {data.narratives.map(n => (
              <span key={n} className="px-3 py-1 bg-blue-900/30 text-blue-300 rounded-full text-xs">
                {n.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}