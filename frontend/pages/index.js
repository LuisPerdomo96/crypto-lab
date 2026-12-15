import { useEffect, useState } from 'react';
import { useBinanceWS } from '../hooks/useBinanceWS';
import { usePortfolio } from '../hooks/usePortfolio';
import IndicatorPanel from '../components/IndicatorPanel';
import StatsPanel from '../components/StatsPanel';
import TradePanel from '../components/TradePanel';

const CRYPTO_OPTIONS = [
  { symbol: 'BTCUSDT', name: 'Bitcoin', short: 'BTC' },
  { symbol: 'ETHUSDT', name: 'Ethereum', short: 'ETH' },
  { symbol: 'SOLUSDT', name: 'Solana', short: 'SOL' },
  { symbol: 'BNBUSDT', name: 'BNB', short: 'BNB' },
  { symbol: 'XRPUSDT', name: 'XRP', short: 'XRP' },
];

export default function Dashboard() {
  const [selectedCrypto, setSelectedCrypto] = useState(CRYPTO_OPTIONS[0]);
  const { price, change24h } = useBinanceWS(selectedCrypto.symbol.toLowerCase());
  const { portfolio, stats, loading, refresh } = usePortfolio();
  const [indicators, setIndicators] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchIndicators = async () => {
      try {
        const res = await fetch(`http://localhost:4000/api/indicators?symbol=${selectedCrypto.symbol}`);
        setIndicators(await res.json());
      } catch (err) {
        console.error('Error cargando indicadores:', err);
      }
    };
    fetchIndicators();
    const interval = setInterval(fetchIndicators, 10000);
    return () => clearInterval(interval);
  }, [selectedCrypto]);

  const handleTradeSuccess = () => {
    setMessage('✅ Operación ejecutada con éxito');
    refresh();
    setTimeout(() => setMessage(''), 3000);
  };

  if (loading) return <div className="p-6 text-center">Cargando datos...</div>;

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">📊 Dashboard de Trading</h1>
          <p className="text-gray-400">Selecciona una criptomoneda para operar</p>
        </div>
        
        {/* Selector de Criptomonedas */}
        <select
          value={selectedCrypto.symbol}
          onChange={(e) => {
            const crypto = CRYPTO_OPTIONS.find(c => c.symbol === e.target.value);
            setSelectedCrypto(crypto);
          }}
          className="bg-gray-800 border border-gray-700 px-4 py-2 rounded-lg text-lg font-bold focus:border-blue-500 outline-none"
        >
          {CRYPTO_OPTIONS.map(crypto => (
            <option key={crypto.symbol} value={crypto.symbol}>
              {crypto.name} ({crypto.short})
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm text-gray-400">Precio {selectedCrypto.short}/USDT</p>
          <p className="text-4xl font-bold">${price.toFixed(2)}</p>
        </div>
        <div className="text-right">
          <p className={`text-xl font-bold ${change24h >= 0 ? 'text-bull' : 'text-bear'}`}>
            {change24h >= 0 ? '+' : ''}{change24h.toFixed(2)}%
          </p>
          <p className="text-sm text-gray-400">últimas 24h</p>
        </div>
      </div>

      {message && <div className="bg-green-900/30 text-green-300 p-3 rounded-lg border border-green-800">{message}</div>}

      <IndicatorPanel indicators={indicators} />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <StatsPanel stats={stats} />
          
          {portfolio && (
            <div className="card">
              <h2 className="text-xl font-bold mb-4">💰 Resumen de Cuenta</h2>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-sm text-gray-400">Balance USDT</p>
                  <p className="text-xl font-bold">${portfolio.balance.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Posición {selectedCrypto.short}</p>
                  <p className="text-xl font-bold">{portfolio.position.toFixed(6)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-400">Valor Total</p>
                  <p className={`text-xl font-bold ${portfolio.pnl >= 0 ? 'text-bull' : 'text-bear'}`}>
                    ${portfolio.totalValue.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
        
        <div>
          <TradePanel 
            currentPrice={price} 
            selectedCrypto={selectedCrypto}
            onTradeSuccess={handleTradeSuccess} 
            onTradeError={(err) => setMessage(`❌ ${err}`)} 
          />
        </div>
      </div>
    </div>
  );
}