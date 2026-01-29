import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '20mb',
    },
  },
  // 增加 API Routes 的限制
  serverExternalPackages: [],
};

export default nextConfig;
