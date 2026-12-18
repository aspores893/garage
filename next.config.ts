import type { NextConfig } from 'next';
const config: NextConfig = {
  output: 'standalone',
  // Local review only: lets an isolated second dev server use its own build directory.
  distDir: process.env.GARAGE_DIST_DIR || '.next',
  poweredByHeader: false,
  devIndicators: false,
  // The development server is reached from loopback and the private Homebase proxy.
  allowedDevOrigins: ['127.0.0.1', 'garage.home.arpa'],
  serverExternalPackages: ['sharp', 'postgres'],
  async headers() {
    return [{source:'/:path*',headers:[
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'X-Frame-Options',value:'DENY'},
      {key:'Referrer-Policy',value:'no-referrer'},
      {key:'Permissions-Policy',value:'camera=(self), microphone=(), geolocation=()'},
    ]}];
  },
};
export default config;
