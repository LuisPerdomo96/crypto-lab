import { useEffect, useState, useRef } from 'react';

export function useBinanceWS(symbol = 'btcusdt') {
  const [price, setPrice] = useState(0);
  const [change24h, setChange24h] = useState(0);
  const ws = useRef(null);

  useEffect(() => {
    const wsUrl = `wss://stream.binance.com:9443/ws/${symbol}@ticker`;
    ws.current = new WebSocket(wsUrl);

    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setPrice(parseFloat(data.c)); // Precio actual
      setChange24h(parseFloat(data.P)); // Cambio 24h %
    };

    ws.current.onerror = (err) => console.error('WS Error:', err);

    return () => {
      if (ws.current) ws.current.close();
    };
  }, [symbol]);

  return { price, change24h };
}