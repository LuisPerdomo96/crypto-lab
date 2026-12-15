const TelegramBot = require('node-telegram-bot-api');

class TelegramService {
  constructor() {
    this.bot = null;
    this.chatId = null;
    this.enabled = false;
    
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (token) {
      this.bot = new TelegramBot(token, { polling: false });
      this.enabled = true;
      console.log('📱 Telegram bot inicializado');
    } else {
      console.log('⚠️  Sin token de Telegram, notificaciones desactivadas');
    }
  }

  // ============================================
  // ENVIAR MENSAJE
  // ============================================
  async sendMessage(message) {
    if (!this.enabled || !this.chatId) {
      console.log('📨 Telegram:', message);
      return;
    }

    try {
      await this.bot.sendMessage(this.chatId, message, {
        parse_mode: 'Markdown',
        disable_web_page_preview: true
      });
      console.log('✅ Mensaje enviado por Telegram');
    } catch (err) {
      console.error('❌ Error enviando Telegram:', err.message);
    }
  }

  // ============================================
  // ALERTA DE COMPRA
  // ============================================
  async sendBuyAlert(symbol, data) {
    const message = `
🟢 **SEÑAL DE COMPRA** 🟢

💰 **${symbol}**
📊 Precio: $${data.currentPrice.toLocaleString()}
🎯 Target: $${data.targetPrice?.toLocaleString() || 'N/A'}
🛑 Stop Loss: $${data.stopLoss?.toLocaleString() || 'N/A'}
📈 Confianza: ${data.confidence}%

📝 **Razón:** ${data.reason || 'Análisis ML positivo'}

⏰ ${new Date().toLocaleString()}
    `.trim();

    await this.sendMessage(message);
  }

  // ============================================
  // ALERTA DE VENTA
  // ============================================
  async sendSellAlert(symbol, data) {
    const message = `
🔴 **SEÑAL DE VENTA** 🔴

💰 **${symbol}**
📊 Precio: $${data.currentPrice?.toLocaleString() || data.exitPrice?.toLocaleString()}

📝 **Razón:** ${data.reason || 'Análisis ML negativo'}

⏰ ${new Date().toLocaleString()}
    `.trim();

    await this.sendMessage(message);
  }

  // ============================================
  // ALERTA DE CAÍDA (OPORTUNIDAD)
  // ============================================
  async sendDropAlert(symbol, data) {
    const message = `
📉 **CAÍDA DETECTADA - OPORTUNIDAD**

💰 **${symbol}**
💵 Precio actual: $${data.currentPrice.toLocaleString()}
📉 Caída 24h: ${data.change24h}%
🎯 RSI: ${data.rsi}

💡 **Podría ser buen momento para comprar**

⏰ ${new Date().toLocaleString()}
    `.trim();

    await this.sendMessage(message);
  }

  // ============================================
  // RESUMEN DIARIO
  // ============================================
  async sendDailySummary(signals) {
    const buySignals = signals.filter(s => s.signal.includes('BUY')).length;
    const sellSignals = signals.filter(s => s.signal.includes('SELL')).length;
    
    const message = `
📊 **RESUMEN DIARIO** 📊

🟢 Compras: ${buySignals}
🔴 Ventas: ${sellSignals}
⚪ Hold: ${signals.length - buySignals - sellSignals}

**Señales fuertes:**
${signals.filter(s => s.signal.includes('STRONG')).map(s => 
  `• ${s.symbol}: ${s.signal} (${s.confidence}%)`
).join('\n') || 'Ninguna'}

⏰ ${new Date().toLocaleString()}
    `.trim();

    await this.sendMessage(message);
  }

  // ============================================
  // SET CHAT ID
  // ============================================
  setChatId(chatId) {
    this.chatId = chatId;
    console.log(`✅ Chat ID de Telegram configurado: ${chatId}`);
  }
}

module.exports = { TelegramService };