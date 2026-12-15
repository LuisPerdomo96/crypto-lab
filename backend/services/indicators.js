// ============================================
// RSI (Relative Strength Index)
// ============================================
function calculateRSI(closes, period = 14) {
  if (closes.length < period + 1) return null;
  
  let gains = 0;
  let losses = 0;
  
  // Primer promedio
  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  
  const avgGain = gains / period;
  const avgLoss = losses / period;
  
  if (avgLoss === 0) return 100;
  
  const rs = avgGain / avgLoss;
  const rsi = 100 - (100 / (1 + rs));
  
  return Math.round(rsi * 100) / 100;
}

// ============================================
// MACD (Moving Average Convergence Divergence)
// ============================================
function calculateEMA(data, period) {
  const k = 2 / (period + 1);
  let ema = [data[0]];
  
  for (let i = 1; i < data.length; i++) {
    ema.push(data[i] * k + ema[i - 1] * (1 - k));
  }
  
  return ema;
}

function calculateMACD(closes, fast = 12, slow = 26, signal = 9) {
  if (closes.length < slow + signal) {
    return { macd: null, signal: null, histogram: null };
  }
  
  const emaFast = calculateEMA(closes, fast);
  const emaSlow = calculateEMA(closes, slow);
  
  const macdLine = emaFast.map((v, i) => v - emaSlow[i]);
  const signalLine = calculateEMA(macdLine.slice(slow - 1), signal);
  
  const lastMACD = macdLine[macdLine.length - 1];
  const lastSignal = signalLine[signalLine.length - 1];
  const histogram = lastMACD - lastSignal;
  
  return {
    macd: Math.round(lastMACD * 100) / 100,
    signal: Math.round(lastSignal * 100) / 100,
    histogram: Math.round(histogram * 100) / 100
  };
}

// ============================================
// BANDAS DE BOLLINGER
// ============================================
function calculateBollingerBands(closes, period = 20, multiplier = 2) {
  if (closes.length < period) {
    return { upper: null, middle: null, lower: null };
  }
  
  const slice = closes.slice(-period);
  const middle = slice.reduce((a, b) => a + b, 0) / period;
  
  const variance = slice.reduce((sum, val) => sum + Math.pow(val - middle, 2), 0) / period;
  const stdDev = Math.sqrt(variance);
  
  return {
    upper: Math.round((middle + multiplier * stdDev) * 100) / 100,
    middle: Math.round(middle * 100) / 100,
    lower: Math.round((middle - multiplier * stdDev) * 100) / 100
  };
}

// ============================================
// MEDIA MÓVIL SIMPLE
// ============================================
function calculateSMA(closes, period = 20) {
  if (closes.length < period) return null;
  const slice = closes.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

module.exports = {
  calculateRSI,
  calculateMACD,
  calculateBollingerBands,
  calculateSMA
};