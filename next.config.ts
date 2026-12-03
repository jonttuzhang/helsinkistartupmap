import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  // The submit form carries a logo of up to 1 MB plus text fields.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
};

export default nextConfig;
