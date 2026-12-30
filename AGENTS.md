# AlexaIoT — instruções para quem chega agora

Projeto de estágio: fita de LED endereçável e cafeteira controladas por voz
(Alexa), painel web, aplicativo de celular e aplicativo de computador.

Este arquivo é o que você lê antes de mexer em qualquer coisa. Ele não repete o
`README.md` — o README explica o projeto para uma pessoa, este explica as
armadilhas para quem vai editar. **Quase todo item aqui custou horas para ser
descoberto.** Se você contrariar um deles sem motivo novo, vai redescobrir a
mesma dor.

> **Comece rodando isto.** Vinte segundos, e responde o que o código não sabe:
>
> ```bash
> ./scripts/estado.sh            # placa, aparelhos, contas, git, produção, disco
> ./scripts/conferir.sh          # tipos, espelho, segredos, travas, build
> ./scripts/sessao-de-teste.sh   # abre as 20 rotas do painel como o dono
> ```
>
> **Chegando agora?** Comece pela **§11**: ela diz o que está aberto, o que já
> foi descartado e o que o usuário pediu e ainda não existe. Depois volte para
> a §2 (firmware) ou a §6 (como provar que terminou), conforme a tarefa.
>
> **Há um problema aberto agora:** a fita não acende e a placa obedece. O lado
> do software já foi verificado em produção com hardware — §11 tem os logs e a
> lista do que **não** refazer.

---

## 1. Os quatro lados, e o que é compartilhado

| Pasta | O que é | Roda em |
|---|---|---|
| `web/` | painel Next.js 16 (App Router, Tailwind 4) | Vercel |
| `App/` | aplicativo de celular, Expo SDK 54 | Expo Go / EAS |
| `desktop/` | aplicativo de computador, Tauri 2 | mac, Windows, Linux |
| `firmware/` | sketches Arduino para ESP32 | as placas |
| `supabase/` | migrações SQL numeradas | Postgres na nuvem |
| `scripts/` | compilar, gravar, monitorar, gerar | seu terminal |
| `docs/`, `hardware/` | diagramas, fotos, caixa 3D | — |

**O desktop não tem interface própria.** Ele importa as páginas reais do painel
por alias `@/` apontando para `web/src`, e só substitui a casca (rotas por
`react-router-dom` em vez do App Router). Mexeu numa página do painel, mexeu no
desktop junto. Confira sempre com `cd desktop && npm run tipos`.

**O App tem código próprio**, porque React Native não compartilha componente com
web. O que é compartilhado ali é *dado*: sete módulos de `web/src/lib/` são
espelhados em `App/lib/`. Não copie à mão:

```bash
node scripts/espelhar-libs.mjs             # copia (e troca @/lib/ por ./)
node scripts/espelhar-libs.mjs --conferir  # falha se algum divergiu
```

O aviso "espelhe na mesma tarefa" ficou anos aqui e mesmo assim
`projeto-final.ts` e `digispark.ts` divergiram sem ninguém notar. O `--conferir`
é o que a CI deve rodar.

`readme.ts` e `codigos-firmware.ts` ficam de fora: são gerados, não espelhados.

**Rotas do painel** (todas exigem sessão): `/painel`, `/alexa`, `/agenda`,
`/historico`, `/analise`, `/dispositivos`, `/hardware`, `/placas`, `/projeto-final`,
`/produtos` + as três subrotas, `/integracoes`, `/automacoes`, `/documentacao`,
`/baixar`, `/versao`, `/configuracoes`, e duas só de admin: `/contas` e
`/infravermelho`. `/ar-condicionado` virou redirect para
`/produtos/ar-condicionado` — o endereço antigo já tinha sido publicado.

### Idioma e estilo

Tudo em **pt-BR**: nomes de variável, função, arquivo, comentário, commit e
texto de interface. `dispositivo`, não `device`. `renderizar`, não `render`.
Comentário explica **por que**, nunca o que a linha faz. Se um comentário puder
ser deduzido lendo o código, apague.

---

## 2. Firmware — leia isto inteiro antes de tocar

### As versões são presas de propósito

| O quê | Versão | Por quê |
|---|---|---|
| core `esp32:esp32` | **2.0.17** | o 3.x ocupa ~2 GB a mais e o disco desta máquina vive cheio |
| **FastLED** | **3.7.8** | ver abaixo, é o item mais caro deste arquivo |
| SinricPro | 4.x | usa `std::variant`, exige `-std=gnu++17` |
| partição | `min_spiffs` | FastLED + SinricPro + TLS passam de 1,3 MB |

`scripts/setup.sh` instala tudo já preso. Não "atualize as bibliotecas" por
higiene.

### Este projeto não é mais só de ESP32

Desde 23/08/2026 o mesmo aparelho compila para duas arquiteturas. O que mudou
não foi o projeto: painel, aplicativo, broker e banco nunca souberam qual placa
está do outro lado. Quem sabia era a `AlexaIotBase`, que chamava
`ESP.restart()`, `ESP.getFreeHeap()`, `HTTPClient` e `Serial.printf` no meio da
lógica de MQTT.

Isso mora agora em **`firmware/integracoes/biblioteca/AlexaIotBase/src/placas.h`**,
e o teste de que a separação está certa é este: **se você precisar abrir a
`AlexaIotBase.h` para acrescentar uma placa, a separação está errada.**

| Placa | Estado | FQBN |
|---|---|---|
| ESP32 WROOM | em produção | `esp32:esp32:esp32` |
| ESP32-CAM | compila | `esp32:esp32:esp32cam` |
| Arduino UNO R4 WiFi | compila | `arduino:renesas_uno:unor4wifi` |
| ESP8266 | prevista, core não instalado | `esp8266:esp8266:nodemcuv2` |

Três macros dizem ao sketch o que a placa **não** faz, em tempo de compilação:
`PLACA_TEM_OTA`, `PLACA_TEM_SINRIC` e `PLACA_TEM_HTTPCLIENT`. Elas não são
opinião — são o que a biblioteca de terceiros declara. A SinricPro traz
`architectures=esp8266,esp32,rp2040` no `library.properties` dela, e o
`ArduinoOTA` vem no core do ESP. **Num UNO R4 não existe voz direta nem gravação
pela rede, e nenhuma quantidade de código neste repositório resolve isso.** O
comando pelo painel continua igual: esse caminho é MQTT.

O UNO R4 WiFi é dois chips — o sketch roda num Renesas RA4M1 (Cortex-M0+, 32 KB
de RAM) e o rádio é um ESP32-S3 ao lado, com firmware fechado da Arduino. As
consequências que mordem:

- **`Serial.printf` não existe.** O `Print` do ArduinoCore-API não tem printf, e
  em 32 KB de RAM isso é decisão, não esquecimento. Use `placaLog`.
- **Não há `ESP.getFreeHeap()`.** O `placaMemoriaLivre()` do R4 mede a folga
  entre o topo do heap e a pilha, que é o número que interessa.
- **O TLS é do ESP32-S3.** Não há `setInsecure()` nem cadeia para carregar.
- **Os pinos são de Arduino.** `GPIO26` não existe; um sketch com pinagem fixa
  precisa de um `#if defined(ARDUINO_UNOWIFIR4)`, como o da cortina tem.

Para compilar qualquer integração para outra placa, sem alvo duplicado:

```bash
PLACA=r4 ./scripts/gravar.sh cortina    # e ./scripts/compilar.sh igual
```

Ele troca o FQBN, joga fora as flags que só o core do ESP entende
(`-std=gnu++17` era pela SinricPro, `PartitionScheme` é do Espressif), usa uma
pasta de build separada por arquitetura e procura um `secrets-r4.h` ao lado do
`secrets.h`. **O secrets é por placa quando a placa muda**: o `DEVICE_TOKEN` e o
`MQTT_BASE` são de UM dispositivo, e a mesma cortina em duas placas são dois
aparelhos no painel.

### A armadilha da FastLED (custou a fita inteira não funcionar)

Da 3.9 em diante, a FastLED decide se pode usar a RMT do ESP32 assim:

```c
#define FASTLED_ESP32_HAS_RMT SOC_RMT_SUPPORTED
```

`SOC_RMT_SUPPORTED` **nasceu no ESP-IDF 5**. No core 2.0.17 o `soc_caps.h` tem
`SOC_RMT_GROUPS`, `SOC_RMT_CHANNELS_PER_GROUP` e mais uma dúzia de irmãos, mas
não esse. Num `#if`, macro que não existe vale zero: a FastLED conclui que a
placa não tem RMT e cai num controlador que gera os pulsos batendo o pino em
software.

WS2811 e WS2812 leem cada bit pelo tempo que a linha fica alta, em centenas de
nanossegundos, e um laço em C interrompido pelo Wi-Fi não segura isso. **A fita
fica apagada e o firmware acha que escreveu.** Escreveu mesmo; ninguém do outro
lado entendeu. O único sinal é uma linha no boot:

```
WARN: Using GENERIC fallback clockless controller - platform-specific driver not available!
```

Definir a macro na mão destrava a detecção e revela por que ela estava quebrada:
o driver RMT4 da 3.10 **não compila** (`undefined reference to
fl::ChannelEngineRMT4::create()`). Esse caminho apodreceu porque o IDF 4 saiu de
suporte. Por isso a 3.7.8, anterior à refatoração.

**Se um dia subir para o core 3.x**, a FastLED nova passa a valer (RMT5) e essa
trava sai. As duas coisas andam juntas; não mexa numa só.

### Sketches

| Pasta | O que faz | Alvo do gravar.sh |
|---|---|---|
| `luz-rgb/` | fita endereçável: cor, brilho, 6 efeitos | `rgb` |
| `luz-completo/` | relé com Alexa + MQTT + telemetria | `completo` |
| `cafeteira/` | mesmo desenho, segunda placa | `cafeteira` |
| `luz-sinric/`, `luz-alexa/` | versões antigas, mantidas por histórico | `sinric`, `alexa` |
| `diagnostico-rele/` | varre GPIOs procurando o relé pelo clique | `diagnostico` |
| `diagnostico-fita/` | varre 17 GPIOs procurando a fita pela luz | `diagnostico-fita` |
| `integracoes/*` | quinze aparelhos, todos com firmware que compila | ver §3 |

**Os dois diagnósticos não têm Wi-Fi.** Gravar um deles derruba o aparelho do
painel, que passa a mostrar "offline" — correto, e já assustou o usuário uma
vez. Avise ao gravar, e volte com `./scripts/gravar.sh rgb` ao terminar.

### Várias placas no cabo, e qual é qual

A placa da cafeteira também é a do ar-condicionado; e desde 23/08/2026 há uma
segunda arquitetura na bancada — o UNO R4 WiFi da cortina. Sem argumento, o
script lista **todas** as placas ligadas, com a arquitetura e o projeto de cada
uma:

```bash
./scripts/projeto-da-placa.sh              # o que há em CADA placa ligada
./scripts/projeto-da-placa.sh ar           # converte para ar-condicionado
./scripts/projeto-da-placa.sh cafeteira    # converte de volta
./scripts/projeto-da-placa.sh cortina      # a cortina, no R4
```

Ele identifica pelo **banner do boot**, nunca pelo número da porta — a porta
renumera entre execuções, e nesta bancada a da fita já apareceu como `-110` e
como `-10` no mesmo dia.

**A arquitetura sai da porta, não de um palpite.** O `arduino-cli` reconhece
pelo VID as placas cujo fabricante fez o chip USB (as da Arduino sempre); num
ESP32 de kit o que o sistema enxerga é um CH340, que também é de mouse e de
balança — então "não reconheci" e "é um ESP32" são a mesma resposta aqui. É o
que `arquitetura_da_porta` faz em `comum.sh`, e é o que impede o script de
compilar Xtensa para gravar num ARM: **isso não dá erro de compilação, dá uma
placa muda.**

Com um ESP32 e o R4 ligados ao mesmo tempo, `gravar.sh` acerta sozinho:

```bash
./scripts/gravar.sh rgb              # acha o ESP32 — o R4 é descartado por arquitetura
PLACA=r4 ./scripts/gravar.sh cortina # acha o R4 pelo VID
PLACA=r4 ./scripts/monitor.sh        # o monitor também precisa saber qual
```

⚠️ **O reset por DTR/RTS é do ESP32**, onde essas linhas passam por transistores
no CH340 e chegam no EN e no IO0. Numa placa de USB nativo não há esse caminho:
o `boot.py` e o `projeto-da-placa.sh` avisam e pedem o botão RESET.

O que torna a troca segura é o `cfgGarantirDono`: cada sketch carimba o nome
dele na NVS, e quem encontra carimbo de outro apaga tudo e recomeça do
`secrets.h`. Sem isso o ar subiria com a base MQTT e o device do Sinric da
cafeteira, conectando e parecendo saudável enquanto responde pelo aparelho
errado.

⚠️ Regravar **não desliga relé**: durante a gravação a placa fica sem firmware e
o relé permanece como estava. Confira o que está plugado antes.

### Trocar rede Wi-Fi ou conta do Sinric

```bash
./scripts/trocar-rede-e-conta.sh   # pergunta, grava e espera a placa confirmar
```

Não precisa de cabo: a placa consulta a configuração a cada minuto e reinicia
sozinha. **Cadastre a rede nova enquanto a placa ainda está na antiga** — ela só
descobre a rede nova falando com o banco. Se você trocar o roteador antes, ela
abre um Wi-Fi próprio (`luz-esp32-XXXX`, senha do `SENHA_PORTAL`) e você
configura pelo celular. Detalhes e o que fazer quando dá errado:
`docs/trocar-conta-sinric.md`.

A conta da Amazon **não** precisa ser a mesma do Sinric Pro: o que liga as duas
é a skill do Sinric vinculada dentro da Alexa.

### Gravar

```bash
./scripts/gravar.sh rgb                      # por cabo
./scripts/gravar.sh rgb ota 192.168.1.112    # pela rede, sem cabo
PORTA=/dev/cu.usbserial-110 ./scripts/gravar.sh rgb   # com duas placas ligadas
python3 scripts/boot.py                      # reseta e mostra o boot com tempos
```

Com duas placas ligadas o script se recusa a adivinhar qual é. As portas
conhecidas: `/dev/cu.usbserial-110` (fita), `/dev/cu.usbserial-10` (cafeteira) —
mas confirme, o sistema renumera.

**Confira o banner do boot antes de qualquer diagnóstico**, porque a placa já
esteve com o firmware errado gravado e nenhuma fiação do mundo funcionaria:

```
=== Fita endereçável: cor, brilho e efeitos ===        -> luz-rgb
=== Fita de LED: Alexa + MQTT + Supabase ===           -> luz-completo (relé!)
```

### Testar sem painel

```bash
node scripts/testar-fita.mjs    # vermelho, verde, azul, arco-íris, branco
node scripts/testar-rele.mjs    # alterna o relé para ouvir o clique
```

O branco no fim do teste da fita é proposital: é o estado que mais puxa
corrente, onde fonte fraca se denuncia. E as cores puras revelam `ORDEM_CORES`
trocada — se o painel manda vermelho e sai azul, é BRG contra RGB.

---

## 3. As integrações (`firmware/integracoes/`)

Quinze sketches para aparelhos cujas placas **ainda não foram compradas**:
ar-condicionado por IR, fechadura, sensor de temperatura, tomada com medição,
sensor de presença, câmera ESP32-CAM, um `ar-descobrir` de bancada, e mais oito
que saíram de "precisa de estudo" em 21/08/2026 — régua de quatro canais,
aquecedor com termostato, watchdog de roteador, controle universal de IR,
sensor de porta, sensor de vazamento, cortina e medidor da casa.

Compartilham `biblioteca/AlexaIotBase`, header-only de propósito — assim ela
enxerga o `secrets.h` do sketch, que é o arquivo que não vai para o repositório.
Cada sketch implementa duas funções: `aoReceberComando` e `camposDeTelemetria`.

**Estado honesto, e mantenha assim:** compilam para `esp32:esp32:esp32`. A
`cortina` compila também para `arduino:renesas_uno:unor4wifi` — foi a primeira a
passar pela camada de placas, e o que ela precisou (pinos por `#if`, SinricPro
guardada, `placaLog` no lugar do `printf`) é o molde para portar as outras.
Nenhuma foi compilada para ESP8266 (o core não está instalado). O do
ar-condicionado é o único que já rodou em placa — sem o LED infravermelho, então
ele conecta e reporta, mas ainda não comandou aparelho nenhum. Os outros catorze
nunca foram testados em hardware. O painel diz "código pronto", não "funcionando" — a
distinção existe porque código que compila não é código testado no fio. Não
promova nenhum para "pronta" sem alguém ter ligado.

---

## 4. Banco (Supabase)

Migrações numeradas em `supabase/`, aplicadas em ordem. Postgres 17, RLS em
todas as tabelas, Realtime em quatro delas, `pg_cron` para os agendamentos.

### A armadilha da sobrecarga de função

`08-corrige-sobrecarga.sql` existe porque uma migração criou uma segunda versão
de `buscar_config` com assinatura diferente. O Postgres aceitou as duas, o
PostgREST não soube qual chamar, e **a telemetria parou sem erro visível**.

Ao editar uma função existente:

- **Preserve a assinatura exata**, incluindo os `default`.
- **Preserve as mensagens de erro** (`raise exception 'token invalido'`) — o
  firmware e o painel comparam texto.
- **Preserve as chaves do JSON devolvido** (`mudou`, etc.).
- Use `create or replace`, nunca `create` com parâmetros novos.

Foi por pouco que `16-catalogo-fitas.sql` não repetiu isso.

### A armadilha da telemetria das integrações

`registrar_telemetria` foi escrita para a fita: os parâmetros dela são cor,
brilho e efeito. Todo sketch de `firmware/integracoes/` implementa
`camposDeTelemetria()` e manda o que mede — e o PostgREST resolve função pelo
conjunto **exato** de nomes. Um parâmetro a mais e ele devolve 404 sem
explicar.

Resultado: os catorze sketches de integração compilavam, conectavam e tinham a
telemetria recusada em silêncio. Só apareceu quando o ar-condicionado virou o
primeiro deles a rodar em placa (21/08/2026).

`20-telemetria-extra.sql` criou `registrar_telemetria_extra`, de assinatura
**fixa**, com o que varia num `jsonb` (`telemetry.extras`). A `AlexaIotBase`
chama essa; a fita e a cafeteira continuam na função antiga, intacta.

**Aparelho novo não muda assinatura nenhuma** — é o ponto. Se você sentir
vontade de acrescentar um parâmetro a qualquer uma das duas, releia a seção
acima.

### Varredura de Wi-Fi (migração 21)

`wifi_redes` guarda o que a placa enxergou na última varredura, e some a cada
varredura nova — histórico de rede Wi-Fi não serve para nada e só cresceria.
Três funções novas, todas de assinatura fixa: `registrar_redes` (a placa envia),
`pedir_varredura` (o painel marca o instante) e `trocar_wifi` (grava e deixa o
gatilho subir o `config_versao`).

**Quem varre é a placa, e isso não é detalhe.** O computador está na mesa e o
ESP32 atrás do móvel: eles enxergam redes diferentes. Uma lista montada no
navegador ofereceria redes fora do alcance da placa, que é a forma mais rápida
de deixá-la sem caminho de volta.

O `wifi_pedido_em` existe para o painel saber se a lista que ele tem responde ao
clique de agora ou é sobra do anterior. Sem essa comparação, a lista velha
apareceria na hora e pareceria instantânea.

### Segredos

A regra é absoluta e vale para todo o repositório:

- `service_role` do Supabase e senha do broker **só no servidor** (env da
  Vercel). Nunca em bundle de web, de app ou de executável.
- `firmware/**/secrets*.h` está no `.gitignore`; os `.example` ficam.
- **O app e o painel não falam MQTT direto.** Quem publica é o servidor. Seria
  mais rápido pelo cliente, mas a credencial do broker iria junto no bundle, e
  bundle é tão inspecionável quanto um site. Consequência aceita: o app precisa
  de internet mesmo estando na mesma rede da placa.
- Se um segredo vazar, **rotacione**, não apague o commit e finja.

`./scripts/verificar-segredos.sh` roda antes do commit (é o "Nenhum segredo
encontrado." que aparece).

---

## 5. Publicação

| Onde | Como |
|---|---|
| painel | push na `main` → Vercel publica em produção sozinha |
| celular | `cd App && npm run publicar` (EAS Update, canal production) |
| computador | tag `desktop-v*` → `.github/workflows/desktop.yml` monta mac/Windows/Linux |

Repositório: `estevam5s/alexa-iot`, **privado**. Painel em
<https://iot-fita-led.vercel.app>. Branch diferente de `main` vira deploy de
prévia com URL própria, sem tocar em produção — é o lugar de experimentar.

O workflow do desktop também roda em push na `main` quando muda `desktop/**` ou
`web/src/components/**`, mas só a tag gera release com instalador. O Arch fica
fora da matriz de propósito: lá o caminho é o PKGBUILD, que o próprio usuário
compila; o workflow só confere que ele continua válido.

### Mudou a versão? Os arquivos de trava também

Subir a versão em `package.json` e esquecer o `package-lock.json` derruba os três
runners do desktop em menos de um minuto, antes de qualquer compilação: `npm ci`
exige que os dois concordem e falha em vez de corrigir. O mesmo vale para
`desktop/src-tauri/Cargo.toml` e o `Cargo.lock`.

Os quatro andam juntos:

```
App/package.json + App/package-lock.json
desktop/package.json + desktop/package-lock.json
desktop/src-tauri/Cargo.toml + desktop/src-tauri/Cargo.lock
web/src/lib/downloads.ts   (VERSAO_DESKTOP, que o painel mostra)
```

Confira com `npm ci --dry-run` e `cargo metadata --locked` antes de empurrar.

⚠️ A versão do APK em `downloads.ts` é a do **binário publicado**, não a do
código. Ela fica para trás de propósito: as telas novas chegam por EAS Update
sem trocar o binário.

Antes de dar qualquer coisa por "no ar", confirme que **local == GitHub ==
deploy**. Vários repositórios do usuário já ficaram com arquivo não commitado e
"funcionando" só na máquina dele.

Nunca `push --force`. Nunca mexer em produção sem pedir.

O `build` do painel roda dois geradores antes do `next build`:

- `scripts/gerar-readme.mjs` — o `README.md` vira uma árvore de blocos em
  `web/src/lib/readme.ts` e `App/lib/readme.ts`, que a rota `/documentacao`
  desenha. **Editou o README, rode o script** (ou o build).
- `scripts/gerar-codigos.mjs` — os sketches de `firmware/` viram
  `web/src/lib/codigos-firmware.ts` e `App/lib/codigos-firmware.ts`, que
  `/integracoes` e `/ar-condicionado` exibem. **Editou um sketch, rode
  `npm run codigos`** dentro de `web/`. Ler do disco em tempo de execução não
  serve: a Vercel publica sem a pasta `firmware/` e o desktop não tem
  repositório ao alcance.

  O gerador apaga o valor de todo `#define` com SENHA/SECRET/KEY/TOKEN/SSID
  antes de empacotar, porque esse texto vai para dentro de um bundle público —
  o `SENHA_OTA` do `luz-rgb.ino` é real. Ele também aborta se sobrar um literal
  que pareça credencial de verdade. Só os `secrets*.h.example` entram; o
  `secrets.h` nunca.

---

## 6. Antes de dizer que terminou

```bash
./scripts/conferir.sh
```

Ele roda os sete: os três `tsc`, o espelho `web/src/lib -> App/lib`, a varredura
de segredos, os arquivos de trava (`npm ci --dry-run` e `cargo --locked`) e o
build do painel. `--rapido` pula o build, que é o passo lento.

Cada um desses passos já foi esquecido pelo menos uma vez, e o dos arquivos de
trava derrubou os três runners do desktop por um dia.

### `tsc` e `next build` NÃO executam o render

Isto já publicou um 500 em produção. A rota `/produtos` compilava, o build
listava a rota, e ela quebrava ao abrir:

```
Error: Attempted to call iconeDoProduto() from the server but iconeDoProduto is
on the client. It's not possible to invoke a client function from the server.
```

**A regra:** um Server Component pode *renderizar* um componente vindo de um
módulo `"use client"` — é para isso que a fronteira existe. O que ele não pode é
**chamar uma função** exportada de lá: no servidor aquilo não é a função, é uma
referência que só o navegador resolve. Tabela, helper e constante que o servidor
usa moram em `lib/`, sem diretiva. Ver `lib/icones-produto.ts`, que existe
exatamente por causa disso.

Nada disso aparece no `tsc` nem no `next build`. Só aparece abrindo a página.

### Como abrir a página de verdade

```bash
./scripts/sessao-de-teste.sh                        # contra produção
./scripts/sessao-de-teste.sh http://localhost:3100  # contra um servidor local
```

Ele descobre quem é o dono dos aparelhos, gera uma sessão por link mágico, abre
as 20 rotas do painel e reclama de três coisas: código diferente de 200, erro no
corpo, e corpo pequeno demais.

Esse terceiro caso é o que quase passou batido: **autenticar com o usuário
errado devolve 200 com a página vazia**, o que parece sucesso. Os aparelhos
pertencem a uma conta só, e o script vai atrás dela em vez de aceitar qualquer
sessão.

Para conferir com os olhos, suba o servidor de produção local
(`cd web && npm run build && PORT=3100 npm start`) e use o cookie:

```bash
COOKIE=$(./scripts/sessao-de-teste.sh --cookie)
curl -s -H "Cookie: $COOKIE" http://localhost:3100/produtos | grep ...
```

### Antes de fechar

- `./scripts/verificar-segredos.sh` — é o "Nenhum segredo encontrado."
- `node scripts/espelhar-libs.mjs --conferir` — falha se `web/src/lib` e
  `App/lib` divergiram.
- Se mexeu em versão, **os arquivos de trava também**. Ver §5.

Para mudança de interface, **abra no navegador e meça**. Já houve diagnóstico
publicado errado ("está estourando o container") que a medição desmentiu. Ver com
os olhos, não deduzir do CSS.

---

## 7. O site público — o que não se publica

O site veio de um modelo de SaaS, e o modelo mentia. Ele trazia cinco
depoimentos de clientes inventados (com nomes, cargos, empresas e fotos de
pessoas reais tiradas de banco de imagem), oito logos de empresas que não
existem, planos Maker/Pro/Enterprise para algo que não é vendido, e "99,99% de
disponibilidade, 120ms de latência, 50 mil dispositivos".

Tudo isso foi substituído. **Não volte atrás, nem por descuido ao copiar mais
alguma coisa da pasta de origem.**

### A regra

Este projeto separa "compila" de "funciona" em selo visual, e a §11 inteira é
sobre verificar antes de afirmar. Um site que promete o que o projeto não faz
destrói o único ativo que ele tem. E num trabalho de estágio, quem assina é o
usuário.

Se uma frase do site não puder ser comprovada abrindo o repositório ou ligando a
placa, ela não entra.

### O que está lá no lugar

```
depoimentos  -> as quatro armadilhas que custaram horas (lib/site.ts)
logos        -> a pilha de verdade
preços       -> os três produtos, e o custo das peças em /precos
estatísticas -> CONTADAS dos módulos gerados: o número de sketches vem de ler a
                pasta firmware/, e não sobe sem alguém escrever firmware
casos de uso -> os grupos que têm código
a maquete    -> /painel-real.jpg, captura do painel em funcionamento
```

O `lib/site.ts` é a fonte. Ele importa `CODIGOS_FIRMWARE` e `CATALOGO` de
propósito: um número inventado exigiria editar o gerador.

### A varredura

Antes de publicar mexida no site:

```bash
curl -s http://localhost:3100/ | grep -oiE "Verdant|Polaris|Okonkwo|Nexora|99,99|50K\+|120ms|Estufa|arduino-iot\.io|Mega 2560|50\.000|milhares de engenheiros"
```

Silêncio é o esperado. Qualquer resultado é conteúdo do modelo que voltou.

⚠️ **`ESP32-S3` saiu desta lista em 23/08/2026, e não por descuido.** Ele estava
lá porque o modelo prometia uma placa que o projeto não tinha. Agora o rádio do
Arduino UNO R4 WiFi é um ESP32-S3 de verdade, e a frase que o cita é verificável
com a placa na mão. Se você reencontrar `ESP32-S3` no site, leia o contexto antes
de apagar: no cartão do UNO R4 é fato; numa lista de "placas suportadas" sem FQBN
e sem selo de estado, é o modelo voltando.

Entraram no lugar dois trechos do modelo que passavam batidos: `50.000` (era "de
um único Arduino a mais de 50.000 nós ESP32", no Benefits) e `milhares de
engenheiros` (estava no rodapé de chamada das **28** páginas institucionais de
uma vez).

---

## 8. Disco

O Mac vive perto de 100%. O core do ESP32 tem 2 GB, o `target/` do Rust chega a
2,2 GB, e cada compilação Arduino deixa cache em `~/Library/Caches/arduino`.

**Confira `df -h /` antes de instalar ou compilar qualquer coisa grande.** Já
travou uma gravação no meio. O que dá para apagar sem dó:

```bash
rm -rf ~/Library/Caches/arduino          # volta sozinho
rm -rf desktop/src-tauri/target/debug    # volta sozinho, ~1 GB
```

---

## 9. Hardware — o que já mordeu

- **Energia e dado são coisas separadas.** A fita de 12 V pega energia da fonte
  e dado do ESP32. O ESP32 não tem 12 V para dar. O fio vermelho **nunca**
  encosta no ESP32 — nem em 3V3, nem em 5V, nem em VIN. Já apareceu um jumper
  do trilho + para o pino 5V numa foto; é morte instantânea da placa.
- **Terra comum não é detalhe.** O dado é uma tensão, e tensão só existe
  comparada com alguma coisa. Sem o GND da fonte encontrando o GND do ESP32, a
  fita ignora tudo.
- **3,3 V é fraco para fita de 12 V — mas não sempre.** O WS2811 quer ~3,5 V
  para ler um "1", então 3,3 V fica na fronteira. Quando não dá, a solução é um
  **74AHCT125** (`docs/img/conversor-nivel-74ahct125.png`); o `74HC125` sem o T
  **não serve**, tem o mesmo problema de limiar. Só que **a fita desta bancada
  acendeu direto no GPIO13, sem conversor nenhum**, com as cores certas
  (2026-08-16). Fronteira é fronteira: pode cair dos dois lados. Teste antes de
  comprar a peça, e desconfie de quem diagnosticar conversor de nível sem ter
  ligado.
- **Identifique pino pela cor, nunca por tentativa.** Testar os três furos do
  conector no chute pode colocar 12 V num GPIO.
- Diagramas prontos: `docs/img/ligacao-fita-3-fios.png`,
  `ligacao-fita-ws2811.png`, `ligacao-passo-a-passo.png`.

---

## 10. Onde as coisas estão

### Os dois lados do painel

O `web/` serve **duas coisas diferentes** que dividem o mesmo `body`:

```
web/src/app/(site)/    o site público — claro, acento turquesa, vindo do
                       arduino-iot-saas. Landing, /precos e 28 páginas de
                       recursos, soluções e empresa.
web/src/app/(auth)/    entrar e cadastrar — desenho do site, autenticação real
web/src/app/(painel)/  o aplicativo — quente, acento âmbar, troca com
                       prefers-color-scheme, exige sessão
```

O site é claro **sempre**, e o painel acompanha a preferência do sistema. Quem
faz isso é `body:has([data-tema="site"])` no `globals.css`: o layout do site
marca o invólucro e o corpo inteiro segue, incluindo barra de rolagem. Sem essa
marca, um gradiente semitransparente da capa compõe contra fundo preto e sai
saturado — foi exatamente o defeito relatado como "o fundo está muito escuro".

### Bibliotecas

```
web/src/lib/projeto.ts        integrações, versões, histórico (espelhado)
web/src/lib/produtos.ts       fita, cafeteira e ar: ficha, montagem, voz (espelhado)
web/src/lib/catalogo-projetos.ts  molde de dispositivo por projeto — os GPIOs
                              saem do #define PINO_* de cada sketch
web/src/lib/comandos-voz.ts   frases por TIPO de aparelho (espelhado)
web/src/lib/site.ts           o conteúdo do site, e só o que é verdade
web/src/lib/guia-montagem.ts  materiais, passos e sintomas por tipo de saída
web/src/lib/ar-condicionado.ts  o projeto do ar, e os tipos Material/Passo (espelhado)
web/src/lib/fitas.ts          catálogo de fitas: chip, tensão, corrente, fonte
web/src/lib/placas.ts         conversores USB-serial, para reconhecer a placa
web/src/lib/plataformas.ts    QUAIS placas o projeto aceita e o que cada uma faz;
                              cinco estados, porque "compila" e "gravada" não são
                              a mesma coisa. Lido pelo painel e pelo site
web/src/lib/icones-produto.ts tabela de ícones SEM "use client" — ver §6
web/src/lib/tuya.ts           cliente da nuvem da Tuya, SÓ SERVIDOR (assina com o secret)
web/src/lib/infravermelho.ts  o SRW-004: ficha, roteiro de preparo, contrato rota/tela
web/src/lib/projeto-final.ts  caixa 3D, PCB, componentes (espelhado)
web/src/lib/codigos-firmware.ts  GERADO — os sketches empacotados
web/src/lib/readme.ts         GERADO — o README como árvore de blocos
web/src/proxy.ts              middleware do Next 16 — o nome é proxy.ts mesmo
```

### Componentes que valem conhecer

```
web/src/components/landing/   o site: Hero, Features, FAQ, Footer e companhia
web/src/components/redes-wifi.tsx  a varredura de redes, do lado do painel
web/src/components/contas.tsx      criar conta e enviar projetos
web/src/components/produto-completo.tsx  o miolo de um produto, sem servidor —
                              existe para o desktop, que não tem App Router
web/src/components/cena-3d.tsx     as maquetes: fita, relé, tomada e o ar
web/src/components/landing/Placas.tsx  as placas na capa, com a tabela do que
                              funciona em cada uma — e do que não funciona
```

### Scripts

```
./scripts/estado.sh           o que é verdade agora (não escreve nada)
./scripts/conferir.sh         os sete passos antes de fechar
./scripts/sessao-de-teste.sh  abre as rotas do painel como o dono
./scripts/espelhar-libs.mjs   copia web/src/lib -> App/lib, com --conferir
./scripts/gerar-codigos.mjs   empacota os sketches para as telas
./scripts/gravar.sh           grava firmware, por cabo ou pela rede
./scripts/projeto-da-placa.sh o que está gravado, e troca entre projetos
./scripts/comum.sh            alvos do gravar.sh; é onde se acrescenta sketch
./scripts/supabase.sh         aplica SQL e roda consulta avulsa
python3 scripts/boot.py       reseta a placa e mostra o boot com tempos
hardware/caixa/gerar-stl.py   gera e valida os STL da caixa impressa
```

---

## 11. O que está pendente

### 🔴 A fita não acende, e a placa obedece (aberto em 22/08/2026)

**O problema mais importante agora.** O usuário diz que não consegue ligar,
desligar nem mudar a cor. Não é software, e isto está provado:

```
[mqtt] estagio/fita-led-.../comando <- {"cor":"#FF00FF"}
[mqtt] LIGADA | cor #FF00FF | brilho 80% | efeito solido
[mqtt] ... <- {"brilho":30}   ->  LIGADA | brilho 30%
[mqtt] ... <- desligar        ->  APAGADA
```

A cadeia inteira foi verificada em produção com a sessão do dono: painel →
Vercel → broker → placa, e ela aplica cor, brilho, efeito e liga/desliga. Está
online, telemetria de minuto em minuto, IP 192.168.0.64, −43 dBm, config 7/7.
O `scripts/testar-fita.mjs` passou pelas cinco cores e ela terminou em branco.

**Já descartado, não refaça:**

- O firmware novo (varredura de Wi-Fi) são 16 linhas aditivas, todas dentro do
  tratamento de comando MQTT. Nada toca o caminho do LED.
- A NVS foi apagada na regravação, mas os valores voltaram idênticos: o banner
  do boot é o mesmo antes e depois — `60 de 60 pixels no GPIO13, 12V, teto de
  4000 mA`. `gpio_saida: 13` e `num_leds: 60` vêm do banco.
- A troca de rede em si não toca em nada da fita.

**O que falta é olhar o hardware.** Em ordem, e o usuário faz em um minuto:

1. A fonte de 12 V está na tomada e no conector da fita? A placa está no USB do
   computador e **obedece no vazio** sem a fonte — ela não tem como perceber.
2. O GND da fonte encosta no GND do ESP32? Sem terra comum a fita ignora tudo.
3. O controlador original está desconectado? Foi ele que impediu a fita de
   acender da primeira vez — dois mestres na linha de dado.

Se os três estiverem certos, o próximo passo é `./scripts/gravar.sh
diagnostico-fita`, que varre 17 GPIOs procurando o fio pela luz. Ele derruba a
placa do painel enquanto roda (não tem Wi-Fi) — avise antes.

⚠️ **Não invente refatoração para isto.** Já foi verificado do lado do software
mais de uma vez; medir de novo é gastar o tempo do usuário.

### ✅ A cortina roda no UNO R4 WiFi (verificado em 23/08/2026)

Gravada, online e obedecendo. O log de boot, inteiro:

```
=== cortina em Arduino UNO R4 WiFi ===
[wifi] conectando em "Pedacinhodoceu2.4g"
[wifi] IP 192.168.0.70, sinal -43 dBm
[ota] esta placa grava por cabo (sem ArduinoOTA)
[mqtt] conectado como cortina-C04E3013AC4C
[supabase] ok 200
[sinric] esta placa nao roda a SinricPro: comando pelo painel
[cortina] procurando o zero: fechando
[cortina] parou em 0% (tempo)
```

E os comandos, pelo mesmo caminho que o painel usa:

```
-> abrir            <- {"posicao":0,"movendo":true,"origem":"painel"}
-> {"posicao":50}   <- {"posicao":21,"movendo":true,"origem":"painel"}
-> parar            <- {"posicao":34,"movendo":false,"origem":"fim"}
-> fechar           <- {"posicao":34,"movendo":true,"origem":"painel"}
```

No banco: `status` online, IP 192.168.0.70, telemetria de minuto em minuto com
`p_posicao`, `p_movendo` e `p_movimentos` no `extras` — pela
`registrar_telemetria_extra`, sem tocar em assinatura nenhuma.

**O que ainda falta é hardware:** não há ponte H nem motor ligados. O aparelho
está "gravado", não "em produção" — os pinos D8/D9 comutam no vazio. É por isso
que `plataformas.ts` marca a placa como `gravada` e a cortina segue como
integração.

#### As quatro armadilhas que essa gravação revelou

Todas custaram tempo e nenhuma dá erro. Guarde:

1. **O `PLACA=r4` conferia um `secrets` que o sketch não incluía.** O script
   validava `secrets-r4.h`; o `.ino` fazia `#include "secrets.h"`. Compilou,
   gravou, subiu — e a placa passou dois minutos tentando entrar numa rede que
   não existe mais, com o arquivo certo preenchido ao lado, sem ser lido. Agora
   o sketch escolhe por `#if defined(ARDUINO_UNOWIFIR4)` e o `comum.sh` **aborta**
   se existir um `secrets-<placa>.h` que o `.ino` não menciona.
2. **Baixar o DTR cala uma placa de USB nativo.** Num CDC o DTR é o "o host
   abriu o terminal", e o firmware para de escrever quando ele cai. O `boot.py`
   baixava o DTR em toda placa — sintoma: 75 segundos de escuta, 0 bytes, com a
   placa funcionando. Consertado no `boot.py` e no `projeto-da-placa.sh`.
3. **O `secrets.h` do ar-condicionado estava com a rede velha** (`Penelopecharmosa`
   em vez de `Pedacinhodoceu2.4g`), e ninguém tinha percebido porque os três
   ESP32 pegam o Wi-Fi do banco pela configuração remota. As integrações **não
   têm** configuração remota: ali o `secrets.h` é a única fonte, e um arquivo
   velho vira uma placa que não conecta.
4. **`comum.sh` põe o Homebrew na frente do `PATH`**, e o `python3` do usuário
   pode ser outro — nesta máquina é o do Anaconda, que é onde o pyserial está.
   O sintoma é "falta o pyserial" com o pyserial instalado. Use
   `python_com_serial` do `comum.sh`, nunca `python3` direto.

Também entrou uma correção na base que vale para as duas arquiteturas:
`WL_CONNECTED` quer dizer "associado", não "tenho endereço". A base agora espera
o DHCP até 5 s antes de anunciar o IP — sem isso o R4 dizia `IP 0.0.0.0` e a
primeira tentativa de MQTT falhava com estado −2, um erro que parece do broker e
é de pressa. Boot completo caiu de 22 s para 12 s.

### 🟡 Infravermelho pela Tuya: escrito, nunca testado com o aparelho (12/11/2026)

`/infravermelho` controla um SRW-004 (controle universal da Tuya, comprado
pronto). **É o único aparelho que não passa pelo broker**: o firmware dele é
fechado, então o servidor fala com a nuvem da Tuya. Detalhes e o roteiro do dia
em que ele chegar: `docs/controle-infravermelho.md`.

O aparelho ainda não foi comprado. Sem `TUYA_CLIENT_ID`, `TUYA_CLIENT_SECRET` e
`TUYA_DEVICE_ID` a tela mostra o roteiro de preparo, e isso é o estado correto,
não defeito. O que foi provado: 401 e 400 da rota (o 403 de não-admin não foi exercitado), a tela no navegador, e o
pedido assinado chegando à Tuya (credencial falsa devolve `2009 clientId is
invalid`). **O que não foi: tudo que depende de credencial real** — listas,
teclas, ar-condicionado, DIY. Os formatos de resposta vêm da documentação; se
uma lista vier vazia com o aparelho configurado, desconfie dos nomes de campo em
`lib/tuya.ts` antes de desconfiar da conta.

Não está em `/historico` nem em `/agenda` (ambos supõem `devices` e broker), e
não tem tela no App. A rota é só de admin porque as credenciais são do servidor
e valem para um aparelho só.

**Decisão de 13/11/2026: o ar-condicionado não terá placa.** Quem emite é o
SRW-004, e a voz vai pela skill Smart Life, não pela Sinric Pro. O aparelho
"Ar-condicionado" da Sinric, a linha dele em `devices` e
`/produtos/ar-condicionado` ainda descrevem a versão com ESP32 e LED: estão
desatualizados de propósito, esperando o dono decidir o que fazer com cada um.
Não grave o sketch do ar em placa nenhuma sem ele pedir.

### `./iniciar.sh` e o disco exFAT

`./iniciar.sh` sobe o painel (ou `producao`, `desktop`, `app`). Esta cópia do
repositório mora num volume exFAT, onde o macOS cria um `._nome` ao lado de cada
arquivo. O cache do Turbopack morre com `Failed to open database: invalid digit
found in string` ao encontrá-los em `web/.next`. O script apaga os `._*` de
`.next` a cada subida; quem rodar `next dev` direto neste disco vai ver o erro.

### O que foi construído desde então (não refaça)

- **`/produtos`** com as três subrotas, e `/ar-condicionado` virou redirect.
- **Varredura de Wi-Fi** em `/dispositivos`: a placa varre e o painel escolhe.
  Migração 21. Verificado em hardware.
- **`/contas`** (só admin): cria contas e envia projetos, criando o `devices` na
  conta da pessoa com token e MQTT próprios. Migração 22, que também trouxe o
  conceito de admin — não existia.
- **O site público** veio do `arduino-iot-saas`: landing, `/precos` e 28 páginas
  institucionais, mais o desenho do login e do cadastro.
- **Leitura por IA** consertada: modelo trocado para `llama-3.1-8b`, resposta em
  fluxo, e prazo próprio para o primeiro pedaço. Responde em 2 a 4 s.

### Pedidos do usuário ainda não construídos

- **A migração `23-secrets-por-placa.sql` está escrita e NÃO foi aplicada.** O
  `gerar_secrets` do banco monta sempre o mesmo `secrets.h`, com
  `SINRIC_APP_KEY`, `SINRIC_APP_SECRET` e `SINRIC_DEVICE_ID` — inclusive para um
  UNO R4, que não roda a SinricPro. Campo sobrando não é inofensivo aqui: a
  regra do projeto é que **segredo pedido à toa acaba preenchido com o de outro
  aparelho**, e a chave do Sinric é a mesma para a conta inteira, então o
  palpite mais provável de quem preenche é justamente o errado. A migração
  preserva a assinatura `gerar_secrets(uuid)` e a mensagem de erro de propósito
  (§4). Aplicar com `./scripts/supabase.sh aplicar`, ou só ela.
- **`enviar_projeto` grava o nome da placa fixo.** A função de
  `22-contas-e-envio.sql` insere `'ESP32 Freenove WROOM'` literal, então `/contas`
  não consegue mandar um projeto de UNO R4 para a conta de alguém — a cortina
  desta bancada foi criada por SQL direto, com a placa certa. Consertar exige
  cuidado: **acrescentar `p_placa` muda a assinatura**, e o PostgREST resolve
  função pelo conjunto exato de nomes (§4). O caminho é uma migração 23 com uma
  função de nome novo e assinatura fixa, como `registrar_telemetria_extra` fez.
- **As catorze integrações fora a cortina ainda são só de ESP32.** Não é
  limitação de placa: é `Serial.printf`, pinos GPIO fixos e SinricPro sem guarda.
  O molde de como portar está na `cortina.ino`, e cada uma leva uns dez minutos.
- **Imagens das ligações em `/integracoes`.** São 15 sketches com código e
  nenhuma imagem de fiação; só os três produtos têm foto. Pedido em 22/08 e
  ainda aberto.
- **As 22 páginas institucionais do site nunca foram auditadas.** O texto veio
  do modelo de SaaS. Duas já mostraram problema ao serem abertas por acaso: uma
  tinha caracteres chineses no meio de uma frase em português, outra descrevia
  controle de estufa com sensor de CO2. Vale varrer `web/src/app/(site)/` inteiro
  procurando afirmação que o projeto não sustenta.
- **BigQuery** está desligado, e a tela diz isso corretamente — não é defeito.
  Faltam `GCP_PROJETO`, `GCP_DATASET` e `GCP_CONTA_SERVICO` nas variáveis da
  Vercel, com o papel *BigQuery Data Editor* no dataset. O usuário ainda não
  passou a conta de serviço.
- **Download com licença.** `/baixar` precisa de uma rota de servidor que faça
  proxy do release do GitHub com o token em variável de ambiente — **nunca no
  bundle** — mais uma tabela de licenças. Bloqueado esperando `GITHUB_TOKEN` em
  `web/.env.local`.

### Hardware esperando compra

- **O ar-condicionado está gravado na placa da cafeteira** desde 21/08/2026.
  Falta o LED infravermelho, o transistor 2N2222, os resistores de 1 kΩ e 100 Ω
  e o receptor TSOP4838 — sem eles ele conecta, reporta e não comanda nada. O
  primeiro passo depois de comprar é `./scripts/projeto-da-placa.sh
  ar-descobrir`, porque marca não determina protocolo. Para voltar a cafeteira:
  `./scripts/projeto-da-placa.sh cafeteira`.
- As catorze integrações fora o ar **nunca rodaram em placa**. Compilam, e é só
  isso que o painel promete.

### Dívidas conhecidas

- **O painel não recebe a confirmação pelo Realtime.** O painel assina `devices`
  (UPDATE) e `telemetry` (INSERT) em `estado-ao-vivo.ts`, as linhas entram, e o
  canal não avisa. Contornado com consulta repetida — é por isso que a varredura
  de Wi-Fi também consulta em vez de assinar. Suspeitar de RLS na publicação
  antes de suspeitar do código. **O aviso "o comando saiu, mas o dispositivo não
  confirmou" é enganoso e já custou horas.**
- **`AlexaIotBase` não tem configuração remota.** As integrações leem o Wi-Fi do
  `secrets.h` e não conseguem trocar de rede pelo painel nem varrer redes. Isso
  vale só para os três produtos. Dar config remota às integrações é trabalho
  separado, e ninguém pediu ainda.
- Um token do GitHub foi colado em texto puro numa conversa e **precisa ser
  revogado** em https://github.com/settings/tokens. Ele nunca foi usado.
- O `setup5.png` (2 MB) está solto na raiz, sem commit. A versão que o painel
  usa é `web/public/setup-ar-rele.jpg`, de 340 KB.

---

## 12. Como se comportar aqui

- **Verifique antes de afirmar.** Este projeto tem placa de verdade: dá para
  gravar, ler o serial e provar. "Deve funcionar" não vale nada quando o log
  está a um comando de distância.
- **Diga o que não testou.** "Compila" e "funciona" são coisas diferentes, e o
  painel inteiro tem uma distinção visual só por causa disso.
- **Uma causa de cada vez.** A fita não acendia por duas razões empilhadas
  (firmware errado + FastLED errada). Achar a primeira e parar teria deixado o
  problema de pé.
- **Não invente trabalho de software para problema de hardware.** Quando o
  suspeito é fio ou fonte, o mais útil é um teste que o usuário faz em um
  minuto, não uma refatoração.
- **Compilar não é executar.** `tsc` e `next build` passam em código que quebra
  no primeiro acesso. Já publicamos um 500 assim. Abra a página, autenticado
  como o dono dos aparelhos, e olhe o conteúdo — não só o código de status.
- **Teste como o usuário, não como você imagina que ele faz.** Um teste com o
  campo errado (`dispositivo` em vez de `dispositivo_id`) devolveu 400 e quase
  virou "achei o bug". O contrato está no código da rota; leia antes de acusar.
- **Meça as duas pontas.** A leitura por IA entregava o texto em 1,9 s e a
  requisição levava 61 s: só olhando o tempo total, parecia lentidão do modelo;
  só olhando o primeiro byte, parecia rápida. Era um `[DONE]` não tratado.
- Peça confirmação antes de gravar placa, aplicar migração ou publicar.
