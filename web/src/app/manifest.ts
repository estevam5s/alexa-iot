import type { MetadataRoute } from "next";

/**
 * Manifesto do site instalável.
 *
 * O fundo é preto porque o logo é neon sobre preto: em splash claro ele
 * desapareceria. Isso vale nos dois temas, já que a splash aparece antes de o
 * app saber qual tema o sistema usa.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AlexaIoT — Fita de LED com ESP32",
    short_name: "AlexaIoT",
    description:
      "Controle a fita de LED pela Alexa, pelo painel e pelo app, com MQTT em tempo real e telemetria.",
    start_url: "/painel",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    lang: "pt-BR",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
