import { useState, useEffect, useCallback } from 'react';

export function usePortfolio() {
  const [portfolio, setPortfolio] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [portRes, statsRes] = await Promise.all([
        fetch('http://localhost:4000/api/portfolio'),
        fetch('http://localhost:4000/api/stats')
      ]);
      setPortfolio(await portRes.json());
      setStats(await statsRes.json());
    } catch (err) {
      console.error('Error cargando portafolio:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Actualizar cada 3 segundos
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [fetchData]);

  return { portfolio, stats, loading, refresh: fetchData };
}