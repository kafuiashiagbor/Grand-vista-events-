import type { NextConfig } from "next";

// This is an admin app where every page reads the signed-in session and live
// data, so we use plain request-time rendering instead of Cache Components.
const nextConfig: NextConfig = {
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
