import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/playground/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
    ];
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  outputFileTracingIncludes: {
    "/api/editor-types": [
      "./node_modules/@types/react/{index,global,jsx-runtime}.d.ts",
      "./node_modules/@types/react-dom/{index,client}.d.ts",
      "./node_modules/csstype/index.d.ts",
      "./node_modules/next/{index,types,dist/types}.d.ts",
      "./node_modules/next/dist/lib/metadata/types/*.d.ts",
    ],
    "/api/template/*": ["./vibecode-starters/**/*"],
  },
  partialPrefetching: true,
  serverExternalPackages: ["@prisma/orm-mongo"],
  webpack(config) {
    config.module.rules.push({
      test: /app[\\/]globals\.css$/,
      enforce: "pre",
      use: ["@tailwindcss/turbopack"],
    });
    return config;
  },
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
