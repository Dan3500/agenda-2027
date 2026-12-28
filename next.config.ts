import type { NextConfig } from "next";

// Hostinger exige un objeto (no una función) y añade él mismo `output`.
const nextConfig: NextConfig = {
  poweredByHeader: false,
};

export default nextConfig;
