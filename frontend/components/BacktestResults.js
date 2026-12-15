export default function BacktestResults({ result }) {
  if (!result || !result.metrics) return null;

  const { metrics, trades, initialBalance, finalBalance, totalReturn } = result;

  return (
    <div className="space-y-6">
      {/* Resumen General */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card bg-gradient-to-br from-blue-900/30 to-blue-800/30 border-blue-700">
          <p className="text-sm text-gray-400">Balance Final</p>
          <p className="text-3xl font-bold text-white">
            ${finalBalance?.toLocaleString()}
          </p>
          <p className={`text-sm ${totalReturn >= 0 ? 'text-bull' : 'text-bear'}`}>
            {totalReturn >= 0 ? '+' : ''}{totalReturn}%
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-gray-400">Win Rate</p>
          <p className={`text-3xl font-bold ${
            metrics.winRate >= 60 ? 'text-bull' : 
            metrics.winRate >= 40 ? 'text-yellow-400' : 'text-bear'
          }`}>
            {metrics.winRate}%
          </p>
          <p className="text-xs text-gray-500">
            {metrics.winningTrades}W / {metrics.losingTrades}L
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-gray-400">Profit Factor</p>
          <p className={`text-3xl font-bold ${
            metrics.profitFactor >= 2 ? 'text-bull' : 
            metrics.profitFactor >= 1 ? 'text-yellow-400' : 'text-bear'
          }`}>
            {metrics.profitFactor}
          </p>
          <p className="text-xs text-gray-500">
            Ganancia/Pérdida
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-gray-400">Max Drawdown</p>
          <p className={`text-3xl font-bold ${
            metrics.maxDrawdown <= 10 ? 'text-bull' : 
            metrics.maxDrawdown <= 20 ? 'text-yellow-400' : 'text-bear'
          }`}>
            {metrics.maxDrawdown}%
          </p>
          <p className="text-xs text-gray-500">
            Mayor caída
          </p>
        </div>
      </div>

      {/* Métricas Detalladas */}
      <div className="card">
        <h3 className="text-lg font-bold mb-4">📊 Métricas Detalladas</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-800 p-3 rounded">
            <p className="text-xs text-gray-400">Total Trades</p>
            <p className="text-xl font-bold">{metrics.totalTrades}</p>
          </div>
          <div className="bg-gray-800 p-3 rounded">
            <p className="text-xs text-gray-400">Sharpe Ratio</p>
            <p className={`text-xl font-bold ${metrics.sharpeRatio > 1 ? 'text-bull' : 'text-gray-400'}`}>
              {metrics.sharpeRatio}
            </p>
          </div>
          <div className="bg-gray-800 p-3 rounded">
            <p className="text-xs text-gray-400">Mejor Trade</p>
            <p className="text-xl font-bold text-bull">+${metrics.bestTrade}</p>
          </div>
          <div className="bg-gray-800 p-3 rounded">
            <p className="text-xs text-gray-400">Peor Trade</p>
            <p className="text-xl font-bold text-bear">-${Math.abs(metrics.worstTrade)}</p>
          </div>
          <div className="bg-gray-800 p-3 rounded">
            <p className="text-xs text-gray-400">Avg Trade Duration</p>
            <p className="text-xl font-bold">{metrics.avgTradeDuration}h</p>
          </div>
          <div className="bg-gray-800 p-3 rounded">
            <p className="text-xs text-gray-400">Racha Ganadora</p>
            <p className="text-xl font-bold text-bull">{metrics.consecutiveWins}</p>
          </div>
          <div className="bg-gray-800 p-3 rounded">
            <p className="text-xs text-gray-400">Racha Perdedora</p>
            <p className="text-xl font-bold text-bear">{metrics.consecutiveLosses}</p>
          </div>
          <div className="bg-gray-800 p-3 rounded">
            <p className="text-xs text-gray-400">P&L Promedio</p>
            <p className={`text-xl font-bold ${metrics.avgPnl >= 0 ? 'text-bull' : 'text-bear'}`}>
              ${metrics.avgPnl}
            </p>
          </div>
        </div>
      </div>

      {/* Historial de Trades */}
      <div className="card">
        <h3 className="text-lg font-bold mb-4">📜 Historial de Trades ({trades.length})</h3>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="text-gray-400 border-b border-gray-700 sticky top-0 bg-gray-900">
              <tr>
                <th className="text-left p-2">#</th>
                <th className="text-left p-2">Entrada</th>
                <th className="text-left p-2">Salida</th>
                <th className="text-left p-2">Precio Entrada</th>
                <th className="text-left p-2">Precio Salida</th>
                <th className="text-left p-2">P&L</th>
                <th className="text-left p-2">Motivo</th>
              </tr>
            </thead>
            <tbody>
              {trades.map((trade, index) => (
                <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-2 text-gray-400">{index + 1}</td>
                  <td className="p-2">
                    {new Date(trade.entryTime).toLocaleString()}
                  </td>
                  <td className="p-2">
                    {new Date(trade.exitTime).toLocaleString()}
                  </td>
                  <td className="p-2">${trade.entryPrice.toFixed(2)}</td>
                  <td className="p-2">${trade.exitPrice.toFixed(2)}</td>
                  <td className={`p-2 font-bold ${trade.pnl >= 0 ? 'text-bull' : 'text-bear'}`}>
                    {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                  </td>
                  <td className="p-2 text-xs text-gray-400">{trade.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}