import { useState, useEffect } from 'react';

const lessons = [
  {
    id: 1,
    title: '🕯️ Velas Japonesas',
    level: 'Básico',
    content: `
      <h3>¿Qué es una vela japonesa?</h3>
      <p>Una vela muestra 4 precios en un período de tiempo:</p>
      <ul>
        <li><strong>Apertura:</strong> Precio al inicio del período</li>
        <li><strong>Cierre:</strong> Precio al final del período</li>
        <li><strong>Máximo:</strong> Precio más alto alcanzado</li>
        <li><strong>Mínimo:</strong> Precio más bajo alcanzado</li>
      </ul>
      <h3>Colores</h3>
      <ul>
        <li>🟢 <strong>Verde (bull):</strong> El cierre fue mayor que la apertura (precio subió)</li>
        <li>🔴 <strong>Rojo (bear):</strong> El cierre fue menor que la apertura (precio bajó)</li>
      </ul>
      <h3>Patrones básicos</h3>
      <ul>
        <li><strong>Doji:</strong> Apertura ≈ Cierre (indecisión)</li>
        <li><strong>Martillo:</strong> Cuerpo pequeño arriba, mecha larga abajo (posible reversión alcista)</li>
        <li><strong>Envolvente alcista:</strong> Vela verde grande que "envuelve" la roja anterior</li>
      </ul>
    `,
    exercise: 'Observa el gráfico 10 minutos. Identifica 3 velas doji y 2 martillos.',
    completed: false
  },
  {
    id: 2,
    title: '📊 RSI (Relative Strength Index)',
    level: 'Básico',
    content: `
      <h3>¿Qué es el RSI?</h3>
      <p>Es un oscilador que mide la velocidad y magnitud de los cambios de precio. Va de 0 a 100.</p>
      <h3>Fórmula</h3>
      <p><code>RSI = 100 - (100 / (1 + RS))</code></p>
      <p>Donde RS = Promedio de ganancias / Promedio de pérdidas (en 14 períodos)</p>
      <h3>Interpretación</h3>
      <ul>
        <li><strong>RSI > 70:</strong> Sobrecompra → Posible corrección bajista</li>
        <li><strong>RSI < 30:</strong> Sobreventa → Posible rebote alcista</li>
        <li><strong>RSI 30-70:</strong> Zona neutral</li>
      </ul>
      <h3>⚠️ Limitaciones</h3>
      <p>En tendencias fuertes, el RSI puede permanecer en sobrecompra/sobreventa por mucho tiempo. ¡No operes solo con RSI!</p>
    `,
    exercise: 'Anota cada vez que RSI cruce 70 o 30. ¿Qué pasó con el precio en las siguientes 5 velas?',
    completed: false
  },
  {
    id: 3,
    title: '📈 MACD',
    level: 'Intermedio',
    content: `
      <h3>¿Qué es el MACD?</h3>
      <p>MACD = Moving Average Convergence Divergence. Muestra la relación entre dos medias móviles.</p>
      <h3>Componentes</h3>
      <ul>
        <li><strong>Línea MACD:</strong> EMA 12 - EMA 26</li>
        <li><strong>Línea de señal:</strong> EMA 9 de la línea MACD</li>
        <li><strong>Histograma:</strong> MACD - Señal</li>
      </ul>
      <h3>Señales</h3>
      <ul>
        <li><strong>Cruce alcista:</strong> MACD cruza por encima de la señal → Posible subida</li>
        <li><strong>Cruce bajista:</strong> MACD cruza por debajo de la señal → Posible bajada</li>
        <li><strong>Histograma creciendo:</strong> Tendencia se fortalece</li>
      </ul>
    `,
    exercise: 'Identifica 3 cruces de MACD. ¿Fueron buenas señales? ¿Por qué?',
    completed: false
  },
  {
    id: 4,
    title: '🎯 Gestión de Riesgo',
    level: 'CRÍTICO',
    content: `
      <h3>La regla más importante del trading</h3>
      <p><strong>NUNCA arriesgues más del 1-2% de tu capital en una sola operación.</strong></p>
      <h3>Ejemplo</h3>
      <p>Si tienes $10,000, el máximo que debes perder en un trade es $100-200.</p>
      <h3>Stop Loss</h3>
      <p>Siempre define ANTES de entrar dónde saldrás si te equivocas.</p>
      <p>Ejemplo: Compras BTC a $65,000. Stop loss a $64,000 (-1.5%). Si llega ahí, vendes automáticamente.</p>
      <h3>Ratio Riesgo/Beneficio</h3>
      <p>Busca operaciones donde el beneficio potencial sea al menos 2x el riesgo.</p>
      <p>Ejemplo: Riesgo $100, beneficio potencial $200+ → Ratio 1:2 ✅</p>
      <h3>🚨 Reglas de oro</h3>
      <ul>
        <li>Nunca operes con dinero que no puedas permitirte perder</li>
        <li>Nunca muevas tu stop loss para "darle más espacio"</li>
        <li>Si pierdes 3 trades seguidos, PARA y analiza</li>
        <li>El objetivo NO es ganar siempre, es gestionar el riesgo</li>
      </ul>
    `,
    exercise: 'Calcula: si tienes $10,000 y arriesgas 2%, ¿cuánto es tu stop loss máximo por trade?',
    completed: false
  },
  {
    id: 5,
    title: '🧠 Psicología del Trading',
    level: 'Avanzado',
    content: `
      <h3>Los 2 enemigos del trader</h3>
      <ul>
        <li><strong>Miedo:</strong> Te hace vender demasiado pronto o no entrar</li>
        <li><strong>Codicia:</strong> Te hace mantener posiciones ganadoras demasiado o arriesgar de más</li>
      </ul>
      <h3>FOMO (Fear Of Missing Out)</h3>
      <p>El miedo a "perderse" una oportunidad te hace comprar en máximos. <strong>NUNCA operes por FOMO.</strong></p>
      <h3>Revenge Trading</h3>
      <p>Después de perder, quieres "recuperar" rápido y haces operaciones impulsivas. <strong>Si pierdes 2-3 trades, PARA.</strong></p>
      <h3>Consejos</h3>
      <ul>
        <li>Opera solo con tu plan, nunca por emociones</li>
        <li>Acepta que vas a perder trades (es parte del juego)</li>
        <li>Lleva un diario (¡úsalo!)</li>
        <li>Si sientes emociones fuertes, ALÉJATE del gráfico</li>
      </ul>
    `,
    exercise: 'La próxima vez que sientas urgencia de operar, espera 10 minutos. ¿Cambiaste de opinión?',
    completed: false
  }
];

export default function Learning() {
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [completed, setCompleted] = useState([]);

  useEffect(() => {
    const saved = localStorage.getItem('completed-lessons');
    if (saved) setCompleted(JSON.parse(saved));
  }, []);

  const toggleComplete = (id) => {
    const updated = completed.includes(id)
      ? completed.filter(x => x !== id)
      : [...completed, id];
    setCompleted(updated);
    localStorage.setItem('completed-lessons', JSON.stringify(updated));
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">📚 Módulo de Aprendizaje</h1>
      
      <div className="card bg-blue-900/20 border-blue-800">
        <p className="text-sm">
          🎯 <strong>Roadmap:</strong> Completa las lecciones en orden. No saltes a la siguiente
          hasta entender bien la actual. El trading es 80% psicología y 20% técnica.
        </p>
      </div>
      
      {/* Lista de lecciones */}
      <div className="space-y-3">
        {lessons.map(lesson => (
          <div
            key={lesson.id}
            className={`card cursor-pointer hover:border-blue-600 transition ${
              completed.includes(lesson.id) ? 'border-bull bg-green-900/10' : ''
            }`}
            onClick={() => setSelectedLesson(lesson)}
          >
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold">{lesson.title}</h3>
                <span className={`text-xs px-2 py-1 rounded ${
                  lesson.level === 'CRÍTICO' ? 'bg-red-900 text-red-200' :
                  lesson.level === 'Básico' ? 'bg-green-900 text-green-200' :
                  lesson.level === 'Intermedio' ? 'bg-yellow-900 text-yellow-200' :
                  'bg-purple-900 text-purple-200'
                }`}>
                  {lesson.level}
                </span>
              </div>
              {completed.includes(lesson.id) && (
                <span className="text-bull text-2xl">✓</span>
              )}
            </div>
          </div>
        ))}
      </div>
      
      {/* Modal de lección */}
      {selectedLesson && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-bold">{selectedLesson.title}</h2>
              <button
                onClick={() => setSelectedLesson(null)}
                className="text-2xl text-gray-400 hover:text-white"
              >
                ×
              </button>
            </div>
            
            <div
              className="prose prose-invert max-w-none mb-6"
              dangerouslySetInnerHTML={{ __html: selectedLesson.content }}
            />
            
            <div className="bg-blue-900/20 border border-blue-800 rounded-lg p-4 mb-4">
              <h3 className="font-bold mb-2">🎯 Ejercicio práctico</h3>
              <p>{selectedLesson.exercise}</p>
            </div>
            
            <button
              onClick={() => toggleComplete(selectedLesson.id)}
              className={`w-full py-3 rounded-lg font-bold ${
                completed.includes(selectedLesson.id)
                  ? 'bg-gray-700 hover:bg-gray-600'
                  : 'bg-bull hover:bg-green-600'
              }`}
            >
              {completed.includes(selectedLesson.id)
                ? '✓ Marcada como completada (clic para desmarcar)'
                : 'Marcar como completada'}
            </button>
          </div>
        </div>
      )}
      
      {/* Progreso */}
      <div className="card">
        <h2 className="text-xl font-bold mb-2">📊 Tu progreso</h2>
        <div className="flex items-center gap-4">
          <div className="flex-1 bg-gray-800 rounded-full h-4">
            <div
              className="bg-bull h-4 rounded-full transition-all"
              style={{ width: `${(completed.length / lessons.length) * 100}%` }}
            />
          </div>
          <span className="font-bold">
            {completed.length} / {lessons.length}
          </span>
        </div>
      </div>
    </div>
  );
}