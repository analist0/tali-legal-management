/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Disable image optimization for Termux compatibility
  images: {
    unoptimized: true,
  },
  // Disable SWC for Termux compatibility (use Babel fallback)
  swcMinify: false,
  // Use webpack instead of Turbopack for Android compatibility
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
    // Force webpack compiler
    forceSwcTransforms: false,
  },
  // Webpack configuration for Termux
  webpack: (config, { isServer }) => {
    // Don't use native modules
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    };
    return config;
  },
}

module.exports = nextConfig
