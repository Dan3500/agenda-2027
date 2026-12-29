import type { MetadataRoute } from "next";

/** Lo que necesita el móvil para instalar la app en la pantalla de inicio. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Agenda 2027",
    short_name: "Agenda",
    lang: "es",
    start_url: "/",
    display: "standalone",
    background_color: "#2450c8",
    theme_color: "#2450c8",
    icons: [
      { src: "/icon1.png", sizes: "192x192", type: "image/png" },
      { src: "/icon2.png", sizes: "512x512", type: "image/png" },
      { src: "/icon2.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
