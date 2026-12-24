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
export const VERSAO_DESKTOP = "1.10.0";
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

/**
 * O APK publicado.
 *
 * `versao` é a do BINÁRIO que está no ar, e não a do código: o app já está em
 * 1.8.0 no repositório, e o APK continua sendo o 1.0.0 até sair um build novo.
 * As mudanças de JavaScript chegam nele por EAS Update sem trocar o binário —
 * é por isso que os dois números divergem sem que nada esteja errado.
 */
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
      "O Android vai avisar que o arquivo veio de fora da loja. É esperado em instalação por APK: autorize o navegador a instalar apps e siga. O binário é o 1.0.0; as telas novas chegam nele por atualização automática, sem baixar de novo.",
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

/**
 * Instalar por linha de comando.
 *
 * Cada entrada precisa ser um comando que **roda hoje**, não um que rodaria se
 * alguém publicasse alguma coisa antes. Onde falta publicação — o Homebrew é o
 * caso — o estado diz isso em vez de a página oferecer um comando que devolve
 * "formula not found".
 */
export type Instalacao = {
  id: string;
  nome: string;
  /** Chave de ícone. String, e não componente, porque isto é espelhado no app. */
  icone: string;
  sistemas: string;
  estado: "funciona" | "precisa-publicar";
  descricao: string;
  comandos: string[];
  observacao?: string;
};

export const INSTALACOES: Instalacao[] = [
  {
    id: "git",
    nome: "Git, compilando da fonte",
    icone: "git",
    sistemas: "macOS, Linux, Windows",
    estado: "funciona",
    descricao:
      "Clona o repositório e monta o aplicativo de computador na sua máquina. É o único caminho que não depende de release publicada, e o que dá para auditar linha por linha antes de rodar.",
    comandos: [
      `git clone https://github.com/${REPOSITORIO}.git`,
      "cd alexa-iot/desktop",
      "npm install",
      "npm run tauri build",
    ],
    observacao:
      "Precisa de Node 20+ e da toolchain do Rust (rustup). A primeira compilação leva alguns minutos e o diretório target/ chega a 2 GB — confira o disco antes.",
  },
  {
    id: "wget",
    nome: "wget e curl",
    icone: "wget",
    sistemas: "macOS, Linux",
    estado: "funciona",
    descricao:
      "Baixa o instalador da última release direto do GitHub, sem abrir navegador. Útil em servidor sem interface gráfica ou por SSH.",
    comandos: [
      `# macOS (.dmg)`,
      `curl -fL -o AlexaIoT.dmg \\`,
      `  https://github.com/${REPOSITORIO}/releases/latest/download/AlexaIoT.dmg`,
      ``,
      `# Linux (.AppImage), que roda sem instalar`,
      `wget -O AlexaIoT.AppImage \\`,
      `  https://github.com/${REPOSITORIO}/releases/latest/download/AlexaIoT.AppImage`,
      `chmod +x AlexaIoT.AppImage && ./AlexaIoT.AppImage`,
    ],
    observacao:
      "O repositório é privado, então estes endereços pedem autenticação: use gh release download, ou -H \"Authorization: Bearer $GITHUB_TOKEN\". O nome do arquivo muda com a versão; confira na página de releases.",
  },
  {
    id: "apt-dnf",
    nome: "apt e dnf",
    icone: "apt",
    sistemas: "Debian, Ubuntu, Fedora",
    estado: "funciona",
    descricao:
      "Instala o pacote nativo depois de baixado. Ocupa 3,6 MB em vez dos 78 MB do AppImage, porque usa as bibliotecas do sistema em vez de carregar as suas.",
    comandos: [
      "# Debian e Ubuntu",
      "sudo apt install ./alexaiot_1.5.1_amd64.deb",
      "",
      "# Fedora e derivados",
      "sudo dnf install ./alexaiot-1.5.1-1.x86_64.rpm",
    ],
  },
  {
    id: "powershell",
    nome: "PowerShell",
    icone: "powershell",
    sistemas: "Windows",
    estado: "funciona",
    descricao:
      "Baixa e instala em silêncio, sem clique. É o caminho para colocar o aplicativo em várias máquinas de uma vez.",
    comandos: [
      "$url = 'https://github.com/" + REPOSITORIO + "/releases/latest/download/AlexaIoT_x64_en-US.msi'",
      "Invoke-WebRequest -Uri $url -OutFile AlexaIoT.msi",
      "msiexec /i AlexaIoT.msi /qn",
    ],
    observacao:
      "O /qn instala sem nenhuma janela. Tire para acompanhar o instalador, e rode o PowerShell como administrador se quiser instalar para todos os usuários.",
  },
  {
    id: "cmd",
    nome: "Prompt de comando",
    icone: "cmd",
    sistemas: "Windows 10 e 11",
    estado: "funciona",
    descricao:
      "O mesmo pelo cmd. O curl vem no Windows desde a versão 10, então não precisa instalar nada antes.",
    comandos: [
      "curl -L -o AlexaIoT.msi https://github.com/" +
        REPOSITORIO +
        "/releases/latest/download/AlexaIoT_x64_en-US.msi",
      "msiexec /i AlexaIoT.msi",
    ],
  },
  {
    id: "docker",
    nome: "Docker",
    icone: "docker",
    sistemas: "qualquer um com Docker",
    estado: "funciona",
    descricao:
      "Sobe o painel na sua própria rede, sem depender da Vercel e sem instalar Node. É o caminho para deixar o painel numa Raspberry ou num servidor de casa, ao lado do Home Assistant.",
    comandos: [
      "docker build -t alexaiot-painel -f web/Dockerfile web",
      "docker run --rm -p 3000:3000 --env-file web/.env.local alexaiot-painel",
    ],
    observacao:
      "Isto sobe o painel, não o aplicativo de computador — ele é janela nativa e usa a webview do sistema, que um contêiner não tem. O --env-file é obrigatório: sem as chaves do Supabase o painel abre e não autentica ninguém.",
  },
  {
    id: "homebrew",
    nome: "Homebrew",
    icone: "homebrew",
    sistemas: "macOS",
    estado: "precisa-publicar",
    descricao:
      "Um brew install exige uma fórmula publicada num tap, e este projeto ainda não tem. Enquanto não houver, o comando abaixo devolve 'cask not found' — por isso ele está aqui como o que falta, não como o que fazer.",
    comandos: [
      "# quando o tap existir:",
      `brew tap ${CONTA_EXPO}/alexaiot`,
      "brew install --cask alexaiot",
    ],
    observacao:
      "Publicar um tap é criar um repositório homebrew-alexaiot com um Casks/alexaiot.rb apontando para o .dmg da release e o sha256 dele. Como o repositório do projeto é privado, o cask precisaria de release pública para o brew alcançar o arquivo.",
  },
];

/**
 * Atalhos por ferramenta, para a escolha da plataforma.
 *
 * Aqui cada ferramenta aparece sozinha, mesmo quando duas dividem o mesmo
 * cartão lá embaixo: quem chega procurando "curl" não deveria precisar
 * adivinhar que ele mora dentro de um cartão chamado "wget". O `para` é a
 * âncora do cartão que traz os comandos de verdade.
 */
export type AtalhoInstalacao = {
  rotulo: string;
  icone: string;
  sistemas: string;
  /** Id da entrada de INSTALACOES que explica esta ferramenta. */
  para: string;
};

export const ATALHOS_INSTALACAO: AtalhoInstalacao[] = [
  { rotulo: "Docker", icone: "docker", sistemas: "qualquer sistema", para: "docker" },
  { rotulo: "Git", icone: "git", sistemas: "compila da fonte", para: "git" },
  { rotulo: "wget", icone: "wget", sistemas: "macOS e Linux", para: "wget" },
  { rotulo: "curl", icone: "curl", sistemas: "macOS e Linux", para: "wget" },
  { rotulo: "apt", icone: "apt", sistemas: "Debian e Ubuntu", para: "apt-dnf" },
  { rotulo: "dnf", icone: "dnf", sistemas: "Fedora e RHEL", para: "apt-dnf" },
  { rotulo: "PowerShell", icone: "powershell", sistemas: "Windows", para: "powershell" },
  { rotulo: "Prompt de comando", icone: "cmd", sistemas: "Windows 10 e 11", para: "cmd" },
  { rotulo: "Homebrew", icone: "homebrew", sistemas: "macOS", para: "homebrew" },
];
