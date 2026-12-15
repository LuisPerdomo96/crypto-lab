class MLService {
  constructor() {
    this.cache = {};
  }

  // ============================================
  // REGRESIÓN LINEAL MULTIVARIANTE (MEJORADA)
  // ============================================
  multipleLinearRegression(X, y) {
    const n = y.length;
    const numFeatures = X[0].length;
    
    // Calcular medias
    const yMean = y.reduce((a, b) => a + b, 0) / n;
    const xMeans = [];
    for (let f = 0; f < numFeatures; f++) {
      xMeans.push(X.reduce((sum, row) => sum + row[f], 0) / n);
    }
    
    // Calcular coeficientes usando mínimos cuadrados
    // Simplificación: calcular correlación de cada feature con el target
    const coefficients = [];
    for (let f = 0; f < numFeatures; f++) {
      let numerator = 0;
      let denominator = 0;
      
      for (let i = 0; i < n; i++) {
        numerator += (X[i][f] - xMeans[f]) * (y[i] - yMean);
        denominator += Math.pow(X[i][f] - xMeans[f], 2);
      }
      
      coefficients.push(denominator !== 0 ? numerator / denominator : 0);
    }
    
    // Calcular intercepto
    let intercept = yMean;
    for (let f = 0; f < numFeatures; f++) {
      intercept -= coefficients[f] * xMeans[f];
    }
    
    return {
      predict: (features) => {
        let prediction = intercept;
        for (let f = 0; f < numFeatures; f++) {
          prediction += coefficients[f] * (features[f] || 0);
        }
        return prediction;
      },
      coefficients,
      intercept
    };
  }

  // ============================================
  // CLASIFICADOR K-NN (K-Nearest Neighbors)
  // ============================================
  knnClassifier(X, y, k = 5) {
    return {
      predict: (features) => {
        // Calcular distancia euclidiana a todos los puntos
        const distances = X.map((row, idx) => {
          let distance = 0;
          for (let f = 0; f < row.length; f++) {
            distance += Math.pow(row[f] - (features[f] || 0), 2);
          }
          return { distance: Math.sqrt(distance), label: y[idx] };
        });
        
        // Ordenar por distancia y tomar los k más cercanos
        distances.sort((a, b) => a.distance - b.distance);
        const kNearest = distances.slice(0, k);
        
        // Votar por mayoría
        const votes = { 0: 0, 1: 0 };
        kNearest.forEach(n => votes[n.label]++);
        
        return votes[1] > votes[0] ? 1 : 0;
      }
    };
  }

  // ============================================
  // EXTRAER FEATURES MEJORADAS
  // ============================================
  extractFeatures(klines, index, lookback = 20) {
    const features = [];
    const candle = klines[index];
    
    // 1. Cambios porcentuales de las últimas N velas (MUY IMPORTANTE)
    for (let i = 1; i <= lookback; i++) {
      if (index - i >= 0) {
        const change = (klines[index - i + 1].close - klines[index - i].close) / klines[index - i].close;
        features.push(change * 100); // En porcentaje
      } else {
        features.push(0);
      }
    }
    
    // 2. RSI (14 períodos)
    const rsi = this.calculateRSI(klines.slice(Math.max(0, index - 20), index + 1), 14);
    features.push(rsi);
    
    // 3. Distancia a la media móvil de 20 períodos
    const ma20 = klines.slice(Math.max(0, index - 19), index + 1)
      .reduce((sum, k) => sum + k.close, 0) / 20;
    const distanceToMA = ((candle.close - ma20) / ma20) * 100;
    features.push(distanceToMA);
    
    // 4. Volumen relativo (comparado con promedio de 20 velas)
    const avgVolume = klines.slice(Math.max(0, index - 20), index)
      .reduce((sum, k) => sum + k.volume, 0) / 20;
    const volumeRatio = candle.volume / (avgVolume || 1);
    features.push(Math.min(volumeRatio, 5)); // Cap en 5x
    
    // 5. Rango de la vela (high - low) / close
    const candleRange = ((candle.high - candle.low) / candle.close) * 100;
    features.push(candleRange);
    
    // 6. Posición del cierre en el rango (close - low) / (high - low)
    const closePosition = candleRange > 0 ? (candle.close - candle.low) / (candle.high - candle.low) : 0.5;
    features.push(closePosition);
    
    // 7. Momentum (cambio de las últimas 5 velas)
    if (index >= 5) {
      const momentum = ((candle.close - klines[index - 5].close) / klines[index - 5].close) * 100;
      features.push(momentum);
    } else {
      features.push(0);
    }
    
    // 8. Volatilidad (desviación estándar de los últimos 10 cambios)
    const recentChanges = [];
    for (let i = 1; i <= 10 && index - i >= 0; i++) {
      recentChanges.push(
        (klines[index - i + 1].close - klines[index - i].close) / klines[index - i].close
      );
    }
    if (recentChanges.length > 1) {
      const mean = recentChanges.reduce((a, b) => a + b, 0) / recentChanges.length;
      const variance = recentChanges.reduce((sum, c) => sum + Math.pow(c - mean, 2), 0) / recentChanges.length;
      features.push(Math.sqrt(variance) * 100); // Volatilidad en porcentaje
    } else {
      features.push(0);
    }
    
    return features;
  }

  // ============================================
  // PREPARAR DATOS DE ENTRENAMIENTO
  // ============================================
  prepareTrainingData(klines, lookback = 20) {
    const data = [];
    
    // Empezar desde lookback para tener suficientes datos históricos
    for (let i = lookback + 20; i < klines.length - 1; i++) {
      const features = this.extractFeatures(klines, i, lookback);
      
      // Target: cambio porcentual de la PRÓXIMA vela
      const currentPrice = klines[i].close;
      const nextPrice = klines[i + 1].close;
      const targetChange = ((nextPrice - currentPrice) / currentPrice) * 100;
      
      data.push({
        features,
        targetChange,
        direction: nextPrice > currentPrice ? 1 : 0,
        currentPrice,
        nextPrice
      });
    }
    
    return data;
  }

  // ============================================
  // PREDECIR PRÓXIMO MOVIMIENTO
  // ============================================
  async predictNextMovement(symbol, klines) {
    const cacheKey = `ml_${symbol}`;
    
    // Caché de 30 segundos
    if (this.cache[cacheKey] && (Date.now() - this.cache[cacheKey].timestamp) < 30000) {
      return this.cache[cacheKey].data;
    }

    try {
      if (klines.length < 100) {
        return { error: 'Datos insuficientes (mínimo 100 velas)' };
      }

      // Preparar datos de entrenamiento
      const trainingData = this.prepareTrainingData(klines, 20);
      if (trainingData.length < 50) {
        return { error: 'Datos insuficientes para entrenar' };
      }

      const X = trainingData.map(d => d.features);
      const yRegression = trainingData.map(d => d.targetChange);
      const yClassification = trainingData.map(d => d.direction);

      // Entrenar modelos
      const regressionModel = this.multipleLinearRegression(X, yRegression);
      const knnModel = this.knnClassifier(X, yClassification, 7);

      // Extraer features del momento actual
      const currentFeatures = this.extractFeatures(klines, klines.length - 1, 20);
      const currentPrice = klines[klines.length - 1].close;
      const currentRSI = this.calculateRSI(klines.slice(-21), 14);
      
      // Volumen relativo actual
      const avgVolume = klines.slice(-21, -1).reduce((sum, k) => sum + k.volume, 0) / 20;
      const volumeRatio = klines[klines.length - 1].volume / (avgVolume || 1);

      // Hacer predicciones
      const predictedChange = regressionModel.predict(currentFeatures);
      const predictedDirection = knnModel.predict(currentFeatures);
      
      const predictedPrice = currentPrice * (1 + predictedChange / 100);
      
      // Calcular confianza basada en múltiples factores
      let confidence = 50;
      
      // 1. Fuerza de la predicción del modelo
      const predictionStrength = Math.min(Math.abs(predictedChange) * 10, 20);
      confidence += predictionStrength;
      
      // 2. Acuerdo entre modelos
      const modelsAgree = (predictedChange > 0 && predictedDirection === 1) ||
                          (predictedChange < 0 && predictedDirection === 0);
      if (modelsAgree) confidence += 10;
      else confidence -= 5;
      
      // 3. RSI
      if (currentRSI < 30) confidence += 10; // Sobreventa = oportunidad de compra
      else if (currentRSI > 70) confidence += 10; // Sobrecompra = oportunidad de venta
      else if (currentRSI >= 40 && currentRSI <= 60) confidence -= 5; // Zona neutral
      
      // 4. Volumen
      if (volumeRatio > 1.5) confidence += 5; // Volumen alto = señal más fuerte
      
      // 5. Consistencia histórica (qué tan bien predicen los features)
      const recentPredictions = trainingData.slice(-20).map(d => {
        const pred = regressionModel.predict(d.features);
        return Math.sign(pred) === Math.sign(d.targetChange) ? 1 : 0;
      });
      const historicalAccuracy = recentPredictions.reduce((a, b) => a + b, 0) / recentPredictions.length;
      confidence += (historicalAccuracy - 0.5) * 20; // Bonus si el modelo es preciso
      
      confidence = Math.max(30, Math.min(95, confidence));

      // Determinar señal final
      let signal = 'HOLD';
      let action = null;
      
      if (predictedChange > 0.5 && currentRSI < 70 && confidence > 65) {
        signal = 'BUY';
        action = {
          type: 'BUY',
          entryPrice: currentPrice,
          targetPrice: currentPrice * 1.02, // Take Profit 2%
          stopLoss: currentPrice * 0.98, // Stop Loss 2%
          confidence: Math.round(confidence),
          reason: `ML predice +${predictedChange.toFixed(2)}%, RSI: ${currentRSI.toFixed(1)}, Confianza: ${confidence.toFixed(0)}%`
        };
      } else if (predictedChange < -0.5 || currentRSI > 75) {
        signal = 'SELL';
        action = {
          type: 'SELL',
          exitPrice: currentPrice,
          confidence: Math.round(confidence),
          reason: `ML predice ${predictedChange.toFixed(2)}%, RSI: ${currentRSI.toFixed(1)}`
        };
      }

      const result = {
        symbol,
        currentPrice,
        predictedPrice: Math.round(predictedPrice * 100) / 100,
        predictedChange: Math.round(predictedChange * 100) / 100,
        rsi: Math.round(currentRSI * 100) / 100,
        volumeRatio: Math.round(volumeRatio * 100) / 100,
        signal,
        confidence: Math.round(confidence),
        action,
        modelInfo: {
          trainingSamples: trainingData.length,
          historicalAccuracy: Math.round(historicalAccuracy * 100),
          modelsAgree,
          predictionStrength: predictionStrength.toFixed(2)
        },
        timestamp: new Date().toISOString()
      };

      this.cache[cacheKey] = { data: result, timestamp: Date.now() };
      
      const signalEmoji = signal === 'BUY' ? '🟢' : signal === 'SELL' ? '🔴' : '⚪';
      console.log(`${signalEmoji} ML ${symbol}: ${signal} (${confidence.toFixed(0)}%, predicción: ${predictedChange >= 0 ? '+' : ''}${predictedChange.toFixed(2)}%, RSI: ${currentRSI.toFixed(1)})`);
      
      return result;
    } catch (err) {
      console.error('❌ Error en ML:', err.message);
      return { error: err.message };
    }
  }

  // ============================================
  // CALCULAR RSI
  // ============================================
  calculateRSI(klines, period = 14) {
    if (klines.length < period + 1) return 50;
    
    let gains = 0;
    let losses = 0;
    
    for (let i = 1; i <= period; i++) {
      const change = klines[klines.length - i].close - klines[klines.length - i - 1].close;
      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }
    
    const avgGain = gains / period;
    const avgLoss = losses / period;
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    const rsi = 100 - (100 / (1 + rs));
    
    return rsi;
  }

  // ============================================
  // GENERAR SEÑAL DE TRADING COMBINADA
  // ============================================
  generateTradingSignal(mlPrediction, technicalIndicators, derivativesData) {
    let score = 0;
    const reasons = [];
    
    // ML Prediction (40%)
    if (mlPrediction.signal === 'BUY') {
      score += mlPrediction.confidence * 0.4;
      reasons.push(`ML: ${mlPrediction.action?.reason || 'Predicción positiva'}`);
    } else if (mlPrediction.signal === 'SELL') {
      score -= mlPrediction.confidence * 0.4;
      reasons.push(`ML: ${mlPrediction.action?.reason || 'Predicción negativa'}`);
    }
    
    // Indicadores técnicos (30%)
    if (technicalIndicators) {
      if (technicalIndicators.rsi < 30) {
        score += 20;
        reasons.push('RSI sobreventa (<30)');
      } else if (technicalIndicators.rsi > 70) {
        score -= 20;
        reasons.push('RSI sobrecompra (>70)');
      }
      
      if (technicalIndicators.macd?.histogram > 0) {
        score += 10;
        reasons.push('MACD alcista');
      } else if (technicalIndicators.macd?.histogram < 0) {
        score -= 10;
        reasons.push('MACD bajista');
      }
    }
    
    // Derivados (30%)
    if (derivativesData) {
      if (derivativesData.derivativesScore > 60) {
        score += 15;
        reasons.push('Derivados alcistas');
      } else if (derivativesData.derivativesScore < 40) {
        score -= 15;
        reasons.push('Derivados bajistas');
      }
    }
    
    let finalSignal = 'HOLD';
    if (score > 60) finalSignal = 'STRONG_BUY';
    else if (score > 40) finalSignal = 'BUY';
    else if (score < -60) finalSignal = 'STRONG_SELL';
    else if (score < -40) finalSignal = 'SELL';
    
    return {
      signal: finalSignal,
      score: Math.round(score),
      reasons,
      mlPrediction,
      timestamp: new Date().toISOString()
    };
  }

  clearCache() {
    this.cache = {};
    console.log('🗑️  Caché de ML limpiado');
  }
}

module.exports = { MLService };