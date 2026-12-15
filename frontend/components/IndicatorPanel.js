export default function IndicatorPanel({ indicators }) {
  if (!indicators || indicators.error) return null;

  const { rsi, macd, bollinger } = indicators;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="card">
        <p className="text-sm text-gray-400">RSI (14)</p>
        <p className={`text-2xl font-bold ${rsi > 70 ? 'text-bear' : rsi < 30 ? 'text-bull' : 'text-yellow-400'}`}>
          {rsi?.toFixed(2) || 'N/A'}
        </p>
        <p className="text-xs text-gray-500">
          {rsi > 70 ? 'Sobrecompra' : rsi < 30 ? 'Sobreventa' : 'Neutral'}
        </p>
      </div>
      
      <div className="card">
        <p className="text-sm text-gray-400">MACD</p>
        <p className={`text-2xl font-bold ${macd?.histogram > 0 ? 'text-bull' : 'text-bear'}`}>
          {macd?.macd?.toFixed(2) || 'N/A'}
        </p>
        <p className="text-xs text-gray-500">Hist: {macd?.histogram?.toFixed(2) || 'N/A'}</p>
      </div>
      
      <div className="card">
        <p className="text-sm text-gray-400">Bollinger Bands</p>
        <p className="text-lg font-bold text-gray-200">Sup: {bollinger?.upper?.toFixed(0) || 'N/A'}</p>
        <p className="text-xs text-gray-500">Med: {bollinger?.middle?.toFixed(0) || 'N/A'}</p>
        <p className="text-xs text-gray-500">Inf: {bollinger?.lower?.toFixed(0) || 'N/A'}</p>
      </div>
    </div>
  );
}