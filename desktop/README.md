<div align="center">

<img src="../docs/img/logo.png" alt="AlexaIoT" width="360">

# AlexaIoT para computador

Janela própria para controlar a fita de LED e a cafeteira, com bandeja do
sistema, avisos de queda e a mesma interface do painel.

![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-1.77+-000000?logo=rust&logoColor=white)

</div>

---

## A ideia

O aplicativo **não reescreve o painel**. Ele importa os componentes de
`web/src` e monta as telas em volta deles.

Duplicar a interface criaria duas verdades sobre como um cartão é desenhado, e
elas divergiriam na primeira correção feita só de um lado. O que muda entre
painel e computador é o **transporte** — servidor contra Supabase direto —, não
o desenho.

```
desktop/src/telas/painel.tsx        busca os dados e compõe
        ↓ importa
web/src/components/controle.tsx     o mesmo componente do painel
web/src/components/graficos.tsx
web/src/components/cena-3d.tsx
web/src/lib/navegacao.ts            as rotas, os rótulos e os ícones
```

Três telas são literalmente o arquivo do painel: **Integrações**,
**Documentação** e a base de **Baixar**. Elas não buscam dados, então funcionam
iguais nos dois lugares sem uma linha a mais.

### Como isso é possível

Os componentes do painel importam quatro módulos do Next. Cada um vira um
adaptador local, em `src/adaptadores/`:

| Módulo do Next | Vira | Tamanho |
|---|---|---|
| `next/link` | `<Link>` do React Router, com `href` → `to` | 40 linhas |
| `next/navigation` | `usePathname`, `useRouter`, `useSearchParams` | 55 linhas |
| `next/dynamic` | `React.lazy` com `Suspense` | 30 linhas |
| `next/image` | `<img>` | 60 linhas |

E dois módulos trocam de implementação, porque o transporte é outro:

| Módulo | Vira | Por quê |
|---|---|---|
| `@/lib/supabase/client` | `src/lib/supabase.ts` | O painel usa cookie e `@supabase/ssr`; aqui a sessão fica no armazenamento local da webview |
| `@/lib/mqtt` | `src/adaptadores/mqtt-desligado.ts` | O aplicativo instalado nunca publica direto no broker, e sem o desvio o pacote `mqtt` inteiro entraria no executável |

> **O cuidado que faz tudo funcionar:** `resolve.dedupe` no `vite.config.ts`.
> Sem ele, um arquivo dentro de `web/src` acharia o React de `web/node_modules`
> e o aplicativo subiria com dois Reacts, quebrando todo hook com
> *Invalid hook call*. O mesmo vale no TypeScript, pelo `paths` do
> `tsconfig.json`: duas cópias de `@types/react` fazem um `<div>` do painel
> deixar de ser aceitável aqui.

---

## O que ele faz além do painel

| | |
|---|---|
| **Bandeja do sistema** | Clique no ícone mostra e esconde a janela. O menu tem abrir, ir para o painel e sair. |
| **Avisos** | Notificação do sistema quando um aparelho cai ou volta. É o que faz valer a janela em vez da aba: você fica sabendo sem estar olhando. |
| **Fechar recolhe** | Fechar manda para a bandeja em vez de encerrar, para os avisos continuarem chegando. Sair de verdade é pelo menu da bandeja. |
| **Abrir com o sistema** | Opcional, em Ajustes. Inicia recolhido. |
| **Instância única** | Abrir de novo traz a janela existente para a frente, em vez de criar uma segunda conexão de tempo real. |
| **Posição lembrada** | A janela reabre onde estava, do tamanho que estava. |
| **Histórico ao vivo** | A lista cresce sozinha: um comando dado por voz aparece na tela no instante em que a Alexa o executa. |

No macOS o semáforo fica sobre o conteúdo e a barra lateral encosta no topo,
como nos aplicativos nativos. O respiro é uma variável de CSS preenchida em
tempo de execução, e não um valor fixo que atrapalharia Windows e Linux.

---

## Rodar

```bash
cd desktop
npm install
cp .env.example .env      # e preencha
npm run app               # abre a janela, com recarga automática
```

Sem Rust instalado, dá para trabalhar só na interface:

```bash
npm run dev               # abre no navegador, em localhost:5188
```

Nesse modo as funções de janela ficam desligadas em vez de quebrar — bandeja,
avisos e autostart devolvem silêncio quando não há Tauri por baixo.

### O que precisa estar instalado

| | |
|---|---|
| Node 20 ou mais novo | interface |
| Rust 1.77 ou mais novo | camada nativa |
| macOS | Xcode Command Line Tools |
| Windows | Build Tools do Visual Studio com C++, e o WebView2 (já vem no Windows 11) |
| Linux | `libwebkit2gtk-4.1-dev`, `libappindicator3-dev`, `librsvg2-dev`, `patchelf` |

---

## Empacotar

```bash
npm run empacotar            # o que fizer sentido no sistema atual
npm run empacotar:mac        # .app e .dmg
npm run empacotar:windows    # .msi e instalador NSIS
npm run empacotar:linux      # .AppImage, .deb e .rpm
```

Os arquivos saem em `src-tauri/target/release/bundle/`.

**Não existe compilação cruzada.** O Tauri linka contra a webview nativa de cada
sistema — WebKit no macOS, WebView2 no Windows, WebKitGTK no Linux — e nenhuma
delas cruza a partir de outra. Gerar os quatro pacotes exige as quatro
máquinas, ou a CI: `.github/workflows/desktop.yml` roda os três primeiros em
runners nativos e confere o PKGBUILD num contêiner do Arch.

Publicar uma versão:

```bash
git tag desktop-v1.5.0
git push origin desktop-v1.5.0
```

O workflow compila nos três sistemas e cria um rascunho de release com os
instaladores.

### Arch Linux

Arch não usa pacote pronto de terceiro; o caminho da distribuição é o PKGBUILD:

```bash
cd desktop/src-tauri/empacotamento/arch
makepkg -si
```

Ele compila da fonte com as dependências certas e integra ao pacman como
qualquer outro programa, o que o AppImage não faz.

---

## Assinatura

Os instaladores **não são assinados**, e isso aparece para quem instala:

- **macOS** avisa que o desenvolvedor não pôde ser verificado. Clique com o
  botão direito no aplicativo e escolha Abrir; a partir daí ele abre normal.
  Resolver de verdade custa 99 dólares por ano no Apple Developer Program.
- **Windows** mostra o SmartScreen. Em "Mais informações" aparece
  "Executar assim mesmo". Um certificado de assinatura de código custa algumas
  centenas de dólares por ano.
- **Linux** não reclama.

Se um dia houver certificado, ele entra como segredo do repositório e o
`tauri-action` assina sozinho — nenhuma mudança de código é necessária.

---

## Segurança

O mesmo modelo do painel e do aplicativo de celular:

- **Nenhuma credencial do broker no executável.** Quem publica no MQTT é o
  servidor. Um executável é tão inspecionável quanto o bundle de uma página, e a
  senha do broker daria a qualquer pessoa o controle dos aparelhos.
- **A chave anon não abre nada sozinha.** Toda tabela tem RLS, e as policies
  filtram por dono. Sem usuário autenticado, as consultas voltam vazias.
- **A política de conteúdo é fechada.** `default-src 'self'`, e `connect-src`
  lista exatamente o Supabase e a API do painel. A Inter vem empacotada junto
  justamente porque buscar fonte na rede seria bloqueado — e uma janela não
  deveria depender de rede para desenhar texto.
- **As permissões nativas são o mínimo.** Sem sistema de arquivos, sem shell,
  sem rede arbitrária. A lista está em `src-tauri/capabilities/default.json`.
- **O `.env` não vai para o repositório.** Na CI ele é montado a partir dos
  segredos `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_API_URL`.

---

## Estrutura

```
desktop/
  src/
    adaptadores/       os quatro módulos do Next e o MQTT desligado
    lib/               Supabase, ponte da API, sessão, dados, área de trabalho
    componentes/       casca da janela, lateral e peças de apoio
    telas/             as onze rotas
    estilo.css         importa o globals.css do painel e acrescenta o que é de janela
  public/              ícone e as fotos de montagem
  src-tauri/
    src/lib.rs         bandeja, fechar para a bandeja, instância única
    tauri.conf.json    janela, política de conteúdo e alvos de empacotamento
    capabilities/      permissões nativas
    empacotamento/arch/  PKGBUILD e o arquivo .desktop
    icons/             gerados de docs/img/logo.png
```

---

## As onze rotas

As mesmas do painel, na mesma ordem, vindas de `web/src/lib/navegacao.ts`.
Acrescentar uma rota lá faz ela aparecer aqui sem tocar em nada.

| Grupo | Rotas |
|---|---|
| Controle | Painel · Alexa · Agenda · Histórico |
| Hardware | Dispositivos · Ligação · Integrações |
| Projeto | Documentação · Baixar o app · Versão · Ajustes |

A tela de **Ligação** traz o guia inteiro, incluindo a maquete 3D em Three.js,
que entra por carregamento tardio para a janela abrir rápido.
