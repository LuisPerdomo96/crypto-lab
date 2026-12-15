import { useEffect, useState } from 'react';
import CandlestickChart from '../components/CandlestickChart';

const CRYPTO_OPTIONS = [
  { symbol: 'BTCUSDT', name: 'Bitcoin' },
  { symbol: 'ETHUSDT', name: 'Ethereum' },
  { symbol: 'SOLUSDT', name: 'Solana' },
  { symbol: 'BNBUSDT', name: 'BNB' },
  { symbol: 'XRPUSDT', name: 'XRP' },
];

export default function ChartPage() {
  const [klines, setKlines] = useState([]);
  const [selectedCrypto, setSelectedCrypto] = useState(CRYPTO_OPTIONS[0]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchKlines = async () => {
      try {
        setError(null);
        const res = await fetch(`http://localhost:4000/api/klines?symbol=${selectedCrypto.symbol}`);
        
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const data = await res.json();
        setKlines(data);
        console.log(`✅ Velas cargadas de ${selectedCrypto.name}:`, data.length);
      } catch (err) {
        console.error('❌ Error cargando velas:', err);
        setError(err.message);
      }
    };
    
    fetchKlines();
    const timer = setInterval(fetchKlines, 3000);
    return () => clearInterval(timer);
  }, [selectedCrypto]);

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-red-900/30 border border-red-800 p-4 rounded-lg">
          <h2 className="text-xl font-bold text-red-400 mb-2">❌ Error de Conexión</h2>
          <p className="text-gray-300">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-3xl font-bold">📈 Gráfico de Velas</h1>
        <div className="flex gap-4">
          <select 
            value={selectedCrypto.symbol}
            onChange={(e) => setSelectedCrypto(CRYPTO_OPTIONS.find(c => c.symbol === e.target.value))}
            className="bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
          >
            {CRYPTO_OPTIONS.map(crypto => (
              <option key={crypto.symbol} value={crypto.symbol}>
                {crypto.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        <CandlestickChart data={klines} />
      </div>
    </div>
  );
}