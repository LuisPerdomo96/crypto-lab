import { usePortfolio } from '../hooks/usePortfolio';
import TradePanel from '../components/TradePanel';
import { useBinanceWS } from '../hooks/useBinanceWS';
import { useState } from 'react';

export default function SimulatorPage() {
  const { portfolio, refresh } = usePortfolio();
  const { price } = useBinanceWS('btcusdt');
  const [message, setMessage] = useState('');

  const handleSuccess = () => {
    setMessage('✅ Operación registrada en el historial');
    refresh();
    setTimeout(() => setMessage(''), 3000);
  };

  const handleReset = async () => {
    if (!confirm('¿Resetear todo el portafolio?')) return;
    await fetch('http://localhost:4000/api/reset', { method: 'POST' });
    refresh();
    setMessage('✅ Portafolio reiniciado a $10,000');
  };

  if (!portfolio) return <div className="p-6">Cargando...</div>;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">💹 Simulador de Trading</h1>
      
      {message && <div className="bg-blue-900/30 text-blue-300 p-3 rounded-lg">{message}</div>}

      <TradePanel currentPrice={price} onTradeSuccess={handleSuccess} onTradeError={(e) => setMessage(`❌ ${e}`)} />

      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">📜 Historial de Operaciones</h2>
          <button onClick={handleReset} className="text-sm text-red-400 hover:text-red-300 underline">
            Resetear Portafolio
          </button>
        </div>
        
        {portfolio.trades.length === 0 ? (
          <p className="text-gray-500 text-center py-4">Aún no hay operaciones.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-gray-400 border-b border-gray-800">
                <tr>
                  <th className="text-left p-2">Fecha</th>
                  <th className="text-left p-2">Tipo</th>
                  <th className="text-left p-2">Cantidad</th>
                  <th className="text-left p-2">Precio</th>
                  <th className="text-left p-2">P&L</th>
                  <th className="text-left p-2">Razón</th>
                </tr>
              </thead>
              <tbody>
                {[...portfolio.trades].reverse().map(trade => (
                  <tr key={trade.id} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="p-2 text-xs">{new Date(trade.date).toLocaleString()}</td>
                    <td className={`p-2 font-bold ${trade.type === 'BUY' ? 'text-bull' : 'text-bear'}`}>{trade.type}</td>
                    <td className="p-2">{trade.amount.toFixed(6)}</td>
                    <td className="p-2">${trade.price.toFixed(2)}</td>
                    <td className={`p-2 ${trade.pnl > 0 ? 'text-bull' : trade.pnl < 0 ? 'text-bear' : ''}`}>
                      {trade.pnl !== undefined ? `$${trade.pnl.toFixed(2)}` : '-'}
                    </td>
                    <td className="p-2 text-xs text-gray-400 max-w-xs truncate">{trade.reason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}