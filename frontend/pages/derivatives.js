import { useEffect, useState } from 'react';
import DerivativesPanel from '../components/DerivativesPanel';

const CRYPTOS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP'];

export default function DerivativesPage() {
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:4000/api/derivatives/${selectedCrypto}`);
      setData(await res.json());
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Actualizar cada 30s
    return () => clearInterval(interval);
  }, [selectedCrypto]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="card text-center py-12">
          <p className="text-xl">📈 Cargando datos de derivados...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">📈 Mercado de Derivados</h1>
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

      <div className="card bg-blue-900/20 border-blue-800">
        <p className="text-sm">
          📊 <strong>Open Interest:</strong> Total de contratos abiertos. OI creciente = más capital entrando.
          <br />
          💰 <strong>Funding Rate:</strong> Tasa que pagan longs a shorts (o viceversa). 
          Positivo alto = muchos longs (peligro de corrección).
          <br />
          ⚖️ <strong>Long/Short:</strong> Ratio de traders. {'>'}2 = exceso de longs (contrarian: posible caída).
        </p>
      </div>

      <DerivativesPanel data={data} ticker={selectedCrypto} />
    </div>
  );
}