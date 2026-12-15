export default function OnChainPanel({ metrics, ticker }) {
  if (!metrics) {
    return (
      <div className="card">
        <h3 className="text-lg font-bold mb-2">🏛️ Datos On-Chain ({ticker})</h3>
        <p className="text-gray-400 text-center py-4">Cargando métricas...</p>
      </div>
    );
  }

  const formatTVL = (tvl) => {
    if (tvl >= 1e9) return `$${(tvl / 1e9).toFixed(2)}B`;
    if (tvl >= 1e6) return `$${(tvl / 1e6).toFixed(2)}M`;
    return `$${(tvl / 1e3).toFixed(2)}k`;
  };

  const getScoreColor = (score) => {
    if (score >= 70) return 'text-bull';
    if (score >= 50) return 'text-yellow-400';
    return 'text-bear';
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold">🏛️ Datos On-Chain ({ticker})</h3>
        <div className={`text-right ${getScoreColor(metrics.fundamentalScore)}`}>
          <p className="text-xs text-gray-400">Score Fundamental</p>
          <p className="text-2xl font-bold">{metrics.fundamentalScore}/100</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800 p-3 rounded-lg">
          <p className="text-xs text-gray-400 mb-1">TVL Total</p>
          <p className="text-xl font-bold text-white">{formatTVL(metrics.tvl)}</p>
          <p className={`text-xs mt-1 ${metrics.tvlChange7d >= 0 ? 'text-bull' : 'text-bear'}`}>
            {metrics.tvlChange7d >= 0 ? '+' : ''}{metrics.tvlChange7d}% (7d)
          </p>
        </div>

        <div className="bg-gray-800 p-3 rounded-lg">
          <p className="text-xs text-gray-400 mb-1">Fees 24h</p>
          <p className="text-xl font-bold text-white">{formatTVL(metrics.fees24h)}</p>
          <p className="text-xs text-gray-500 mt-1">Revenue: {formatTVL(metrics.revenue24h)}</p>
        </div>
      </div>

      {metrics.tvlChange7d > 10 && (
        <div className="mt-3 p-2 bg-green-900/20 border border-green-800 rounded text-sm text-green-300">
          ✅ TVL en crecimiento fuerte - Señal fundamental alcista
        </div>
      )}
      
      {metrics.tvlChange7d < -10 && (
        <div className="mt-3 p-2 bg-red-900/20 border border-red-800 rounded text-sm text-red-300">
          ⚠️ TVL en caída - Señal fundamental bajista
        </div>
      )}
    </div>
  );
}