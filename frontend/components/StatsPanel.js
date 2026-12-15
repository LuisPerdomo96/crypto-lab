export default function StatsPanel({ stats }) {
  if (!stats || stats.completedTrades === 0) {
    return (
      <div className="card text-center py-8">
        <p className="text-gray-400">Aún no hay estadísticas. ¡Realiza tu primera operación!</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 className="text-xl font-bold mb-4">📈 Rendimiento</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <p className="text-sm text-gray-400">Win Rate</p>
          <p className={`text-2xl font-bold ${stats.winRate >= 50 ? 'text-bull' : 'text-bear'}`}>
            {stats.winRate.toFixed(1)}%
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-400">Profit Factor</p>
          <p className="text-2xl font-bold">{stats.profitFactor.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-400">P&L Total</p>
          <p className={`text-2xl font-bold ${stats.totalPnl >= 0 ? 'text-bull' : 'text-bear'}`}>
            ${stats.totalPnl.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-400">Max Drawdown</p>
          <p className="text-2xl font-bold text-yellow-400">{stats.maxDrawdown.toFixed(2)}%</p>
        </div>
      </div>
    </div>
  );
}