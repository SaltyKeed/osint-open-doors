import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A small server with only what it needs, for the Docker image (D7, ARCHITECTURE.md section 6).
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
