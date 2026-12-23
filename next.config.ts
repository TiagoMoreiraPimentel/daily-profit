import type { NextConfig } from "next";
import pkg from "./package.json";

// O SHA muda a cada deploy (Vercel); a versão semântica muda em releases.
const commit = (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "dev";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_VERSAO: pkg.version,
    NEXT_PUBLIC_COMMIT: commit,
  },
  /* config options here */
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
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
