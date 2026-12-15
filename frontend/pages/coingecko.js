import { useEffect, useState } from 'react';
import CoinGeckoPanel from '../components/CoinGeckoPanel';

const CRYPTOS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP'];

export default function CoinGeckoPage() {
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [coinData, setCoinData] = useState(null);
  const [topCoins, setTopCoins] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [coinRes, topRes] = await Promise.all([
        fetch(`http://localhost:4000/api/coingecko/coin/${selectedCrypto}`),
        fetch('http://localhost:4000/api/coingecko/top?limit=10')
      ]);
      setCoinData(await coinRes.json());
      setTopCoins(await topRes.json());
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [selectedCrypto]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card text-center py-12">
          <p className="text-xl">🦎 Cargando datos de CoinGecko...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">🦎 Análisis Fundamental (CoinGecko)</h1>
        <select
          value={selectedCrypto}
          onChange={(e) => setSelectedCrypto(e.target.value)}
          className="bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
        >
          {CRYPTOS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <CoinGeckoPanel data={coinData} />

      {/* Top 10 Cryptos */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">🏆 Top 10 Cryptos por Market Cap</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-gray-400 border-b border-gray-700">
              <tr>
                <th className="text-left p-2">#</th>
                <th className="text-left p-2">Moneda</th>
                <th className="text-right p-2">Precio</th>
                <th className="text-right p-2">1h</th>
                <th className="text-right p-2">24h</th>
                <th className="text-right p-2">7d</th>
                <th className="text-right p-2">Market Cap</th>
                <th className="text-right p-2">Volumen 24h</th>
              </tr>
            </thead>
            <tbody>
              {topCoins.map(coin => (
                <tr key={coin.rank} className="border-b border-gray-800 hover:bg-gray-800/50">
                  <td className="p-2 text-gray-400">{coin.rank}</td>
                  <td className="p-2">
                    <div className="flex items-center gap-2">
                      <img src={coin.image} alt={coin.name} className="w-6 h-6 rounded-full" />
                      <div>
                        <p className="font-bold">{coin.name}</p>
                        <p className="text-xs text-gray-400">{coin.symbol}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-2 text-right font-mono">${coin.price.toLocaleString()}</td>
                  <td className={`p-2 text-right ${coin.change1h >= 0 ? 'text-bull' : 'text-bear'}`}>
                    {coin.change1h?.toFixed(2) || '0.00'}%
                  </td>
                  <td className={`p-2 text-right ${coin.change24h >= 0 ? 'text-bull' : 'text-bear'}`}>
                    {coin.change24h?.toFixed(2) || '0.00'}%
                  </td>
                  <td className={`p-2 text-right ${coin.change7d >= 0 ? 'text-bull' : 'text-bear'}`}>
                    {coin.change7d?.toFixed(2) || '0.00'}%
                  </td>
                  <td className="p-2 text-right font-mono">
                    ${(coin.marketCap / 1e9).toFixed(2)}B
                  </td>
                  <td className="p-2 text-right font-mono">
                    ${(coin.volume24h / 1e6).toFixed(2)}M
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}