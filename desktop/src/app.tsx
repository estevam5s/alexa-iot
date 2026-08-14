import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ProvedorDeSessao, useSessao } from "./lib/sessao";
import { ProvedorDeDados } from "./lib/dados";
import Casca from "./componentes/casca";
import { Carregando } from "./componentes/base";
import Entrar from "./telas/entrar";

/**
 * As onze rotas do painel, na mesma ordem e nos mesmos caminhos.
 *
 * Três telas são o arquivo do painel importado direto: elas não buscam dados,
 * então funcionam iguais aqui e no navegador. As outras oito têm versão de
 * janela porque no painel elas rodam no servidor, e aqui quem busca é a própria
 * tela.
 *
 * O que pesa entra por carregamento tardio: a ligação arrasta Three.js e o
 * painel arrasta Recharts. Numa janela isso é ainda mais visível que na web,
 * porque o usuário espera o aplicativo abrir instantaneamente.
 */

const Painel = lazy(() => import("./telas/painel"));
const Alexa = lazy(() => import("./telas/alexa"));
const Agenda = lazy(() => import("./telas/agenda"));
const Historico = lazy(() => import("./telas/historico"));
const Dispositivos = lazy(() => import("./telas/dispositivos"));
const Ligacao = lazy(() => import("./telas/ligacao"));
const ProjetoFinal = lazy(() => import("./telas/projeto-final"));
const Ajustes = lazy(() => import("./telas/ajustes"));
const Versao = lazy(() => import("./telas/versao"));

// Idênticas às do painel, sem uma linha a mais: são páginas de conteúdo puro.
const Integracoes = lazy(() => import("@/app/(painel)/integracoes/page"));
const Documentacao = lazy(() => import("@/app/(painel)/documentacao/page"));
const Baixar = lazy(() => import("./telas/baixar"));

function Autenticado() {
  const { sessao, carregando } = useSessao();

  if (carregando) return <Carregando texto="abrindo" />;
  if (!sessao) return <Entrar />;

  return (
    <ProvedorDeDados>
      <Suspense fallback={<Carregando />}>
        <Routes>
          <Route element={<Casca />}>
            <Route path="/painel" element={<Painel />} />
            <Route path="/alexa" element={<Alexa />} />
            <Route path="/agenda" element={<Agenda />} />
            <Route path="/historico" element={<Historico />} />
            <Route path="/dispositivos" element={<Dispositivos />} />
            <Route path="/hardware" element={<Ligacao />} />
            <Route path="/projeto-final" element={<ProjetoFinal />} />
            <Route path="/integracoes" element={<Integracoes />} />
            <Route path="/documentacao" element={<Documentacao />} />
            <Route path="/baixar" element={<Baixar />} />
            <Route path="/versao" element={<Versao />} />
            <Route path="/configuracoes" element={<Ajustes />} />
            <Route path="*" element={<Navigate to="/painel" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </ProvedorDeDados>
  );
}

export default function App() {
  return (
    <ProvedorDeSessao>
      <Autenticado />
    </ProvedorDeSessao>
  );
}
