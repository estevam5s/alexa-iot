# Infravermelho, admin e `iniciar.sh`: resumo da sessão de 12/11/2026

Tudo o que foi analisado, construído, verificado e decidido nesta sessão, num
lugar só. O detalhe técnico da integração está em
[`controle-infravermelho.md`](controle-infravermelho.md); este arquivo é o
panorama.

**Estado em uma frase:** a integração com o controle de infravermelho está
escrita e a tela abre no painel local, mas nunca falou com um aparelho de
verdade. Nada foi commitado nem publicado.

---

## 1. Admin do sistema

- O admin é `contato@estevamsouza.com.br`. A conta já existia, é a única com
  `profiles.admin = true` e é a dona dos quatro aparelhos (fita, cafeteira,
  ar-condicionado, cortina).
- A outra conta cadastrada (`estevams186@gmail.com`) não é admin.
- Como a conta já existia, não foi criada outra: a senha dela foi redefinida em
  produção para a que o dono informou, e o login foi confirmado no painel.
- A senha não está escrita neste arquivo de propósito. Ela foi digitada em texto
  puro na conversa; se isso incomodar, troque em `/configuracoes`.

O conceito de admin vem da migração `22-contas-e-envio.sql` (coluna em
`profiles` e função `eh_admin()`).

---

## 2. O aparelho: análise de `controle-remoto-infra.json`

Controle universal de infravermelho NovaDigital SRW-004, fabricado pela Tuya.

| Item | Valor |
|---|---|
| Alimentação | 5 V / 1 A por Micro-USB, sem bateria |
| Wi-Fi | só 2,4 GHz (802.11 b/g/n); não entra em 5 GHz |
| Infravermelho | portadora de 38 kHz, 360° na horizontal, até 10 m |
| Rádio 433 MHz | não tem |
| Aprende códigos | sim, pelo modo DIY do aplicativo |
| Pareamento | segurar o botão de 5 a 7 s até o LED azul piscar rápido |
| Aplicativos | Smart Life, Tuya Smart, NovaDigital |
| Voz | Alexa e Google pela skill Smart Life; Siri só por Atalhos |

O que isso significa para o projeto:

- **O firmware é fechado.** Ele não roda a `AlexaIotBase` e não conecta no
  broker MQTT do projeto. Só conversa com a nuvem da Tuya.
- **Sem 433 MHz**, portão e ventilador de teto com controle de rádio ficam de
  fora.
- **Só infravermelho com visada.** Não atravessa parede: o aparelho fica no
  mesmo cômodo do equipamento, ligado na USB o tempo todo.
- **A voz não passa pelo painel.** Vincula-se a skill Smart Life dentro da
  Alexa, e ela fala direto com a Tuya.

### O anúncio analisado

O produto do anúncio (Controle Remoto Inteligente Novadigital Universal
Infravermelho IR Wifi Tuya Smart Life, cerca de R$ 40) bate com a ficha: marca,
Tuya/Smart Life, 38 kHz, 10 m, só 2,4 GHz, função de aprendizagem.

- O anúncio **não mostra o código do modelo** (SRW-004). Vale confirmar na
  descrição ou com o vendedor.
- A rede que as placas usam (`Pedacinhodoceu2.4g`) é de 2,4 GHz, então ele
  entra nela.

---

## 3. Como ele entra no projeto

```
painel -> /api/infravermelho (servidor) -> nuvem da Tuya -> SRW-004 -> TV, ar, som
```

Ele já funciona como ponte: o painel manda, o aparelho emite, o equipamento
obedece. A diferença para os outros aparelhos é o meio do caminho, que passa
pela Tuya em vez do broker.

### Os três caminhos possíveis

| Caminho | O que exige | Situação |
|---|---|---|
| Pela nuvem da Tuya | só as credenciais do site da Tuya | código pronto, falta testar com o aparelho |
| Trocar o firmware dele (OpenBeken ou Tasmota) | abrir o aparelho, em geral soldar fios; depende do chip interno, que só se descobre abrindo | não feito; pode inutilizar o aparelho |
| Ponte com um ESP32 próprio | LED infravermelho, transistor 2N2222 e dois resistores | sketch `controle-universal` existe e compila, nunca rodou em placa |

**Recomendação:** começar pelo primeiro. É o único que não exige abrir nada.

- Trocar o firmware faria o aparelho conectar no broker do projeto, mas com o
  formato de mensagens do firmware novo, não o do projeto. Ainda precisaria de
  adaptação no painel. Só vale se a dependência da Tuya virar problema real.
- O ESP32 próprio é a ponte "do projeto": mesmo broker, mesmo banco, aparece em
  `/dispositivos`. Mas é montagem na protoboard, e as teclas são capturadas uma
  a uma do controle original (`ar-descobrir`).
- Controle local sem nuvem (LocalTuya, citado no JSON) não serve aqui: exige uma
  máquina na mesma rede do aparelho, e o painel roda na Vercel.

---

## 4. O que foi construído

| Arquivo | O que faz |
|---|---|
| `web/src/lib/tuya.ts` | assina e chama a API da Tuya. Só servidor |
| `web/src/lib/infravermelho.ts` | ficha, roteiro de preparo, contrato rota/tela |
| `web/src/app/api/infravermelho/route.ts` | GET estado e teclas, POST comando. Só admin |
| `web/src/components/infravermelho.tsx` | a tela, usada pelo painel e pelo desktop |
| `web/src/app/(painel)/infravermelho/page.tsx` | a rota `/infravermelho` |
| `iniciar.sh` | sobe o sistema na máquina |
| `docs/controle-infravermelho.md` | documentação técnica da integração |

Arquivos existentes alterados:

- `web/src/lib/navegacao.ts`: item "Infravermelho" no grupo Controle, só admin.
- `desktop/src/app.tsx`: a mesma tela ligada no aplicativo de computador.
- `scripts/sessao-de-teste.sh`: `/infravermelho` entrou na lista de rotas.
- `web/.env.example`: as quatro variáveis `TUYA_*` (o arquivo é ignorado pelo
  git de `web/`, então não aparece no `git status`).
- `AGENTS.md`: rotas, bibliotecas e duas seções novas na §11.

### A tela `/infravermelho`

- **Sem credenciais:** selo "aguardando o aparelho", o roteiro de preparo em
  seis passos e a ficha do aparelho. É o estado atual, e é o correto.
- **Com credenciais:** os controles criados no Smart Life, as teclas de cada um
  e, para ar-condicionado, liga/desliga, temperatura, modo e vento.
- Os botões são pulsos, não estados. O infravermelho é de mão única: a Tuya
  confirma que o aparelho emitiu, não que a TV obedeceu.

### Por que só admin

As credenciais ficam no servidor e valem para um aparelho só, o do dono. Sem a
checagem, qualquer conta cadastrada comandaria a TV dele.

---

## 5. O que foi verificado, e o que não foi

Verificado:

- `./scripts/conferir.sh` passou inteiro: tipos dos três lados, espelho,
  segredos, arquivos de trava e build do painel.
- A rota responde 401 sem sessão e 400 para comando inválido.
- Como admin, a rota devolve o estado "não configurado" e a tela abre no
  navegador com o roteiro e a ficha.
- O pedido assinado chega à Tuya de verdade: com credencial falsa ela respondeu
  `2009 clientId is invalid`, e a mensagem aparece traduzida na tela.
- `./iniciar.sh` no modo padrão sobe o painel.

Não verificado:

- Tudo que depende de credencial real: assinatura aceita, lista de controles,
  lista de teclas, envio de tecla, comando de ar-condicionado, códigos DIY. Os
  caminhos e formatos vêm da documentação da Tuya. Se uma lista vier vazia com o
  aparelho configurado, desconfie dos nomes de campo em `lib/tuya.ts` antes de
  desconfiar da conta.
- O 403 para quem não é admin.
- Os modos `producao`, `desktop` e `app` do `iniciar.sh`.
- Os termos atuais do plano de teste gratuito da Tuya (prazo e renovação).

---

## 6. Como rodar o sistema

A raiz do repositório não tem `package.json`: `npm run start` ali falha com
`ENOENT`. O painel mora em `web/`. Use o script, a partir da raiz:

```bash
./iniciar.sh                    # painel em desenvolvimento, porta 3000
PORTA=3782 ./iniciar.sh         # outra porta (a variável é PORTA, não PORT)
./iniciar.sh producao           # painel compilado, como a Vercel serve
./iniciar.sh desktop            # aplicativo de computador (Tauri)
./iniciar.sh app                # aplicativo de celular (Expo)
./iniciar.sh estado             # placas, contas, git, produção
```

O painel local fala com o mesmo banco e o mesmo broker de produção: o que for
clicado ali comanda os aparelhos de verdade.

O firmware fica fora do script de propósito. Gravar placa é
`./scripts/gravar.sh`.

---

## 7. No dia em que o aparelho chegar

1. Ligar na USB, segurar o botão de 5 a 7 s até o LED azul piscar rápido e
   adicionar no **Smart Life**, com o celular no Wi-Fi de 2,4 GHz.
2. No aplicativo, criar um controle para cada equipamento. Fora da lista de
   marcas, usar o modo DIY e ensinar as teclas.
3. Em <https://iot.tuya.com>, criar um projeto de nuvem no centro de dados
   **Western America** (contas do Brasil).
4. Em Service API, ativar **IoT Core** e **IR Control Hub Open Service**.
5. Em Devices > Link App Account, ler o QR Code com o Smart Life. O aparelho
   aparece com um Device ID.
6. Preencher em `web/.env.local`, e depois nas variáveis da Vercel:

   ```
   TUYA_CLIENT_ID=      Access ID do projeto
   TUYA_CLIENT_SECRET=  Access Secret do projeto
   TUYA_DEVICE_ID=      Device ID do aparelho
   TUYA_REGIAO=us
   ```

   Nunca com `NEXT_PUBLIC_` na frente: o secret assina os pedidos e daria a
   conta inteira do Smart Life.
7. `./iniciar.sh`, abrir `/infravermelho` e apertar uma tecla olhando para o
   equipamento. É esse teste que promove o código de "compila" para "funciona".

Se der erro, a tela mostra o código da Tuya. Os mais prováveis: centro de dados
errado, API não assinada, conta do aplicativo não vinculada.

Se o plano da API vencer, o painel para de comandar; o aplicativo e a Alexa
continuam.

---

## 8. Pendências

- **Histórico e agenda.** O aparelho não aparece em `/dispositivos`,
  `/historico` nem `/agenda`, porque essas telas supõem aparelho em `devices` e
  no broker. Dá para registrar os comandos no histórico e fazer a agenda
  dispará-los pelo servidor, sem trocar firmware. Exige uma migração no banco,
  e ficou aguardando confirmação do dono.
- **Aplicativo de celular.** A rota aceita o token do app, mas a tela não foi
  feita no Expo.
- **Desktop.** A lateral do aplicativo de computador não filtra itens de admin,
  então "Infravermelho" aparece para qualquer conta; quem não é admin vê o aviso
  de página de administrador. `/contas` já tinha o mesmo comportamento.
- **Token do Supabase vencido.** O `SUPABASE_ACCESS_TOKEN` do `.env` responde
  "Invalid access token": `scripts/supabase.sh` não roda até gerar outro em
  <https://supabase.com/dashboard/account/tokens>.
- **`codigos-firmware.ts` regenerado.** O build reescreveu o arquivo (web e App)
  com cerca de 500 linhas novas que não vêm desta tarefa. Revisar antes de
  commitar.
- **Arquivo `.md` solto na raiz.** Criado às 21:16 com o texto de uma resposta
  da conversa colado dentro. Apagar com `rm .md` antes de commitar, se foi sem
  querer.
- **Nada commitado.** As mudanças estão só no disco.

---

## 9. O disco exFAT e os arquivos `._`

Esta cópia do repositório mora num volume exFAT. Nele o macOS cria um `._nome`
ao lado de cada arquivo que tenha atributos estendidos.

- Foram removidos 129.398 desses arquivos do projeto inteiro. Antes de apagar,
  conferiu-se que todos eram metadados do macOS e que nenhum estava versionado.
- **Eles voltam sozinhos** conforme o sistema grava arquivos.
- O cache do Turbopack quebra ao encontrá-los em `web/.next`, com
  `Failed to open database: invalid digit found in string`. O `iniciar.sh`
  limpa `web/.next` a cada subida; quem rodar `next dev` direto neste disco vai
  ver o erro.

Para limpar de novo, a partir da raiz:

```bash
find . -name '._*' -type f -delete
```
