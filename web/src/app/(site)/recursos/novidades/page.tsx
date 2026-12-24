import { ContentPage } from '@/components/landing/ContentPage';
import { HISTORICO } from '@/lib/projeto';

/**
 * O que mudou, lido do mesmo lugar que a rota /versao do painel lê.
 *
 * Esta página trazia três entradas inventadas: "Janeiro 2026 — lançamos o
 * suporte nativo a ESP32-S3 com OTA seguro e provisionamento automático via
 * BLE", e mais duas no mesmo tom. Nenhuma aconteceu, e a de janeiro é curiosa
 * porque descreve exatamente o tipo de coisa que o projeto leva a sério: seria
 * a primeira a ser desmentida por quem abrisse o repositório.
 *
 * Agora a lista vem de `lib/projeto`, que é o histórico de verdade. Entrada
 * nova exige versão nova — e versão nova exige que alguém a tenha publicado.
 */

const MES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function porExtenso(iso: string) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return `${dia} de ${MES[mes - 1]} de ${ano}`;
}

export default function Page() {
  return (
    <ContentPage
      content={{
        title: 'Novidades',
        subtitle:
          'O histórico de versões do projeto, lido do mesmo módulo que a rota de versão do painel usa.',
        badge: 'Projeto',
        sections: HISTORICO.map((v) => ({
          heading: `v${v.versao} — ${porExtenso(v.data)}`,
          body: `${v.itens.length} ${v.itens.length === 1 ? 'mudança' : 'mudanças'} nesta versão.`,
          bullets: v.itens,
        })),
      }}
    />
  );
}
