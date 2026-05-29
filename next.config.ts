import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    domains: ["mabfrqjsfyprmbzuvddh.supabase.co"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "mabfrqjsfyprmbzuvddh.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },

  experimental: {
    serverActions: {
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
