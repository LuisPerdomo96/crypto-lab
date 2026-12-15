export default function LearningCard({ lesson, isCompleted, onClick, onToggleComplete }) {
  return (
    <div
      onClick={onClick}
      className={`card cursor-pointer hover:border-blue-600 transition-all duration-200 ${
        isCompleted ? 'border-l-4 border-l-bull bg-green-900/10' : 'border-l-4 border-l-gray-700'
      }`}
    >
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-bold text-lg">{lesson.title}</h3>
          <span className={`text-xs px-2 py-1 rounded mt-2 inline-block ${
            lesson.level === 'CRÍTICO' ? 'bg-red-900/50 text-red-200' :
            lesson.level === 'Básico' ? 'bg-green-900/50 text-green-200' :
            'bg-purple-900/50 text-purple-200'
          }`}>
            {lesson.level}
          </span>
        </div>
        {isCompleted && <span className="text-bull text-2xl">✓</span>}
      </div>
    </div>
  );
}