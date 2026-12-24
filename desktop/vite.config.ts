import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

const aqui = (caminho: string) => fileURLToPath(new URL(caminho, import.meta.url));

/**
 * O aplicativo de computador não reescreve o painel: ele importa os componentes
 * de `web/src` e monta as telas em torno deles.
 *
 * Duplicar a interface daria duas verdades sobre como um cartão é desenhado, e
 * elas divergiriam na primeira correção feita só de um lado. O que muda entre
 * painel e desktop é o transporte — servidor contra Supabase direto — não o
 * desenho.
 *
 * Dois cuidados fazem isso funcionar:
 *
 * 1. Os quatro módulos do Next usados pelos componentes compartilhados apontam
 *    para adaptadores locais. São APIs pequenas: link, navegação, import
 *    dinâmico e imagem.
 * 2. `dedupe` obriga React, Three e companhia a resolverem sempre em
 *    `desktop/node_modules`. Sem isso, um arquivo dentro de `web/src` acharia a
 *    cópia em `web/node_modules` e o aplicativo subiria com dois Reacts, o que
 *    quebra todo hook com "Invalid hook call".
 */
export default defineConfig({
  plugins: [react(), tailwind()],

  resolve: {
    alias: [
      // Os componentes e libs do painel, no mesmo caminho que eles usam entre si.
      // As duas exceções trocam o transporte, não o desenho.
      { find: /^@\/lib\/supabase\/client$/, replacement: aqui("./src/lib/supabase.ts") },
      { find: /^@\/lib\/mqtt$/, replacement: aqui("./src/adaptadores/mqtt-desligado.ts") },
      { find: /^@\//, replacement: aqui("../web/src/") },

      { find: /^next\/link$/, replacement: aqui("./src/adaptadores/next-link.tsx") },
      { find: /^next\/navigation$/, replacement: aqui("./src/adaptadores/next-navigation.tsx") },
      { find: /^next\/dynamic$/, replacement: aqui("./src/adaptadores/next-dynamic.tsx") },
      { find: /^next\/image$/, replacement: aqui("./src/adaptadores/next-image.tsx") },
    ],
    /**
     * Tudo que os arquivos de `web/src` importam pelo nome.
     *
     * Serve a dois propósitos ao mesmo tempo. Evita duas cópias do React, que
     * quebraria todo hook com "Invalid hook call"; e torna esta pasta
     * autossuficiente, porque sem `dedupe` a resolução sobe a partir do arquivo
     * e só encontra os pacotes em `web/node_modules` — que existe na máquina de
     * quem também mexe no painel, e não existe na integração contínua.
     */
    dedupe: [
      "react",
      "react-dom",
      "react-router-dom",
      "three",
      "recharts",
      "lucide-react",
      "@supabase/supabase-js",
    ],
  },

  server: {
    port: 5188,
    strictPort: true,
    // O Vite recusa servir arquivos fora da raiz do projeto por padrão, e
    // metade da interface mora em `../web/src`.
    fs: { allow: [aqui("."), aqui("../web")] },
  },

  // O Tauri serve a pasta pronta a partir de um protocolo próprio, sem host.
  base: "./",

  /**
   * O código do painel lê `process.env` em alguns pontos, o que no Vite não
   * existe em tempo de execução e explodiria com "process is not defined".
   * Fixar em `undefined` também faz o Rollup podar o ramo de MQTT direto.
   */
  define: {
    "process.env.NEXT_PUBLIC_MQTT_URL": "undefined",
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV ?? "production"),
  },

  build: {
    outDir: "dist",
    emptyOutDir: true,
    // Alvos fixos das webviews do Tauri: WebKit no macOS e Linux, Chromium no
    // Windows. Todas entendem ES2022, então não há por que transpilar abaixo.
    target: ["es2022", "safari16"],
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // Three e Recharts só aparecem em duas telas. Separá-los evita que a
        // janela inicial carregue um megabyte que talvez nunca seja usado.
        manualChunks: {
          three: ["three"],
          graficos: ["recharts"],
        },
      },
    },
  },
});
