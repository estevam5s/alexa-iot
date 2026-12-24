import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import "./estilo.css";
import App from "./app";
import { instalarPonteApi } from "./lib/ponte-api";
import { prepararJanela } from "./lib/area-de-trabalho";

// Antes de qualquer componente montar: os componentes vindos do painel chamam
// `fetch("/api/...")` já no primeiro clique.
instalarPonteApi();
void prepararJanela();

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    {/* Rota por hash: o aplicativo é servido de um protocolo interno, sem
        servidor que saiba responder a um caminho recarregado. */}
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
