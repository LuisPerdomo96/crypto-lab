import { useState } from 'react';

export default function NLPTestPage() {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const analyze = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:4000/api/nlp/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      setResult(await res.json());
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">🧠 Prueba de Análisis NLP</h1>
      
      <div className="card">
        <label className="block text-sm text-gray-400 mb-2">
          Ingresa un texto para analizar:
        </label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ej: Bitcoin alcanza nuevo récord histórico tras aprobación de ETF por la SEC..."
          rows="4"
          className="w-full bg-gray-800 px-4 py-2 rounded-lg border border-gray-700"
        />
        <button
          onClick={analyze}
          disabled={loading || !text}
          className="btn-primary mt-4"
        >
          {loading ? '🔄 Analizando...' : '🧠 Analizar con IA'}
        </button>
      </div>

      {result && (
        <div className="card space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-800 p-4 rounded">
              <p className="text-sm text-gray-400">Sentimiento</p>
              <p className={`text-2xl font-bold ${
                result.score > 0 ? 'text-bull' : result.score < 0 ? 'text-bear' : 'text-gray-400'
              }`}>
                {result.label} ({(result.score).toFixed(1)})
              </p>
            </div>
            <div className="bg-gray-800 p-4 rounded">
              <p className="text-sm text-gray-400">Confianza</p>
              <p className="text-2xl font-bold">{(result.confidence * 100).toFixed(1)}%</p>
            </div>
          </div>

          {result.emotions && (
            <div>
              <p className="text-sm text-gray-400 mb-2">Emociones detectadas:</p>
              <div className="grid grid-cols-4 gap-2">
                {Object.entries(result.emotions).map(([emotion, value]) => (
                  <div key={emotion} className="bg-gray-800 p-2 rounded text-center">
                    <p className="text-xs text-gray-400 capitalize">{emotion}</p>
                    <p className="text-lg font-bold">{(value * 100).toFixed(0)}%</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.narratives && result.narratives.length > 0 && (
            <div>
              <p className="text-sm text-gray-400 mb-2">Narrativas detectadas:</p>
              <div className="flex flex-wrap gap-2">
                {result.narratives.map(narrative => (
                  <span key={narrative} className="px-3 py-1 bg-blue-900/30 text-blue-300 rounded-full text-sm">
                    {narrative}
                  </span>
                ))}
              </div>
            </div>
          )}

          {result.summary && (
            <div>
              <p className="text-sm text-gray-400 mb-2">Resumen:</p>
              <p className="text-gray-300">{result.summary}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}