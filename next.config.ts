import type { NextConfig } from "next";
const config: NextConfig = {
  // Docker builds set NEXT_STANDALONE=1: a self-contained server instead of all node_modules.
  // Nixpacks builds are unaffected.
  ...(process.env.NEXT_STANDALONE === "1" && { output: "standalone" as const }),
};
export default config;
