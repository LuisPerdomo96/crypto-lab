import { useEffect, useState } from 'react';
import OnChainPanel from '../components/OnChainPanel';

const CRYPTOS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP'];

export default function OnChainPage() {
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [metrics, setMetrics] = useState(null);
  const [allChains, setAllChains] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch en paralelo
      const [metricsRes, chainsRes] = await Promise.all([
        fetch(`http://localhost:4000/api/onchain/${selectedCrypto}`),
        fetch('http://localhost:4000/api/onchain/chains')
      ]);
      
      // Parsear respuestas
      let metricsData = null;
      let chainsData = [];
      
      try {
        metricsData = await metricsRes.json();
      } catch (e) {
        console.error('Error parsing metrics:', e);
      }
      
      try {
        const tempChains = await chainsRes.json();
        // Validar que sea un array
        if (Array.isArray(tempChains)) {
          chainsData = tempChains;
        } else {
          console.warn('⚠️  chains no es un array:', tempChains);
          chainsData = [];
        }
      } catch (e) {
        console.error('Error parsing chains:', e);
        chainsData = [];
      }
      
      setMetrics(metricsData);
      setAllChains(chainsData);
      
    } catch (err) {
      console.error('Error cargando datos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedCrypto]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card text-center py-12">
          <p className="text-xl">🏗️ Cargando datos on-chain...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">🏛️ Análisis On-Chain</h1>
        <select
          value={selectedCrypto}
          onChange={(e) => setSelectedCrypto(e.target.value)}
          className="bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
        >
          {CRYPTOS.map(crypto => (
            <option key={crypto} value={crypto}>{crypto}</option>
          ))}
        </select>
      </div>

      {/* Panel de métricas */}
      {metrics && !metrics.error ? (
        <OnChainPanel metrics={metrics} ticker={selectedCrypto} />
      ) : (
        <div className="card">
          <h3 className="text-lg font-bold mb-2">🏛️ Datos On-Chain ({selectedCrypto})</h3>
          <p className="text-yellow-400 text-center py-4">
            {metrics?.error || 'No hay datos disponibles'}
          </p>
        </div>
      )}

      {/* Comparativa de Chains - CON VALIDACIÓN */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">📊 TVL por Blockchain</h2>
        
        {!allChains || allChains.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p>📭 No hay datos de chains disponibles</p>
            <p className="text-sm mt-2">
              Verifica que el backend esté corriendo y DefiLlama responda
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {allChains.slice(0, 10).map((chain, index) => (
              <div 
                key={chain.name || index} 
                className="flex items-center justify-between p-3 bg-gray-800 rounded hover:bg-gray-750 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 w-8 font-mono">#{index + 1}</span>
                  <span className="font-bold text-white">{chain.name}</span>
                </div>
                <div className="flex items-center gap-6">
                  <span className="font-bold text-white font-mono">
                    {chain.tvl >= 1e9 
                      ? `$${(chain.tvl / 1e9).toFixed(2)}B`
                      : chain.tvl >= 1e6 
                      ? `$${(chain.tvl / 1e6).toFixed(2)}M`
                      : `$${(chain.tvl / 1e3).toFixed(2)}k`
                    }
                  </span>
                  <span className={`text-sm font-mono w-16 text-right ${
                    chain.change24h >= 0 ? 'text-bull' : 'text-bear'
                  }`}>
                    {chain.change24h >= 0 ? '+' : ''}{chain.change24h?.toFixed(2) || '0.00'}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}