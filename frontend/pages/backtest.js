import { useEffect, useState } from 'react';
import BacktestResults from '../components/BacktestResults';

const PREDEFINED_STRATEGIES = [
  { id: 'rsi_oversold', name: 'RSI Sobreventa' },
  { id: 'macd_crossover', name: 'Cruce MACD' },
  { id: 'bollinger_bounce', name: 'Rebote Bollinger' },
  { id: 'combined_conservative', name: 'Combinada Conservadora' }
];

export default function BacktestPage() {
  const [strategy, setStrategy] = useState({
    symbol: 'BTC',
    interval: '1h',
    days: 30,
    initialBalance: 10000,
    stopLossPercent: 2,
    takeProfitPercent: 4,
    positionSize: 0.1,
    useRSI: true,
    useMACD: false,
    useBollinger: false,
    rsiOversold: 30,
    rsiOverbought: 70
  });

  const [selectedPreset, setSelectedPreset] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runBacktest = async (customStrategy = null) => {
    setLoading(true);
    try {
      const strategyToUse = customStrategy || strategy;
      const res = await fetch('http://localhost:4000/api/backtest/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(strategyToUse)
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadPreset = async (presetId) => {
    setSelectedPreset(presetId);
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/backtest/run-strategy/${presetId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symbol: strategy.symbol,
          days: strategy.days,
          initialBalance: strategy.initialBalance
        })
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">⏪ Backtesting de Estrategias</h1>

      {/* Estrategias Predefinidas */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">📚 Estrategias Predefinidas</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {PREDEFINED_STRATEGIES.map(preset => (
            <button
              key={preset.id}
              onClick={() => loadPreset(preset.id)}
              disabled={loading}
              className={`p-4 rounded-lg border-2 transition ${
                selectedPreset === preset.id
                  ? 'border-blue-500 bg-blue-900/20'
                  : 'border-gray-700 hover:border-blue-400'
              }`}
            >
              <p className="font-bold">{preset.name}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Configuración Personalizada */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">⚙️ Configuración</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Criptomoneda</label>
            <select
              value={strategy.symbol}
              onChange={(e) => setStrategy({...strategy, symbol: e.target.value})}
              className="w-full bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
            >
              <option value="BTC">Bitcoin (BTC)</option>
              <option value="ETH">Ethereum (ETH)</option>
              <option value="SOL">Solana (SOL)</option>
              <option value="BNB">BNB</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Timeframe</label>
            <select
              value={strategy.interval}
              onChange={(e) => setStrategy({...strategy, interval: e.target.value})}
              className="w-full bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
            >
              <option value="15m">15 minutos</option>
              <option value="1h">1 hora</option>
              <option value="4h">4 horas</option>
              <option value="1d">1 día</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Días a probar</label>
            <input
              type="number"
              value={strategy.days}
              onChange={(e) => setStrategy({...strategy, days: parseInt(e.target.value)})}
              className="w-full bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
              min="7"
              max="90"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Balance Inicial ($)</label>
            <input
              type="number"
              value={strategy.initialBalance}
              onChange={(e) => setStrategy({...strategy, initialBalance: parseInt(e.target.value)})}
              className="w-full bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Stop Loss (%)</label>
            <input
              type="number"
              step="0.1"
              value={strategy.stopLossPercent}
              onChange={(e) => setStrategy({...strategy, stopLossPercent: parseFloat(e.target.value)})}
              className="w-full bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Take Profit (%)</label>
            <input
              type="number"
              step="0.1"
              value={strategy.takeProfitPercent}
              onChange={(e) => setStrategy({...strategy, takeProfitPercent: parseFloat(e.target.value)})}
              className="w-full bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
            />
          </div>
        </div>

        {/* Indicadores */}
        <div className="mb-4">
          <label className="block text-sm text-gray-400 mb-2">Indicadores a usar</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={strategy.useRSI}
                onChange={(e) => setStrategy({...strategy, useRSI: e.target.checked})}
                className="w-4 h-4"
              />
              <span>RSI</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={strategy.useMACD}
                onChange={(e) => setStrategy({...strategy, useMACD: e.target.checked})}
                className="w-4 h-4"
              />
              <span>MACD</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={strategy.useBollinger}
                onChange={(e) => setStrategy({...strategy, useBollinger: e.target.checked})}
                className="w-4 h-4"
              />
              <span>Bollinger</span>
            </label>
          </div>
        </div>

        <button
          onClick={() => runBacktest()}
          disabled={loading}
          className="btn-primary w-full md:w-auto"
        >
          {loading ? '⏳ Ejecutando Backtest...' : '🚀 Ejecutar Backtest'}
        </button>
      </div>

      {/* Resultados */}
      {loading && (
        <div className="card text-center py-12">
          <p className="text-xl">🔍 Analizando datos históricos...</p>
          <p className="text-gray-400 mt-2">Esto puede tomar unos minutos</p>
        </div>
      )}

      {result && !loading && <BacktestResults result={result} />}
    </div>
  );
}