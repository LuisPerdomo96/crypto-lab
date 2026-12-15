export default function DerivativesPanel({ data, ticker }) {
  if (!data || !data.openInterest) {
    return (
      <div className="card">
        <h3 className="text-lg font-bold mb-2">📈 Derivados ({ticker})</h3>
        <p className="text-gray-400 text-center py-4">Cargando datos...</p>
      </div>
    );
  }

  const oi = data.openInterest;
  const ls = data.longShortRatio;
  const liq = data.liquidations;

  const formatOI = (value) => {
    if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    return `$${(value / 1e3).toFixed(2)}k`;
  };

  const getFundingColor = (rate) => {
    if (rate > 0.01) return 'text-bear'; // Muy alto = peligro
    if (rate < -0.01) return 'text-bull'; // Negativo = oportunidad
    return 'text-yellow-400'; // Normal
  };

  const getScoreColor = (score) => {
    if (score >= 70) return 'text-bull';
    if (score >= 50) return 'text-yellow-400';
    return 'text-bear';
  };

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold">📈 Derivados ({ticker})</h3>
        <div className={`text-right ${getScoreColor(data.derivativesScore)}`}>
          <p className="text-xs text-gray-400">Score Derivados</p>
          <p className="text-2xl font-bold">{data.derivativesScore}/100</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {/* Open Interest */}
        <div className="bg-gray-800 p-3 rounded-lg">
          <p className="text-xs text-gray-400 mb-1">Open Interest</p>
          <p className="text-lg font-bold text-white">{formatOI(oi.openInterest)}</p>
          <p className={`text-xs ${oi.oiChange24h >= 0 ? 'text-bull' : 'text-bear'}`}>
            {oi.oiChange24h >= 0 ? '+' : ''}{oi.oiChange24h}%
          </p>
        </div>

        {/* Funding Rate */}
        <div className="bg-gray-800 p-3 rounded-lg">
          <p className="text-xs text-gray-400 mb-1">Funding Rate</p>
          <p className={`text-lg font-bold ${getFundingColor(oi.fundingRate)}`}>
            {(oi.fundingRate * 100).toFixed(3)}%
          </p>
          <p className="text-xs text-gray-500">cada 8h</p>
        </div>

        {/* Long/Short Ratio */}
        <div className="bg-gray-800 p-3 rounded-lg">
          <p className="text-xs text-gray-400 mb-1">Long/Short</p>
          <p className="text-lg font-bold text-white">
            {ls ? ls.longShortRatio.toFixed(2) : 'N/A'}
          </p>
          <p className="text-xs text-gray-500">
            {ls ? `${(ls.longAccount * 100).toFixed(0)}% longs` : ''}
          </p>
        </div>

        {/* Liquidaciones */}
        <div className="bg-gray-800 p-3 rounded-lg">
          <p className="text-xs text-gray-400 mb-1">Liquidaciones 24h</p>
          <p className="text-lg font-bold text-white">
            {formatOI(liq?.totalLiquidations || 0)}
          </p>
          <p className="text-xs text-gray-500">
            L: {formatOI(liq?.longLiquidations || 0)}
          </p>
        </div>
      </div>

      {/* Alertas */}
      {oi.fundingRate > 0.01 && (
        <div className="p-2 bg-red-900/20 border border-red-800 rounded text-sm text-red-300 mb-2">
          ⚠️ Funding rate muy alto - Posible corrección de longs
        </div>
      )}
      
      {oi.fundingRate < -0.01 && (
        <div className="p-2 bg-green-900/20 border border-green-800 rounded text-sm text-green-300 mb-2">
          ✅ Funding negativo - Posible short squeeze
        </div>
      )}

      {oi.oiChange24h < -15 && (
        <div className="p-2 bg-yellow-900/20 border border-yellow-800 rounded text-sm text-yellow-300">
          📉 Salida masiva de capital - Reducción de OI
        </div>
      )}
    </div>
  );
}