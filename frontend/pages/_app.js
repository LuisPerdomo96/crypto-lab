import '../styles/globals.css';
import Link from 'next/link';

export default function App({ Component, pageProps }) {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Barra de Navegación Superior */}
      <nav className="bg-gray-900 border-b border-gray-800 px-6 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <Link href="/" className="text-2xl font-bold tracking-tight hover:text-blue-400 transition">
            🧪 CryptoLab
          </Link>
          
          <div className="flex gap-6 text-sm font-medium">
            <Link href="/" className="hover:text-blue-400 transition">Dashboard</Link>
            <Link href="/chart" className="hover:text-blue-400 transition">Gráfico</Link>
            <Link href="/simulator" className="hover:text-blue-400 transition">Simulador</Link>
            <Link href="/journal" className="hover:text-blue-400 transition">Diario</Link>
            <Link href="/learning" className="hover:text-blue-400 transition">Aprender</Link>
            <Link href="/news" className="hover:text-blue-400 transition">Noticias</Link>
            <Link href="/signals" className="hover:text-blue-400 transition">🤖 Señales IA</Link>
            <Link href="/onchain" className="hover:text-blue-400 transition">🏛️ On-Chain</Link>
            <Link href="/derivatives" className="hover:text-blue-400 transition">📈 Derivados</Link>
            <Link href="/coingecko" className="hover:text-blue-400 transition">🦎 CoinGecko</Link>
            <Link href="/backtest" className="hover:text-blue-400 transition">⏪ Backtest</Link>
            <Link href="/ml-predictions" className="hover:text-blue-400 transition">🤖 ML Predictions</Link>
          </div>
        </div>
      </nav>
      
      {/* Contenido de la página actual */}
      <main className="flex-1">
        <Component {...pageProps} />
      </main>

      {/* Footer simple */}
      <footer className="bg-gray-900 border-t border-gray-800 py-4 text-center text-xs text-gray-500">
        <p>🧪 CryptoLab - Herramienta 100% educativa. No constituye asesoría financiera.</p>
      </footer>
    </div>
  );
}