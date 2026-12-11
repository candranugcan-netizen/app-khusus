import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "App Khusus — Personal Hub",
    short_name: "App Khusus",
    description:
      "Aplikasi terpadu Keuangan Keluarga, Absensi & Purifikasi Harta, Kendaraan, dan Catatan Belajar.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#1D4ED8",
    orientation: "portrait",
    icons: [
      {
        src: "/logo.png",
        sizes: "any",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
