import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  cacheComponents: true,
  partialPrefetching: true,
  devIndicators: { position: 'top-right' },
};

export default nextConfig;
