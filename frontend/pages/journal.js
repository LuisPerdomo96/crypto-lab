import { useState, useEffect } from 'react';

export default function Journal() {
  const [entries, setEntries] = useState([]);
  const [newEntry, setNewEntry] = useState({
    date: new Date().toISOString().split('T')[0],
    observation: '',
    hypothesis: '',
    result: '',
    lesson: '',
    mood: 'neutral'
  });

  useEffect(() => {
    const saved = localStorage.getItem('trading-journal');
    if (saved) setEntries(JSON.parse(saved));
  }, []);

  const saveEntry = () => {
    if (!newEntry.observation) {
      alert('Escribe al menos una observación');
      return;
    }
    
    const updated = [...entries, { ...newEntry, id: Date.now() }];
    setEntries(updated);
    localStorage.setItem('trading-journal', JSON.stringify(updated));
    
    setNewEntry({
      date: new Date().toISOString().split('T')[0],
      observation: '',
      hypothesis: '',
      result: '',
      lesson: '',
      mood: 'neutral'
    });
  };

  const deleteEntry = (id) => {
    const updated = entries.filter(e => e.id !== id);
    setEntries(updated);
    localStorage.setItem('trading-journal', JSON.stringify(updated));
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">📝 Diario de Trading</h1>
      
      <div className="card bg-blue-900/20 border-blue-800">
        <p className="text-sm">
          💡 <strong>Importante:</strong> El diario es la herramienta más importante de un trader.
          Anota TODO: lo que ves, lo que sientes, lo que aprendes. Sin diario, no hay aprendizaje.
        </p>
      </div>
      
      {/* Formulario */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">Nueva entrada</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Fecha</label>
            <input
              type="date"
              value={newEntry.date}
              onChange={(e) => setNewEntry({ ...newEntry, date: e.target.value })}
              className="w-full bg-gray-800 px-4 py-2 rounded-lg"
            />
          </div>
          
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              👁️ ¿Qué observaste en el mercado hoy?
            </label>
            <textarea
              value={newEntry.observation}
              onChange={(e) => setNewEntry({ ...newEntry, observation: e.target.value })}
              placeholder="Ej: BTC formó un doble fondo en 65k, volumen creciente..."
              rows="3"
              className="w-full bg-gray-800 px-4 py-2 rounded-lg"
            />
          </div>
          
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              🎯 ¿Qué hipótesis tienes?
            </label>
            <textarea
              value={newEntry.hypothesis}
              onChange={(e) => setNewEntry({ ...newEntry, hypothesis: e.target.value })}
              placeholder="Ej: Si rompe 66k con volumen, subirá a 68k..."
              rows="2"
              className="w-full bg-gray-800 px-4 py-2 rounded-lg"
            />
          </div>
          
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              ✅ Resultado (complétalo después)
            </label>
            <textarea
              value={newEntry.result}
              onChange={(e) => setNewEntry({ ...newEntry, result: e.target.value })}
              placeholder="¿Se cumplió tu hipótesis? ¿Por qué sí/no?"
              rows="2"
              className="w-full bg-gray-800 px-4 py-2 rounded-lg"
            />
          </div>
          
          <div>
            <label className="block text-sm text-gray-400 mb-1">
              💡 Lección aprendida
            </label>
            <textarea
              value={newEntry.lesson}
              onChange={(e) => setNewEntry({ ...newEntry, lesson: e.target.value })}
              placeholder="Ej: No debo operar sin confirmar con volumen..."
              rows="2"
              className="w-full bg-gray-800 px-4 py-2 rounded-lg"
            />
          </div>
          
          <div>
            <label className="block text-sm text-gray-400 mb-1">Estado de ánimo</label>
            <select
              value={newEntry.mood}
              onChange={(e) => setNewEntry({ ...newEntry, mood: e.target.value })}
              className="bg-gray-800 px-4 py-2 rounded-lg"
            >
              <option value="calm">😌 Tranquilo</option>
              <option value="confident">💪 Confiado</option>
              <option value="neutral">😐 Neutral</option>
              <option value="anxious">😰 Ansioso</option>
              <option value="greedy">🤑 Codicioso</option>
              <option value="fearful">😨 Temeroso</option>
            </select>
          </div>
          
          <button onClick={saveEntry} className="btn-primary w-full">
            💾 Guardar entrada
          </button>
        </div>
      </div>
      
      {/* Historial */}
      <div className="card">
        <h2 className="text-xl font-bold mb-4">📚 Entradas anteriores ({entries.length})</h2>
        
        {entries.length === 0 ? (
          <p className="text-gray-500">Aún no hay entradas. ¡Empieza a escribir!</p>
        ) : (
          <div className="space-y-4">
            {[...entries].reverse().map(entry => (
              <div key={entry.id} className="bg-gray-800 p-4 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold">{entry.date}</h3>
                  <button
                    onClick={() => deleteEntry(entry.id)}
                    className="text-xs text-red-400 hover:text-red-300"
                  >
                    🗑️ Eliminar
                  </button>
                </div>
                <div className="space-y-2 text-sm">
                  <p><strong>👁️ Observación:</strong> {entry.observation}</p>
                  {entry.hypothesis && <p><strong>🎯 Hipótesis:</strong> {entry.hypothesis}</p>}
                  {entry.result && <p><strong>✅ Resultado:</strong> {entry.result}</p>}
                  {entry.lesson && <p><strong>💡 Lección:</strong> {entry.lesson}</p>}
                  <p className="text-xs text-gray-400">Estado: {entry.mood}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}