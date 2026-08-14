import {
  BookOpen,
  Cable,
  CalendarClock,
  Cpu,
  Download,
  Info,
  LayoutDashboard,
  Mic,
  Package,
  Puzzle,
  ScrollText,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type ItemNav = {
  href: string;
  rotulo: string;
  icone: LucideIcon;
  descricao: string;
};

export type GrupoNav = {
  titulo: string;
  itens: ItemNav[];
};

/**
 * Navegação do painel, agrupada por intenção.
 *
 * Uma lista corrida de nove itens obriga a ler tudo para achar um. Os grupos
 * separam o que é uso do dia a dia do que é montagem e do que é referência.
 */
export const GRUPOS_NAV: GrupoNav[] = [
  {
    titulo: "Controle",
    itens: [
      {
        href: "/painel",
        rotulo: "Painel",
        icone: LayoutDashboard,
        descricao: "Controle ao vivo e telemetria",
      },
      {
        href: "/alexa",
        rotulo: "Alexa",
        icone: Mic,
        descricao: "Comandos de voz e diagnóstico",
      },
      {
        href: "/agenda",
        rotulo: "Agenda",
        icone: CalendarClock,
        descricao: "Horários e cenas salvas",
      },
      {
        href: "/historico",
        rotulo: "Histórico",
        icone: ScrollText,
        descricao: "Comandos e eventos",
      },
    ],
  },
  {
    titulo: "Hardware",
    itens: [
      {
        href: "/dispositivos",
        rotulo: "Dispositivos",
        icone: Cpu,
        descricao: "Cadastro e credenciais",
      },
      {
        href: "/hardware",
        rotulo: "Ligação",
        icone: Cable,
        descricao: "Pinagem e montagem",
      },
      {
        href: "/projeto-final",
        rotulo: "Projeto final",
        icone: Package,
        descricao: "Caixa impressa e placa soldada",
      },
      {
        href: "/integracoes",
        rotulo: "Integrações",
        icone: Puzzle,
        descricao: "O que dá para conectar",
      },
    ],
  },
  {
    titulo: "Projeto",
    itens: [
      {
        href: "/documentacao",
        rotulo: "Documentação",
        icone: BookOpen,
        descricao: "Como tudo funciona",
      },
      {
        href: "/baixar",
        rotulo: "Baixar o app",
        icone: Download,
        descricao: "APK do Android e desktop",
      },
      {
        href: "/versao",
        rotulo: "Versão",
        icone: Info,
        descricao: "O que mudou e o que roda",
      },
      {
        href: "/configuracoes",
        rotulo: "Ajustes",
        icone: Settings,
        descricao: "Conta, Sinric e broker",
      },
    ],
  },
];

/** Lista plana, para quem precisa de todos os itens sem os grupos. */
export const ITENS_NAV: ItemNav[] = GRUPOS_NAV.flatMap((g) => g.itens);

/** Os cinco mais usados, para a barra inferior do celular. */
export const NAV_PRINCIPAL = ["/painel", "/alexa", "/agenda", "/historico", "/configuracoes"];

export function estaAtivo(caminho: string, href: string) {
  return caminho === href || caminho.startsWith(`${href}/`);
}
