import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  transpilePackages: ["three"],
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
};

export default nextConfig;
