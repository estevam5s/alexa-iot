/**
 * De onde baixar o aplicativo.
 *
 * Os dados ficam aqui, e não numa consulta à API da Expo, porque isso exigiria
 * guardar um token da conta no servidor só para montar um link. Publicou um
 * build novo? Atualize `ANDROID.build` e `ANDROID.arquivo` e pronto.
 *
 * Para gerar um APK novo:
 *
 *   cd App && npx eas-cli build --platform android --profile preview
 *
 * O link do artefato (.apk) expira em 30 dias; o da página do build não expira.
 * Por isso a página é o link principal e o arquivo direto é o atalho.
 */

export const CONTA_EXPO = "estevam5s";
export const REPOSITORIO = "estevam5s/alexa-iot";

/** Versão do aplicativo de computador, casada com desktop/package.json. */
export const VERSAO_DESKTOP = "1.5.0";
export const PROJETO_EXPO = "controle-iot";

export type Plataforma = {
  id: string;
  nome: string;
  detalhe: string;
  estado: "disponivel" | "em-breve" | "indisponivel";
  versao?: string;
  tamanho?: string;
  link?: string;
  linkSecundario?: { rotulo: string; href: string };
  observacao?: string;
};

/** Página do build na Expo: tem o botão de instalar e o QR code. */
export function paginaDoBuild(id: string) {
  return `https://expo.dev/accounts/${CONTA_EXPO}/projects/${PROJETO_EXPO}/builds/${id}`;
}

export const ANDROID = {
  build: "87d95785-9b20-4078-a1d3-af629693afdc",
  arquivo: "https://expo.dev/artifacts/eas/idslaxayjGcsO4Cx5WY38Jsa230MYpDoL2uNc605zig.apk",
  versao: "1.0.0",
  tamanho: "84 MB",
};

export const PLATAFORMAS: Plataforma[] = [
  {
    id: "android",
    nome: "Android",
    detalhe: "APK para instalar direto, sem passar pela Play Store.",
    estado: "disponivel",
    versao: ANDROID.versao,
    tamanho: ANDROID.tamanho,
    link: paginaDoBuild(ANDROID.build),
    linkSecundario: { rotulo: "Baixar o .apk direto", href: ANDROID.arquivo },
    observacao:
      "O Android vai avisar que o arquivo veio de fora da loja. É esperado em instalação por APK: autorize o navegador a instalar apps e siga.",
  },
  {
    id: "expo-go",
    nome: "Expo Go",
    detalhe: "Para testar no iPhone ou no Android sem instalar nada permanente.",
    estado: "disponivel",
    observacao:
      "Instale o Expo Go da loja, rode npm start dentro de App/ e aponte a câmera para o QR code. É o caminho para iPhone enquanto não há build na App Store.",
    link: "https://expo.dev/go",
  },
  {
    id: "ios",
    nome: "iPhone e iPad",
    detalhe: "Build assinado para TestFlight.",
    estado: "em-breve",
    observacao:
      "Depende de uma conta paga no Apple Developer Program, que custa 99 dólares por ano. Até lá, o caminho para iPhone é o Expo Go.",
  },
  {
    id: "desktop",
    nome: "Windows, Linux e macOS",
    detalhe: "Janela própria, com ícone na bandeja e avisos do sistema.",
    estado: "disponivel",
    versao: VERSAO_DESKTOP,
    tamanho: "3 a 8 MB, ou 78 MB no AppImage",
    link: `https://github.com/${REPOSITORIO}/releases/latest`,
    observacao:
      "Feito com Tauri, então o instalador tem alguns megabytes em vez de centenas: a janela usa a webview que já vem no sistema. Fechar recolhe para a bandeja, e o aplicativo avisa quando um aparelho cai.",
  },
];

/**
 * Um arquivo por sistema.
 *
 * Não existe instalador único: o Tauri linka contra a webview nativa de cada
 * sistema, e nenhuma delas cruza compilação a partir de outra. Os três primeiros
 * saem da CI em runners nativos; o Arch usa PKGBUILD, que é o caminho da
 * distribuição.
 */
export const ARQUIVOS_DESKTOP = [
  {
    sistema: "macOS",
    arquivo: ".dmg",
    nota: "Universal: funciona em Apple Silicon e Intel. Na primeira vez, clique com o botão direito e escolha Abrir.",
  },
  {
    sistema: "Windows",
    arquivo: ".msi ou .exe",
    nota: "O MSI instala para todos os usuários; o .exe do NSIS instala só para você, sem pedir administrador.",
  },
  {
    sistema: "Linux",
    arquivo: ".AppImage, .deb ou .rpm",
    nota: "O AppImage roda sem instalar e por isso pesa 78 MB: ele carrega as bibliotecas junto. O deb e o rpm ficam em 3,6 MB porque usam as do sistema.",
  },
  {
    sistema: "Arch Linux",
    arquivo: "PKGBUILD",
    nota: "Compila da fonte e integra ao pacman, que é o jeito da distribuição. Está em desktop/src-tauri/empacotamento/arch.",
  },
];

/** Passo a passo da instalação do APK, que é onde as pessoas travam. */
export const PASSOS_APK = [
  {
    titulo: "Baixe o arquivo no próprio celular",
    texto:
      "Abra esta página no Android e toque em baixar. Baixar no computador e passar por cabo funciona, mas dá mais trabalho.",
  },
  {
    titulo: "Autorize a instalação",
    texto:
      "Na primeira vez, o Android pergunta se aquele navegador pode instalar aplicativos. Toque em Configurações, ligue a permissão e volte.",
  },
  {
    titulo: "Ignore o aviso do Play Protect",
    texto:
      "Ele avisa que o app não veio da loja e que o desenvolvedor não é conhecido. É o comportamento normal para APK assinado por conta própria. Toque em instalar mesmo assim.",
  },
  {
    titulo: "Entre com o mesmo login do painel",
    texto:
      "A conta é a mesma. Os aparelhos, agendamentos e o histórico aparecem no app sem nenhuma configuração extra.",
  },
];
