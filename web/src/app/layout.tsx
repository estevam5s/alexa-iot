import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://iot-fita-led.vercel.app"),
  title: {
    default: "AlexaIoT | Fita de LED com ESP32",
    template: "%s | AlexaIoT",
  },
  description:
    "Painel de controle para fita de LED acionada por ESP32, com comando por voz na Alexa, MQTT em tempo real, agenda e histórico no Supabase.",
  applicationName: "AlexaIoT",
  openGraph: {
    title: "AlexaIoT | Fita de LED com ESP32",
    description:
      "Controle sua fita de LED pela Alexa, pelo painel e pelo app. MQTT em tempo real, agenda e telemetria.",
    type: "website",
    locale: "pt_BR",
    siteName: "AlexaIoT",
  },
  twitter: {
    card: "summary_large_image",
    title: "AlexaIoT | Fita de LED com ESP32",
    description: "Controle por voz, painel web e app, com MQTT e telemetria.",
  },
  // O logo é neon sobre preto: a barra de endereço acompanha esse fundo.
  appleWebApp: {
    capable: true,
    title: "AlexaIoT",
    statusBarStyle: "black-translucent",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9f7" },
    { media: "(prefers-color-scheme: dark)", color: "#100f0d" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
