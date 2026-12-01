import type { NextConfig } from "next";

// The site is one static page with no server features, so it builds to plain files in `out/`.
const nextConfig: NextConfig = {
  output: "export",
};

export default nextConfig;
