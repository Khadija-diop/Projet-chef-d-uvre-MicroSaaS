import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produit .next/standalone : un server.js et les seuls node_modules reellement utilises,
  // ce qui garde l'image Docker de production minimale (cf. frontend/Dockerfile).
  output: "standalone",
};

export default nextConfig;
