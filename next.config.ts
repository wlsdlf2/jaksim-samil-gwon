import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: { "/**/opengraph-image*": ["./assets/DoHyeon-Regular.ttf"] },
  outputFileTracingExcludes: { "/**": ["node_modules/@electric-sql/**"] },
};
export default config;
