/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Saída mínima para a imagem Docker (ver Dockerfile)
  output: 'standalone',
  images: {
    domains: ['localhost'],
  },
};

module.exports = nextConfig;

