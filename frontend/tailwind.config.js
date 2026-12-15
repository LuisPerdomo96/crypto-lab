/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,jsx}',
    './components/**/*.{js,jsx}',
    './hooks/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Colores personalizados para trading (verde para alcista, rojo para bajista)
        'bull': '#26a69a',   // Verde TradingView
        'bear': '#ef5350',   // Rojo TradingView
      }
    },
  },
  plugins: [],
};