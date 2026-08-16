# AlexaIoT — instruções para quem chega agora

Projeto de estágio: fita de LED endereçável e cafeteira controladas por voz
(Alexa), painel web, aplicativo de celular e aplicativo de computador.

Este arquivo é o que você lê antes de mexer em qualquer coisa. Ele não repete o
`README.md` — o README explica o projeto para uma pessoa, este explica as
armadilhas para quem vai editar. **Quase todo item aqui custou horas para ser
descoberto.** Se você contrariar um deles sem motivo novo, vai redescobrir a
mesma dor.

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
web. O que é compartilhado ali é *dado*, copiado por script ou à mão:
`App/lib/projeto.ts`, `App/lib/readme.ts`, `App/lib/projeto-final.ts` são
espelhos de `web/src/lib/`. Ao mudar um, espelhe o outro na mesma tarefa — já
divergiram antes e ninguém percebeu por semanas.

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
| `integracoes/*` | aparelhos para placas ainda não compradas | ver §3 |

**Os dois diagnósticos não têm Wi-Fi.** Gravar um deles derruba o aparelho do
painel, que passa a mostrar "offline" — correto, e já assustou o usuário uma
vez. Avise ao gravar, e volte com `./scripts/gravar.sh rgb` ao terminar.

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

Sete sketches para aparelhos cujas placas **ainda não foram compradas**:
ar-condicionado por IR, fechadura, sensor de temperatura, tomada com medição,
sensor de presença, câmera ESP32-CAM e um `ar-descobrir` de bancada.

Compartilham `biblioteca/AlexaIotBase`, header-only de propósito — assim ela
enxerga o `secrets.h` do sketch, que é o arquivo que não vai para o repositório.
Cada sketch implementa duas funções: `aoReceberComando` e `camposDeTelemetria`.

**Estado honesto, e mantenha assim:** compilam para `esp32:esp32:esp32`, e mais
nada. Nunca foram testados em hardware, e nunca foram compilados para ESP8266 (o
core não está instalado). O painel diz "código pronto", não "funcionando" — a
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

Antes de dar qualquer coisa por "no ar", confirme que **local == GitHub ==
deploy**. Vários repositórios do usuário já ficaram com arquivo não commitado e
"funcionando" só na máquina dele.

Nunca `push --force`. Nunca mexer em produção sem pedir.

O `build` do painel roda `scripts/gerar-readme.mjs` antes do `next build`: o
`README.md` vira uma árvore de blocos em `web/src/lib/readme.ts` e
`App/lib/readme.ts`, que a rota `/documentacao` desenha. **Editou o README, rode
o script** (ou o build) para as duas telas não divergirem.

---

## 6. Antes de dizer que terminou

Rode os três. Todos calam quando passam:

```bash
cd web && npx tsc --noEmit
cd App && npx tsc --noEmit
cd desktop && npx tsc --noEmit
```

O do desktop pega o erro mais chato do projeto: como ele importa de `web/src`,
um import novo pode resolver para um `node_modules` que não existe na hora do
CI. Há `paths` no `tsconfig.json` e `dedupe` no `vite.config.ts` justamente para
isso — não os remova achando que são redundância.

Para mudança de interface, **abra no navegador e meça**. Já houve diagnóstico
publicado errado ("está estourando o container") que a medição desmentiu. Ver com
os olhos, não deduzir do CSS.

---

## 7. Disco

O Mac vive perto de 100%. O core do ESP32 tem 2 GB, o `target/` do Rust chega a
2,2 GB, e cada compilação Arduino deixa cache em `~/Library/Caches/arduino`.

**Confira `df -h /` antes de instalar ou compilar qualquer coisa grande.** Já
travou uma gravação no meio. O que dá para apagar sem dó:

```bash
rm -rf ~/Library/Caches/arduino          # volta sozinho
rm -rf desktop/src-tauri/target/debug    # volta sozinho, ~1 GB
```

---

## 8. Hardware — o que já mordeu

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

## 9. Onde as coisas estão

```
web/src/lib/projeto.ts        integrações, versões, roadmap (espelhado em App/)
web/src/lib/fitas.ts          catálogo de fitas: chip, tensão, corrente, fonte
web/src/lib/placas.ts         conversores USB-serial, para reconhecer a placa
web/src/lib/guia-montagem.ts  materiais, passos e sintomas por tipo de saída
web/src/lib/projeto-final.ts  caixa 3D, PCB, componentes (espelhado em App/)
web/src/proxy.ts              middleware do Next 16 — o nome é proxy.ts mesmo
scripts/comum.sh              alvos do gravar.sh; é onde se acrescenta sketch
hardware/caixa/gerar-stl.py   gera e valida os STL da caixa impressa
```

---

## 10. O que está pendente

- **Download com licença (itens 4 e 5 de uma lista do usuário).** O repositório
  é privado, então `/baixar` precisa de uma rota de servidor que faça proxy do
  release do GitHub com o token em variável de ambiente — **nunca no bundle** —
  mais uma tabela de licenças com vitalícia para o admin, e a caixa de download
  do Windows com destino, licença, checksum e documentação. Bloqueado esperando
  o token em `web/.env.local` como `GITHUB_TOKEN`.
- ~~A fita ainda não acendeu.~~ **Acendeu em 2026-08-16**, com as cores certas,
  ligada direto no GPIO13 — sem conversor de nível, e com o `ORDEM_CORES BRG`
  que já estava lá. O que impedia eram duas coisas empilhadas, como sempre:
  o **controlador original disputando a linha de dado** (dois mestres, e o de
  12 V ganha do de 3,3 V), e depois a enxurrada do seletor de cor do painel,
  que fazia a fita parecer desobediente quando estava obedecendo rápido demais.
  Falta só o diagrama entrar na rota `/hardware` das três plataformas.
- **O painel não recebe a confirmação de volta.** O comando chega na placa e ela
  responde — o serial e a telemetria no banco provam —, mas o painel mostra "o
  comando saiu, mas o dispositivo não confirmou" e a telemetria fica em
  "aguardando". Quem não entrega é o Realtime do Supabase: o painel assina
  `devices` (UPDATE) e `telemetry` (INSERT) em `estado-ao-vivo.ts`, as linhas
  são inseridas, e o canal não avisa. Suspeitar de RLS na publicação antes de
  suspeitar do código do painel. **O aviso é enganoso e já custou horas** — ele
  parece dizer que o comando falhou, e não diz.
- Um token do GitHub foi colado em texto puro numa conversa e **precisa ser
  revogado** em https://github.com/settings/tokens. Ele nunca foi usado.

---

## 11. Como se comportar aqui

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
- Peça confirmação antes de gravar placa, aplicar migração ou publicar.
