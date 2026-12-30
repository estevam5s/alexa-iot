import {
  AirVent,
  BarChart3,
  Blinds,
  BookOpen,
  Box,
  Cable,
  CalendarClock,
  CircuitBoard,
  Coffee,
  Cpu,
  Download,
  Info,
  Keyboard,
  LayoutDashboard,
  Mic,
  Package,
  Palette,
  Puzzle,
  Radio,
  ScrollText,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export type ItemNav = {
  href: string;
  rotulo: string;
  icone: LucideIcon;
  descricao: string;
  /** Só aparece para quem administra. A lateral filtra; quem protege o dado é
   *  a RLS do banco — esconder o item não é segurança, é não oferecer o que a
   *  pessoa não pode usar. */
  soAdmin?: boolean;
  /**
   * Itens aninhados, desenhados recuados sob o pai. Só os produtos usam: são
   * três projetos irmãos, e a lateral precisa mostrar de qual se está falando
   * sem obrigar a abrir a página de índice antes.
   */
  filhos?: ItemNav[];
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
      {
        href: "/analise",
        rotulo: "Análise",
        icone: BarChart3,
        descricao: "Exportar dados e ler com IA",
      },
      {
        // Só admin: o aparelho é um só e as credenciais dele são do servidor.
        // Ver `api/infravermelho/route.ts`.
        href: "/infravermelho",
        rotulo: "Infravermelho",
        icone: Radio,
        descricao: "Controle universal da Tuya",
        soAdmin: true,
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
        href: "/placas",
        rotulo: "Placas",
        icone: CircuitBoard,
        descricao: "O que roda em qual, e o que não roda",
      },
      {
        href: "/projeto-final",
        rotulo: "Projeto final",
        icone: Box,
        descricao: "Caixa impressa e placa soldada",
      },
      {
        href: "/integracoes",
        rotulo: "Integrações",
        icone: Puzzle,
        descricao: "O que dá para conectar",
      },
      {
        href: "/automacoes",
        rotulo: "Automações",
        icone: Keyboard,
        descricao: "Scripts para o Digispark",
      },
    ],
  },
  {
    titulo: "Produtos",
    itens: [
      {
        href: "/produtos",
        rotulo: "Os quatro projetos",
        icone: Package,
        descricao: "Montagem, voz e firmware de cada um",
        filhos: [
          {
            href: "/produtos/fita-led",
            rotulo: "Fita de LED",
            icone: Palette,
            descricao: "Cor, brilho e seis efeitos",
          },
          {
            href: "/produtos/cafeteira",
            rotulo: "Cafeteira",
            icone: Coffee,
            descricao: "Relé na rede elétrica",
          },
          {
            href: "/produtos/ar-condicionado",
            rotulo: "Ar-condicionado",
            icone: AirVent,
            descricao: "Infravermelho e Alexa",
          },
          {
            href: "/produtos/cortina",
            rotulo: "Cortina motorizada",
            icone: Blinds,
            descricao: "Relé no motor, no Arduino UNO R4",
          },
        ],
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
      {
        href: "/contas",
        rotulo: "Contas",
        icone: Users,
        descricao: "Criar contas e enviar projetos",
        soAdmin: true,
      },
    ],
  },
];

/** Lista plana, para quem precisa de todos os itens sem os grupos. */
export const ITENS_NAV: ItemNav[] = GRUPOS_NAV.flatMap((g) =>
  g.itens.flatMap((i) => [i, ...(i.filhos ?? [])]),
);

/** Os cinco mais usados, para a barra inferior do celular. */
export const NAV_PRINCIPAL = ["/painel", "/alexa", "/agenda", "/historico", "/configuracoes"];

export function estaAtivo(caminho: string, href: string) {
  return caminho === href || caminho.startsWith(`${href}/`);
}
