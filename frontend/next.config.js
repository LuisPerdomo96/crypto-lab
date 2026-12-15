/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Configuración para que el frontend sepa dónde está el backend
  env: {
    API_URL: process.env.API_URL || 'http://localhost:4000/api',
  },
};

module.exports = nextConfig;