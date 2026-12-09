import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development", // PWA mati saat coding (lokal), aktif saat deploy
  register: true,
});

const nextConfig: NextConfig = {
  // Tambahkan baris ini untuk mendiamkan error Turbopack
  turbopack: {}, 

  // @ts-ignore
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default withPWA(nextConfig);