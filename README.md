<div align="center">

<img src="docs/marca/logo.svg" alt="Logo: AlexaIoT" width="120" />

# AlexaIoT: fita de LED e cafeteira por voz

**Voz pela Alexa, painel web e aplicativo controlando os mesmos aparelhos, sempre com o mesmo estado.**

Projeto de estágio que liga uma fita de LED e uma cafeteira a três caminhos de controle ao mesmo tempo. Inclui firmware próprio para ESP32, broker MQTT, painel em Next.js, aplicativo em Expo, programa de computador, robô e peças para impressão 3D em OpenSCAD.

🔗 **Documentação:** [docs/](docs/)

> 🤝 **Vai continuar o projeto (você ou outro agente/dev)?** O endereço antigo do painel (`iot-fita-led.vercel.app`) respondia 404 em 25/12/2026: o painel precisa ser publicado de novo. O estágio de cada parte está em **Estado do projeto**.

<br/>

![ESP32](https://img.shields.io/badge/ESP32-E7352C?style=for-the-badge&logo=espressif&logoColor=white)
![Arduino](https://img.shields.io/badge/Arduino-00979D?style=for-the-badge&logo=arduino&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Expo SDK 57](https://img.shields.io/badge/Expo_SDK_57-000020?style=for-the-badge&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![MQTT](https://img.shields.io/badge/MQTT-660066?style=for-the-badge&logo=eclipsemosquitto&logoColor=white)
![Alexa](https://img.shields.io/badge/Alexa-00CAFF?style=for-the-badge&logo=amazonalexa&logoColor=white)

</div>

---

## 📑 Sumário

1. [O que é](#-o-que-é)
2. [É um SaaS ou Micro-SaaS?](#-é-um-saas-ou-micro-saas)
3. [Visão geral em números](#-visão-geral-em-números)
4. [Arquitetura](#-arquitetura)
5. [Como fica montado](#-como-fica-montado)
6. [Estado do projeto](#-estado-do-projeto)
7. [Estrutura](#-estrutura)
8. [Como rodar](#-como-rodar)
9. [O que o painel faz](#-o-que-o-painel-faz)
10. [Banco](#-banco)
11. [Caminho do comando](#-caminho-do-comando)
12. [Segurança](#-segurança)
13. [Hardware](#-hardware)
14. [Publicação](#-publicação)
15. [Agenda e cenas](#-agenda-e-cenas)
16. [App móvel](#-app-móvel)
17. [Marca](#-marca)
18. [Configurando sem editar arquivo](#-configurando-sem-editar-arquivo)
19. [Entrega dos agendamentos](#-entrega-dos-agendamentos)
20. [Quando a fita não acende](#-quando-a-fita-não-acende)
21. [Quando o relé não aciona](#-quando-o-relé-não-aciona)
22. [Vários aparelhos](#-vários-aparelhos)
23. [Aparelhos com firmware pronto](#-aparelhos-com-firmware-pronto)
24. [Reconhecer a placa conectada](#-reconhecer-a-placa-conectada)
25. [Configurar sem cabo](#-configurar-sem-cabo)
26. [Repositório e deploy](#-repositório-e-deploy)
27. [Perguntas frequentes](#-perguntas-frequentes)
28. [Licença](#-licença)

---

## 🎯 O que é

AlexaIoT: fita de LED e cafeteira controladas por voz na Alexa, painel web e aplicativo, com o mesmo estado nos três. ESP32 com firmware próprio, MQTT, Next.js, Expo, app desktop, bot, Supabase e peças em OpenSCAD.

---

## 🏷 É um SaaS ou Micro-SaaS?

Projeto acadêmico de internet das coisas. Não é um produto à venda.

---

## 📊 Visão geral em números

| Item | Quantidade |
|---|---|
| Arquivos no repositório | 486 |
| Linhas de código | 65.443 |
| Linguagens principais | TypeScript (telas), TypeScript, Arduino, SQL |
| Telas (rotas de página) | 52 |
| Rotas de API | 10 |
| Fluxos do GitHub Actions | 1 |

Contagem de 25/12/2026, sem dependências nem arquivos gerados pela instalação.

---

## 🧠 Arquitetura

```
  Voz     ->  Echo  ->  nuvem Alexa  ->  nuvem Sinric  ->  WebSocket  ->  ESP32
  Painel  ->  API na Vercel  ->  broker MQTT na VPS  ->  ESP32
  App     ->  API na Vercel  ->  broker MQTT na VPS  ->  ESP32
  ESP32   ->  Supabase  ->  Realtime  ->  painel e app
```

Ligar pela voz atualiza o painel. Ligar pelo painel atualiza o app da Alexa.
Nada disso exige abrir porta no roteador: quem inicia toda conexão é a placa.

---

## 📌 Como fica montado

| Com módulo relé | Com fita WS2812B | Cafeteira, na rede elétrica |
|---|---|---|
| <img src="docs/img/setup-rele.jpg" alt="Montagem com relé"> | <img src="docs/img/setup-ws2812.jpg" alt="Montagem com fita endereçável"> | <img src="docs/img/setup-cafeteira.jpg" alt="Relé chaveando a fase de uma tomada para a cafeteira"> |
| Liga e desliga uma fita comum de 12V. | Cor, brilho e efeitos por LED, em 5V. | Só a fase passa pelo relé; neutro e terra vão direto. |

O painel traz as três montagens em **maquete 3D**, girável, com o passeio de
uma ligação por vez: em **Ligação**, logo acima do diagrama elétrico.

### Fita WS2811 de 12V

O que as lojas brasileiras vendem como "fita digital 6803" não é LPD6803: são
três fios, então é **WS2811 de 12V**, com os LEDs em grupos de três. Continua
sendo um fio de dados só, e o firmware é o mesmo, mudam a fonte, a fiação e a
contagem de pixels.

<img src="docs/img/ligacao-fita-ws2811.png" alt="Diagrama completo da ligação da fita WS2811 de 12V no ESP32">

E a mesma ligação em ordem de montagem, com protoboard e os pinos que
interessam no ESP32:

<img src="docs/img/ligacao-passo-a-passo.png" alt="Passo a passo numerado: fonte, adaptador P4, protoboard, resistor, ESP32 e fita">

Escolha o chip em **Dispositivos**: o diagrama, a contagem de pixels e a lista
de materiais mudam junto. No firmware, os defines ficam no topo de
`firmware/luz-rgb/luz-rgb.ino`.

---

## 📌 Estado do projeto

| Parte | Situação |
|---|---|
| Firmware com Alexa, MQTT e Supabase | pronto, gravado e verificado na placa |
| Painel Next.js com login e histórico | pronto, build limpo |
| Banco Supabase com RLS e Realtime | aplicado no projeto `ijqddazeeghynbcuhjut` |
| Broker MQTT próprio na VPS | no ar, com autenticação e ACL por tópico |
| Painel publicado na Vercel | https://iot-fita-led.vercel.app |
| App móvel publicado no Expo | @estevam5s/controle-iot, canal production |
| Agenda e cenas | cron do banco executa mesmo com tudo fechado |
| Firmware WS2812B com cor e efeitos | pronto, falta a fita chegar |
| Cafeteira no segundo ESP32 | firmware gravado, comando verificado |
| Relé acionando a fita | GPIO comuta; falta completar a fiação do módulo |
| Firmware fora do ESP32 | rodando: cortina no Arduino UNO R4 WiFi, online e obedecendo |

---

## 🧠 Estrutura

```
logo.png                arte original da marca, fora do versionamento
web/                    painel Next.js 16 (App Router, Tailwind 4, Supabase, MQTT)
App/                    app móvel React Native com Expo SDK 54
desktop/                app de computador em Tauri 2, reusando os componentes do painel
supabase/*.sql          schema, RLS, seed e realtime, aplicados por script
firmware/luz-rgb/       fita WS2812B: cor, brilho e efeitos, com Alexa e MQTT
firmware/cafeteira/     cafeteira no segundo ESP32, mesmo desenho do relé
firmware/diagnostico-rele/  varre os GPIOs para achar o pino do relé
firmware/diagnostico-fita/  varre os GPIOs para achar o pino de dados da fita
firmware/luz-completo/  relé com Alexa + MQTT + telemetria
firmware/luz-sinric/    relé só com Alexa, sem painel
firmware/luz-alexa/     relé só na rede local, emula Philips Hue, sem nuvem
scripts/                setup, wifi, compilar, gravar, monitor, boot, sinric, supabase
docs/hardware.md        fiação, dimensionamento da fonte e cuidados
docs/alexa.md           os três caminhos para ligar a Alexa, com prós e contras
docs/mqtt.md            o broker na VPS: usuários, ACL, TLS e como voltar atrás
docs/trocar-conta-sinric.md  roteiro para migrar de conta do Sinric Pro e da Amazon
hardware/caixa/          caixa impressa em 3D: OpenSCAD, STL prontos e o gerador que confere a malha
firmware/integracoes/   aparelhos para as placas que ainda vão chegar, com a base compartilhada
```

---

## 💻 Como rodar

### Firmware

```bash
./scripts/setup.sh                 # arduino-cli, cores esp32 e renesas_uno, bibliotecas, pyserial
./scripts/wifi.sh                  # grava SSID e senha nos arquivos de secrets
./scripts/gravar.sh completo       # relé
./scripts/gravar.sh rgb            # fita WS2812B endereçável
./scripts/gravar.sh cafeteira      # a segunda placa
./scripts/gravar.sh r4             # Arduino UNO R4 WiFi (só por cabo)
./scripts/gravar.sh completo ota 192.168.0.50   # pela rede, sem cabo
python3 scripts/boot.py            # reseta a placa e mostra o boot com tempos
node scripts/testar-rele.mjs       # alterna o relé para você ouvir o clique
```

As integrações que ainda esperam a placa usam o mesmo script:

```bash
./scripts/gravar.sh temperatura    # DHT22
./scripts/gravar.sh presenca       # PIR
./scripts/gravar.sh fechadura      # trava elétrica
./scripts/gravar.sh tomada         # relé + PZEM-004T
./scripts/gravar.sh ar             # ar-condicionado por infravermelho
./scripts/gravar.sh ar-descobrir   # bancada: descobre o protocolo do controle
./scripts/gravar.sh camera         # ESP32-CAM, outro perfil de placa
```

Com duas placas ligadas ao mesmo computador, o script se recusa a adivinhar qual
é. Diga a porta:

```bash
ls /dev/cu.usbserial-*
PORTA=/dev/cu.usbserial-10 ./scripts/gravar.sh cafeteira
```

Depois de trocar de firmware, ajuste o tipo de saída em **Ajustes** no painel.
É isso que decide se aparecem os controles de cor e qual pinagem a página de
ligação mostra.

Boot esperado:

```
[  0.81s] === Fita de LED: Alexa + MQTT + Supabase ===
[  1.42s] Conectando em "sua-rede"..
[  1.42s] IP: 192.168.1.105
[  4.08s] [supabase] telemetria enviada, HTTP 200
[  6.72s] [mqtt] conectado
[  6.72s] [sinric] conectado a nuvem
```

Se a gravação travar em `Connecting....`, segure o botão **BOOT** da placa até a
barra de progresso andar.

### Painel

```bash
cd web
npm install
cp .env.example .env.local     # e preencha
npm run dev
```

---

## 🧩 O que o painel faz

| Rota | Conteúdo |
|---|---|
| `/` | landing com a explicação do projeto e o resumo da ligação |
| `/entrar`, `/cadastrar` | autenticação por e-mail e senha |
| `/painel` | controle ao vivo, métricas e quatro gráficos |
| `/agenda` | agendamentos por horário e cenas salvas |
| `/dispositivos` | cadastro e configuração: Wi-Fi, Sinric, broker, GPIO e gerador do secrets.h |
| `/alexa` | frases de voz que a Alexa entende e diagnóstico |
| `/hardware` | guia completo: foto real, materiais, passo a passo, pinagem e diagnóstico |
| `/historico` | comandos com a origem de cada um, e eventos do firmware |
| `/configuracoes` | credenciais do firmware e configuração do broker |

### API

| Método | Rota | Autenticação |
|---|---|---|
| POST | `/api/comando` | cookie do navegador ou `Authorization: Bearer <jwt>` |
| GET | `/api/dispositivos` | cookie do navegador ou Bearer |
| POST | `/api/telemetria` | `device_token` do firmware |
| POST | `/api/automacao` | segredo compartilhado, usado pelo cron do banco |

O painel web manda a sessão em cookie; o app móvel manda o mesmo JWT no header.
Nos dois casos o cliente roda sob RLS como o usuário logado.

```bash
curl -X POST http://localhost:3000/api/telemetria \
  -H "Content-Type: application/json" \
  -d '{"token":"SEU_DEVICE_TOKEN","ligado":false,"rssi":-52,"heap":210000}'
```

---

## 💾 Banco

Aplicado pela Management API, sem precisar abrir o painel do Supabase:

```bash
./scripts/supabase.sh aplicar        # roda supabase/*.sql em ordem
./scripts/supabase.sh tabelas
./scripts/supabase.sh sql "select * from devices"
```

Seis tabelas com RLS por usuário: `profiles`, `devices`, `device_pins`,
`commands`, `telemetry` e `events`. Realtime habilitado em quatro delas.

O firmware não carrega a chave de serviço. Ele se identifica pelo
`device_token` e escreve através das funções `registrar_telemetria` e
`registrar_evento`, que são `security definer`. Um token vazado mexe em um
dispositivo, não na base inteira.

---

## ⌨ Caminho do comando

Quem publica no broker é sempre o servidor. A senha do MQTT viraria parte do
bundle se o navegador publicasse direto, e bundle é público mesmo em rota
protegida. Então painel e app chamam `/api/comando`, que publica com a
credencial guardada nas variáveis de ambiente da Vercel.

A volta é o Realtime do Supabase, que roda sobre o JWT do próprio usuário e
respeita as mesmas policies de RLS. O firmware avisa o banco em até 2,5 s depois
de cada mudança, além do ciclo normal de um minuto.

Medido em produção: a API responde em cerca de 0,7 s e a confirmação chega em
1,6 s. Como esperar mesmo 1,6 s deixa o botão com cara de travado, a interface
aplica a intenção na hora e a substitui quando a confirmação chega. Se nada
chegar em 12 s, o estado volta ao real e aparece um aviso, em vez de a tela
continuar mostrando algo que não aconteceu.

Em desenvolvimento, definir `NEXT_PUBLIC_MQTT_URL` no `.env.local` religa o MQTT
direto do navegador: latência menor e útil para depurar o firmware. Essa
variável não existe em produção, de propósito.

O estado é publicado com retain no broker, e a presença usa o Last Will: se a
placa cair sem se despedir, o broker publica `offline` no lugar dela.

---

## 🔒 Segurança

- `.env`, `web/.env.local` e os `secrets-*.h` estão no `.gitignore`.
- A chave `service_role` e o token `sbp_` ficam apenas no servidor. Nada de
  `NEXT_PUBLIC_` neles.
- RLS ativo em todas as tabelas, com policies por dono do dispositivo.
- O broker é o Mosquitto da VPS, com autenticação obrigatória e ACL por tópico.
  Detalhes em [docs/mqtt.md](docs/mqtt.md).
- Nenhuma credencial de MQTT vai para o bundle do painel nem do app. Auditado no
  build publicado: os chunks não contêm senha de broker, service_role nem token
  de gerenciamento.
- O usuário `iot_painel` existe para o modo de desenvolvimento e é limitado por
  ACL aos tópicos `estagio/#`, sem alcance ao Home Assistant.
- O tráfego do ESP32 até o broker é MQTT em texto claro na porta 1883, dentro da
  internet. Para uma fita de LED isso é aceitável; para algo que importe, use o
  listener TLS em 8883 com o certificado da VPS.

---

## 📌 Hardware

A pinagem completa fica em [docs/hardware.md](docs/hardware.md) e também dentro
do painel, em `/hardware`, lida do banco.

| Pino do ESP32 | Vai para | Função |
|---|---|---|
| GPIO26 | IN do módulo relé | aciona o relé |
| 5V (VIN) | VCC do módulo relé | alimenta a bobina |
| GND | GND do relé e da fonte | referência comum |
| COM do relé | positivo da fonte 12V | entrada de potência |
| NO do relé | positivo da fita | saída chaveada |

Use o contato **NO**, nunca o NC: assim a fita fica apagada se o ESP32 estiver
desligado ou reiniciando.

### Em que placas isto roda

O projeto nasceu de ESP32, e por muito tempo essa era a resposta inteira. Ela
deixou de ser: painel, aplicativo, broker e banco nunca souberam qual placa está
do outro lado, e quem sabia era a biblioteca comum do firmware. O que dependia
da placa, reiniciar, medir a RAM livre, ler o MAC, abrir a conexão TLS, foi
para `firmware/integracoes/biblioteca/AlexaIotBase/src/placas.h`, e placa nova é
um bloco novo lá.

| Placa | Estado | Painel e app | Voz sem ponte | Gravar pela rede |
|---|---|---|---|---|
| ESP32 (WROOM, DevKit) | em produção | sim | sim | sim |
| ESP32-CAM | compila, nunca gravada | sim | sim | sim |
| Arduino UNO R4 WiFi | gravada na placa | sim | não | não |
| ESP8266 | prevista, nunca compilada | sim | sim | sim |
| UNO R4 Minima, Uno, Nano, Mega | não tem rádio |, |, |, |

Os dois "não" do UNO R4 WiFi não são trabalho por fazer. A SinricPro, que leva a
voz direto ao firmware, declara suportar `esp8266`, `esp32` e `rp2040`; a
gravação pela rede é o `ArduinoOTA`, que vem no core do ESP. Em ambos falta do
lado da biblioteca de terceiros, não do lado desta placa, e o comando pelo
painel continua igual, porque esse caminho é MQTT.

O UNO R4 WiFi é dois chips: o sketch roda num Renesas RA4M1 (Cortex-M0+, 32 KB
de RAM) e o Wi-Fi é um ESP32-S3 ao lado. Na prática isso dá pinos de 5 V, que
ligam em módulo de relé sem conversor de nível, TLS validado de verdade, e uma
matriz de 12x8 LEDs na própria placa que o firmware usa como painel de estado.
Em troca, a RAM é dez vezes menor: o `Serial` dela não tem `printf`, e a base
usa `placaLog` com buffer de pilha por causa disso.

Ligação do relé de 5 V no UNO R4 WiFi:

| Pino do UNO R4 | Vai para |
|---|---|
| D7 | IN do módulo relé |
| 5V | VCC do módulo relé |
| GND | GND do relé e da fonte |

---

## 🚀 Publicação

O painel roda em <https://iot-fita-led.vercel.app>. O repositório é
`estevam5s/alexa-iot`, privado, e a Vercel está ligada a ele: **todo push na
branch `main` publica em produção automaticamente**.

```bash
git add -A
git commit -m "o que mudou"
git push
```

Branches diferentes de `main` geram deploy de prévia, com URL própria, sem
tocar em produção. Útil para experimentar sem risco.

As variáveis de ambiente vivem no projeto da Vercel, não no repositório. Só duas
são públicas: a URL do Supabase e a chave anon. `SUPABASE_SERVICE_ROLE_KEY`,
`MQTT_URL`, `MQTT_USER` e `MQTT_PASS` estão marcadas como encrypted e existem
apenas no servidor.

A raiz do projeto na Vercel aponta para `web/`, já que o repositório guarda o
painel, o aplicativo e o firmware juntos.

---

## 📌 Agenda e cenas

**Agendamentos** rodam no banco, com `pg_cron` a cada minuto. Valem com o
navegador fechado e o celular desligado. O horário é o de Brasília, convertido
na hora de comparar.

**Cenas** são combinações salvas de cor, brilho e efeito, aplicadas em um toque.
Elas não disparam sozinhas: para isso, crie um agendamento.

A entrega até a placa passa por `pg_net`: o cron chama `/api/automacao`, que
valida um segredo guardado em `public.config_automacao` e publica no broker. Sem
esse elo o banco ficaria coerente e a fita não mudaria, que é o pior dos mundos.

Verificado na bancada: um agendamento criado para dali a 100 segundos disparou
sozinho e a placa registrou `{"ligado":true,"cor":"#00ff88","brilho":55}` no
serial, sem nenhum navegador aberto.

---

## 📌 App móvel

Publicado como `@estevam5s/controle-iot`. Para atualizar sem passar pela loja:

```bash
cd App
CI=1 npx eas-cli update --branch production --environment production -m "o que mudou"
```

Gerar um APK instalável:

```bash
CI=1 npx eas-cli build --platform android --profile preview
```

As variáveis do app vivem no EAS, não no repositório. Só as `EXPO_PUBLIC_*`
entram no bundle, e nenhuma delas é segredo.

---

## 🎨 Marca

O logo vive em `logo.png`, na raiz. Os assets derivados foram gerados a partir
dele e ficam versionados:

| Arquivo | Uso |
|---|---|
| `web/src/app/favicon.ico` | aba do navegador, 16/32/48 px |
| `web/src/app/icon.png` | ícone de 512 px, PWA e navbar |
| `web/src/app/apple-icon.png` | atalho na tela de início do iOS |
| `web/src/app/opengraph-image.png` | prévia ao compartilhar o link |
| `App/assets/icon.png` | ícone do app |
| `App/assets/adaptive-icon.png` | ícone adaptativo do Android |
| `App/assets/splash-icon.png` | tela de abertura |

Duas decisões que valem registro. O favicon usa um recorte fechado na casa com
o anel da Alexa: o logo inteiro vira um borrão azul em 16 px. E a marca aparece
sempre dentro de um quadrado preto próprio, porque é neon sobre preto e sumiria
no tema claro.

---

## 🔑 Configurando sem editar arquivo

Rede Wi-Fi, credenciais do Sinric e endereço do broker mudam com o tempo. Em
**Dispositivos** dá para editar tudo isso pelo painel ou pelo app, e o botão
`secrets.h` monta o arquivo pronto para colar em `firmware/`. Isso evita erro de
digitação e garante que o namespace MQTT e o token batem com o cadastro.

O que fica no banco é a configuração desejada; a placa continua com a cópia
gravada nela. Depois de mudar algo, gere o arquivo e regrave.

---

## 📌 Entrega dos agendamentos

O caminho normal é push: o cron do banco chama a API, que publica no broker. Só
que MQTT não garante entrega, e uma assinatura caída sem a placa perceber faz a
mensagem sumir em silêncio. Foi o que aconteceu num teste real: o `pg_net`
registrou HTTP 200, o broker aceitou a publicação, e mesmo assim a fita não
mudou.

Por isso existe uma segunda camada, por pull: junto de cada telemetria o
firmware pergunta se ficou algum comando de automação para trás e aplica o mais
recente. A rota `/api/automacao` marca o comando como aplicado quando o push dá
certo, então o pull não repete o que já foi entregue.

Comandos com mais de dez minutos são descartados: ninguém quer a luz acendendo
sozinha porque um agendamento antigo ficou pendurado na fila.

---

## 🩹 Quando a fita não acende

![Três fios, três destinos diferentes](docs/img/ligacao-fita-3-fios.png)

A confusão mais comum é tratar energia e dado como a mesma coisa. A fita precisa
das duas, e elas vêm de lugares diferentes: os 12V da fonte, o dado do ESP32. O
ESP32 não tem 12V para dar e nunca vai ter, sem a fonte, nenhuma cor acende.

O vermelho da fita **nunca** encosta no ESP32. O único fio que os dois
compartilham é o terra, e compartilhar o terra não é detalhe: o dado é uma
tensão, e tensão só existe comparada com alguma coisa. Sem terra em comum, a
fita recebe sinal sem referência e ignora tudo.

Duas causas já aconteceram neste projeto, e nenhuma das duas dá erro em lugar
nenhum, é o que torna as duas difíceis.

**A placa estava com o firmware do relé.** O `luz-completo` liga e desliga um
GPIO; ele nunca emite dados de WS2811. Com ele gravado, nenhuma fiação faz a
fita responder. O jeito de conferir é o banner no boot:

```
=== Fita de LED: Alexa + MQTT + Supabase ===   -> relé,  errado para a fita
=== Fita endereçável: cor, brilho e efeitos ===  -> certo
```

```bash
python3 scripts/boot.py     # reseta e mostra o banner
./scripts/gravar.sh rgb     # grava o certo
```

**A FastLED estava no driver errado.** A versão está presa em 3.7.8 no
`setup.sh`, e a versão importa. Da 3.9 em diante ela decide se pode usar a RMT
do ESP32 assim:

```c
#define FASTLED_ESP32_HAS_RMT SOC_RMT_SUPPORTED
```

`SOC_RMT_SUPPORTED` nasceu no ESP-IDF 5. No core 2.0.17 o `soc_caps.h` tem
`SOC_RMT_GROUPS`, `SOC_RMT_CHANNELS_PER_GROUP` e mais uma dúzia de irmãos, mas
não esse. Num `#if`, macro que não existe vale zero: a FastLED conclui que a
placa não tem RMT e cai num controlador que gera os pulsos batendo o pino na
unha. WS2811 lê cada bit pelo tempo que a linha fica alta, em centenas de
nanossegundos, e um laço em C interrompido pelo Wi-Fi não segura isso, a fita
fica apagada e o firmware acha que escreveu. Escreveu mesmo; ninguém do outro
lado entendeu.

O aviso aparece no boot, e é só ele:

```
WARN: Using GENERIC fallback clockless controller - platform-specific driver not available!
```

Definir a macro na mão destrava a detecção, mas aí aparece o motivo real de ela
estar quebrada: o driver RMT4 da 3.10 não compila, referencia
`ChannelEngineRMT4::create()`, que não existe. Esse caminho apodreceu porque o
IDF 4 saiu de suporte. Subir a FastLED só vale junto com o core 3.x, que usa
RMT5.

### Descobrir em que pino o dado está

```bash
./scripts/gravar.sh diagnostico-fita
./scripts/monitor.sh
```

Registra a fita em 17 GPIOs e acende um de cada vez, dois segundos e meio cada,
anunciando no serial qual está ativo. Você olha para a fita; quando ela acender,
o pino escrito na tela é onde o fio realmente está. Não usa Wi-Fi, MQTT nem
banco: se acender aqui, o problema estava na configuração; se não acender em
nenhum pino, o problema é físico.

A cor é branco de propósito, branco é os três canais no máximo, então independe
da ordem de cores. A segunda rodada acende só três pixels: se a fita reagir nela
e ficar apagada na primeira, o dado chega e o que falta é corrente.

Terminado, volte para o firmware de verdade com `./scripts/gravar.sh rgb`.

### Testar sem depender do painel

```bash
node scripts/testar-fita.mjs
```

Publica vermelho, verde, azul, arco-íris e branco pleno, três segundos cada. A
ordem é proposital: as cores puras revelam ordem de cores trocada (se o painel
manda vermelho e sai azul, é `ORDEM_CORES` no `luz-rgb.ino`), e o branco no fim
é o teste de fonte, porque é o estado que mais puxa corrente.

Se a sequência rodar até o fim e a fita continuar apagada, o que falta está no
fio ou na fonte:

| Sintoma | Onde olhar |
|---|---|
| nada acende | os 12V da fita, e o terra comum entre fonte e ESP32 |
| acende na cor errada | `ORDEM_CORES` no `luz-rgb.ino`: BRG, RGB ou GRB |
| só os primeiros LEDs | fonte fraca, ou `NUM_LEDS` menor que a fita |
| pisca no branco | fonte no limite; baixe `LIMITE_MILIAMPERES` |

O terra comum é o esquecimento mais comum: o dado do ESP32 só faz sentido para a
fita se os dois compartilharem o GND. Só o fio de dados não basta.

---

## 🩹 Quando o relé não aciona

O módulo tem três pinos: **IN, GND e VCC**. Os três precisam estar ligados. LED
aceso significa apenas que VCC e GND estão bons; se o IN estiver solto, o relé
nunca comuta e nada no software resolve.

Para descobrir onde o fio de sinal está de fato:

```bash
./scripts/gravar.sh diagnostico
python3 scripts/boot.py
```

O firmware varre os GPIOs seguros um a um, anunciando cada um no serial e
alternando o nível. Quando o relé clicar, o pino anunciado é onde o fio está, e
o texto diz se ele aciona em nível alto ou baixo.

---

## 📌 Vários aparelhos

O projeto controla mais de um ESP32 ao mesmo tempo. Cada aparelho tem namespace
MQTT próprio, token próprio e device próprio na Alexa; o painel troca entre eles
por um seletor, e a agenda, o histórico e a telemetria são separados.

Hoje estão cadastrados a **Fita de LED** e a **Cafeteira**. A conta gratuita do
Sinric Pro permite três aparelhos com voz.

---

## 📌 Aparelhos com firmware pronto

Seis integrações já têm código escrito, compilando e gravável por um comando ,
só falta comprar a placa. Elas vivem em `firmware/integracoes/`, cada uma na
própria pasta, e **nenhuma altera o firmware que já está gravado** na fita e na
cafeteira.

| Pasta | Aparelho | Placa | Componente | Alexa |
|---|---|---|---|---|
| `sensor-temperatura` | temperatura e umidade | ESP32 ou ESP8266 | DHT22 | Temperature Sensor |
| `sensor-presenca` | presença | ESP32 ou ESP8266 | HC-SR501 ou RCWL-0516 | Motion Sensor |
| `fechadura` | fechadura elétrica | ESP32 ou ESP8266 | solenoide 12V por relé | Lock |
| `tomada-medida` | tomada medindo consumo | ESP32 | relé + PZEM-004T v3 | Switch + Power Sensor |
| `ar-condicionado` | ar-condicionado | ESP32 ou ESP8266 | LED infravermelho | Window AC Unit |
| `camera` | câmera | ESP32-CAM | OV2640 embutido | Camera |

Existe ainda `ar-descobrir`, que não controla nada: é um sketch de bancada que
lê o controle remoto original e imprime o nome do protocolo do seu aparelho,
para colocar no sketch do ar-condicionado.

### A parte que não se repete

Wi-Fi com reconexão, MQTT com *last will*, telemetria no Supabase e gravação
pela rede são iguais em todo aparelho do projeto. Isso virou a biblioteca
`firmware/integracoes/biblioteca/AlexaIotBase`, e cada sketch implementa só duas
funções, o que fazer com um comando que chegou e o que acrescentar à telemetria
, ficando com umas quarenta linhas próprias.

Ela é header-only de propósito: assim enxerga o `secrets.h` do sketch, que é
justamente o arquivo que não vai para o repositório.

### O que foi verificado e o que não foi

Os sete sketches compilam sem aviso para `esp32:esp32:esp32` com o core 2.0.17,
C++17 e `min_spiffs` (a câmera usa o perfil `esp32cam`). O maior é o
ar-condicionado, com 1,09 MB, 55% da partição.

**Nada foi testado em hardware**, porque as placas ainda não foram compradas.
Compilar prova que o código está correto para o compilador, não que o fio está
no pino certo.

**Nada foi compilado para ESP8266**: o core não está instalado nesta máquina. A
base trata as diferenças (`ESP8266WiFi.h`, `WiFi.hostname`, `SoftwareSerial` no
PZEM), mas isso é cuidado de escrita, não verificação.

Arduino Uno, Nano e Mega não servem: não têm rede, e a base inteira depende
disso. O `#error` no topo da biblioteca avisa em vez de deixar o erro aparecer
mais tarde e confuso.

### Antes do primeiro fio

Duas dessas integrações merecem leitura antes da chave de fenda. A **tomada com
medição** mexe com 127 ou 220 V, e o transformador de corrente do PZEM abraça o
fio de fase em vez de cortá-lo. A **fechadura** tem consequência de falha
diferente do resto: um comando perdido numa luz é irrelevante, numa porta não ,
mantenha a fechadura mecânica funcionando, porque falta de luz é o caso normal e
não a exceção. O cabeçalho de cada sketch traz a lista completa.

---

## 📌 Reconhecer a placa conectada

Em **Dispositivos** existe um cartão que diz qual placa está espetada no
computador. Nenhum ESP32 aparece como "ESP32": o que o sistema enxerga é o
conversor USB-serial soldado nela, e são poucos modelos, CH340, CH9102, CP2102,
FT232 ou o USB nativo da Espressif. Do par VID/PID sai o chip, o palpite de qual
placa é, o driver que o sistema pode pedir e a porta a passar para o script.

As três plataformas resolvem isso de forma diferente, e a diferença está dita na
tela:

- **Aplicativo de computador**: o lado Rust lista as portas e os nomes de rede
  direto do sistema, sem pedir nada, e revarre a cada dois segundos. Espetar o
  cabo faz a placa aparecer sozinha.
- **Painel no navegador**: a Web Serial exige que você escolha a porta num
  diálogo, uma vez. Isso não é limitação a contornar, sem esse passo, qualquer
  página aberta saberia o que está espetado na sua USB. Funciona em Chrome, Edge
  e Opera; Firefox e Safari não implementam.
- **Celular**: não tem. No iOS não existe serial para aplicativo comum e no
  Android o USB host não passa pelo Expo Go. O que a tela mostra é o que o
  celular sabe de verdade e sabe bem: em que rede a placa entrou, com que IP e
  com que sinal, que responde de qualquer lugar, e é a pergunta real na maioria
  das vezes.

### As redes salvas, e o que não é lido

O aplicativo de computador lista os **nomes** das redes Wi-Fi que a máquina já
conhece (`networksetup` no macOS, `netsh wlan` no Windows, `nmcli` no Linux), com
a rede atual em primeiro. Clicar numa delas abre o cadastro com o SSID
preenchido: errar o nome da rede é o motivo mais comum de a placa sumir depois
de uma troca de configuração.

**As senhas não são lidas.** Elas estão no chaveiro do sistema e existe comando
para tirá-las de lá; nenhum é usado. Senha salva pertence a quem digitou, e um
aplicativo que a lê sozinho é um aplicativo que a exfiltra sozinho. A senha
continua indo pelas suas mãos, no campo logo abaixo.

---

## 🔑 Configurar sem cabo

Depois da primeira gravação, mudanças de rede, credenciais e broker chegam
sozinhas na placa. Você edita em **Dispositivos** e a placa aplica em até um
minuto, reiniciando por conta própria.

Como funciona: cada alteração nos campos que o firmware usa incrementa uma
versão no banco. A placa pergunta essa versão junto da telemetria e, quando
muda, baixa a configuração inteira, grava na memória não volátil e reinicia. Ao
subir de novo, confirma para o banco qual versão está rodando, e o painel mostra
isso no cartão do aparelho.

O `secrets.h` continua existindo como padrão de fábrica: é o que vale no
primeiro boot de uma placa nova e para onde ela volta se algo der errado.

### O que protege contra ficar sem acesso

Uma rede Wi-Fi errada salva no painel deixaria a placa órfã: sem rede, ela não
buscaria a correção. Por isso o Wi-Fi novo entra em teste e só vira definitivo
depois de conectar de fato. Se falhar, a placa volta sozinha para a última rede
que funcionou e marca a configuração como recusada, em vez de tentar de novo em
laço.

Isso não é teoria: aconteceu num teste real. A senha estava nula no banco, o
firmware a tratou como vazia, a conexão falhou por trinta segundos e o retorno
automático devolveu a placa à rede boa. O bug foi corrigido, campo vazio agora
significa "não informado", nunca "apagar", e a rede de segurança provou que
funciona.

### O que ainda precisa de cabo

| Mudança | Precisa de cabo |
|---|---|
| Cor, brilho, efeito | não, é instantâneo pelo MQTT |
| Wi-Fi, Sinric, broker, GPIO, número de LEDs | não, chega em até um minuto |
| Firmware novo, com código diferente | não, se a placa estiver ligada e na mesma rede |
| Trocar entre firmwares diferentes | sim, uma vez |
| Placa nova, primeira gravação | sim |

Para atualizar o código pela rede, sem cabo, o script grava por OTA. O IP
aparece no painel, no cartão do aparelho:

```bash
./scripts/gravar.sh completo ota 192.168.0.50
./scripts/gravar.sh rgb ota 192.168.1.111
./scripts/gravar.sh cafeteira ota 192.168.1.120
```

Ele compila e envia com o `espota.py` do core, lendo a senha do OTA do próprio
`.ino` para não haver duas cópias do valor. Quem recebe é o firmware que já está
rodando, então uma placa travada ou fora da rede só aceita cabo.

O painel monta esse comando pronto para cada aparelho, em **Ligação → Mudei a
configuração: preciso regravar a placa?**

---

## 🚀 Repositório e deploy

O código vive em `estevam5s/alexa-iot`, privado. A Vercel está ligada a esse
repositório: **todo push na `main` publica em produção**, e qualquer outra
branch gera apenas uma prévia com URL própria.

```bash
git add -A
git commit -m "o que mudou"
git push          # a Vercel constrói e publica sozinha
```

O aplicativo continua com ciclo próprio, porque o Expo não passa pela Vercel:

```bash
cd App
npm run publicar                                   # canal production
CI=1 npx eas-cli update --branch preview --environment preview -m "..."
```

### O que nunca entra no repositório

Senhas de Wi-Fi, credenciais do Sinric, senha do broker, chave `service_role`,
tokens de gerenciamento e a arte original. Os arquivos `.example` ao lado
mostram o formato esperado, sem os valores.

Como o secret scanning do GitHub só existe em plano Enterprise para repositório
privado, há uma verificação local instalada como hook de pre-commit:

```bash
./scripts/verificar-segredos.sh                    # à mão, quando quiser
ln -sf ../../scripts/verificar-segredos.sh .git/hooks/pre-commit   # já instalado
```

Ela procura formatos de credencial, não valores específicos: um segredo
rotacionado continuaria sendo detectado. Se acusar falso positivo, ajuste o
padrão no próprio script.

---

## ❓ Perguntas frequentes

**Preciso de uma Alexa?**
Só para a voz. O painel e o aplicativo controlam os aparelhos sem ela.

**Funciona com outro ESP32?**
O firmware foi feito para a placa citada em **Hardware**; em outra, confira os pinos.

---

## 📄 Licença

Sem arquivo de licença neste repositório: até que uma seja incluída, valem os direitos do autor. Fale com [Estevam Souza](https://www.estevamsouza.com.br/contact) antes de reutilizar.

---

<div align="center">

Feito por [Estevam Souza](https://www.estevamsouza.com.br)

</div>
