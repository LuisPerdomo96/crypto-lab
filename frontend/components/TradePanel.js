import { useState } from 'react';

export default function TradePanel({ currentPrice, onTradeSuccess, onTradeError }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const executeTrade = async (type) => {
    if (!amount || parseFloat(amount) <= 0) {
      onTradeError('Ingresa una cantidad válida mayor a 0');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/trade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, amount: parseFloat(amount), reason, 
        symbol: selectedCrypto?.symbol || 'BTCUSDT' })
      });
      
      const data = await res.json();
      if (res.ok) {
        onTradeSuccess(data);
        setAmount('');
        setReason('');
      } else {
        onTradeError(data.error);
      }
    } catch (err) {
      onTradeError('Error de conexión con el servidor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2 className="text-xl font-bold mb-4">Ejecutar Operación</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm text-gray-400 mb-1">Cantidad (BTC)</label>
          <input
            type="number" step="0.0001" value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.001"
            className="w-full bg-gray-800 px-4 py-2 rounded-lg border border-gray-700 focus:border-blue-500 outline-none"
          />
          <p className="text-xs text-gray-500 mt-1">
            Equivale a ≈ ${((parseFloat(amount) || 0) * currentPrice).toFixed(2)} USDT
          </p>
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Razón de la operación</label>
          <input
            type="text" value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ej: RSI en 28 + soporte en 65k"
            className="w-full bg-gray-800 px-4 py-2 rounded-lg border border-gray-700 focus:border-blue-500 outline-none"
          />
        </div>
      </div>
      <div className="flex gap-4">
        <button onClick={() => executeTrade('BUY')} disabled={loading} className="btn-buy flex-1">
          {loading ? 'Procesando...' : '🟢 COMPRAR'}
        </button>
        <button onClick={() => executeTrade('SELL')} disabled={loading} className="btn-sell flex-1">
          {loading ? 'Procesando...' : '🔴 VENDER'}
        </button>
      </div>
    </div>
  );
}