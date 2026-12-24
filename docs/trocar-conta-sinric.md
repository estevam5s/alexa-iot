# Trocar de conta do Sinric Pro (e de conta da Amazon)

> **Atualizado em 18/08/2026.** Cobre agora a troca de **rede Wi-Fi** também, e
> existe um script que conduz as duas: `./scripts/trocar-rede-e-conta.sh`.

Três caminhos, do mais rápido ao mais conversado:

1. **Script** — `./scripts/trocar-rede-e-conta.sh`. Pergunta o que trocar, grava
   e fica olhando até a placa confirmar. É o caminho normal.
2. **Painel** — a rota `/dispositivos` faz o mesmo pela tela.
3. **Claude** — abra uma conversa na raiz do projeto e cole o prompt da seção 2,
   para quando algo sair do previsto e você quiser alguém investigando junto.

### Uma correção importante

Até 17/08/2026 este arquivo afirmava que "o firmware não precisa ser regravado",
e **isso era falso**. O `config-remota.h` existia inteiro mas nunca foi incluído
no `luz-rgb.ino`: a placa da fita jamais chamou `buscar_config`. Era código
morto, e a promessa aqui não tinha quem a cumprisse.

Passou a ser verdade quando o arquivo foi ligado ao sketch e a placa foi
regravada pelo cabo. Verificado em produção: a placa migrou sozinha da versão 0
para a 5 e depois para a 6, sem cabo, em menos de um minuto cada.

---

## 1. O que muda, e o que não muda

Trocar de conta do Sinric Pro afeta **três valores por aparelho**:

| Valor | Onde vive hoje | Escopo |
|---|---|---|
| **App Key** | tabela `devices`, coluna `sinric_app_key` | da conta: igual em todos os aparelhos |
| **App Secret** | tabela `devices`, coluna `sinric_app_secret` | da conta: igual em todos os aparelhos |
| **Device ID** | tabela `devices`, coluna `sinric_device_id` | do aparelho: um por placa, todos diferentes |

**Não muda nada** em: Wi-Fi, broker MQTT, Supabase, token do dispositivo,
agendamentos, cenas, histórico, telemetria, pinagem, firmware compilado.

O firmware **não precisa ser regravado**. As credenciais do Sinric vêm da
configuração remota: você salva no painel, a placa consulta em até um minuto,
grava na memória interna e reinicia sozinha. Cabo é desnecessário.

### A conta da Amazon precisa ser a mesma do Sinric Pro?

**Não.** São duas contas independentes, de empresas diferentes, e o e-mail pode
ser outro em cada uma. O que as liga é a **vinculação da skill**: no aplicativo
da Alexa você habilita a skill do Sinric Pro e faz login com a conta do Sinric.
A partir daí a Alexa enxerga os aparelhos daquela conta do Sinric.

O que muda em cada caso:

| Você troca | Precisa fazer | Firmware |
|---|---|---|
| **Só a conta da Amazon** | habilitar a skill do Sinric na conta nova, entrar com a MESMA conta do Sinric, e pedir "Alexa, descobrir dispositivos" | nada muda |
| **Só a conta do Sinric** | trocar App Key, App Secret e Device ID (script ou painel), depois revincular a skill na Alexa e descobrir de novo | pega sozinho, sem cabo |
| **As duas** | os dois passos acima, nessa ordem: primeiro o Sinric, depois a Alexa | pega sozinho |

Trocar a conta da Amazon **não** exige mexer no Sinric nem na placa. O caminho
é: skill → login no Sinric → descobrir dispositivos.

#### Passo a passo, para o caso mais comum

Você mantém a conta do Sinric Pro e quer usá-la numa conta NOVA da Amazon. Na
conta nova:

1. App da Alexa → **Mais** → **Skills e Jogos** → buscar **"Sinric Pro"**
2. **Ativar para usar** → login com a **mesma** conta do Sinric Pro
3. **"Alexa, descobrir dispositivos"**

Não muda nada em: firmware, placa, `secrets-rgb.h`, banco, App Key, App Secret,
Device ID, Wi-Fi, painel, bot, agendamentos, histórico. A placa nem fica sabendo
que houve troca — ela conversa com o Sinric, e é o Sinric que fala com a Alexa.

O que você **vai** notar:

- **Rotinas e grupos não migram.** A conta nova começa vazia; rotinas, grupos de
  cômodo e nomes personalizados precisam ser refeitos.
- **O nome do aparelho vem do Sinric**, não do painel. Renomeie no portal do
  Sinric antes de descobrir, ou no app da Alexa depois.
- **Desabilite a skill na conta antiga**, se ela ainda for sua.

⚠️ **Não confirmado:** se o mesmo Sinric Pro aceita ficar vinculado a DUAS contas
da Amazon ao mesmo tempo. A documentação do Sinric não é explícita, e não deu
para testar aqui — a chave da API dele está expirada. Se você quiser as duas
funcionando em paralelo, teste antes de contar com isso.

Quando algo não aparece, o suspeito quase sempre é a skill vinculada à conta
errada do Sinric: o app da Alexa reaproveita sessão antiga e isso passa
despercebido. Desabilite a skill inteira, habilite de novo e confira o e-mail no
login.

⚠️ **A ordem importa quando as duas mudam.** Cadastre as credenciais novas do
Sinric primeiro e espere a placa confirmar; só então revincule na Alexa. Ao
contrário, a Alexa descobre aparelhos que a placa ainda não está atendendo, e
você vê "dispositivo não responde" sem causa aparente.

---

## 1b. Trocar a rede Wi-Fi

**A ordem é contraintuitiva e é o que mais dá errado:**

> Cadastre a rede nova **enquanto a placa ainda está na rede antiga**.

A placa só descobre a rede nova falando com o banco, e só fala com o banco se
tiver rede. Trocar o roteador primeiro a deixa sem caminho de volta.

Se isso acontecer, ela não vira tijolo: depois de não conseguir conectar, ela
**abre o próprio Wi-Fi**, chamado `luz-esp32-XXXX`, com a senha do
`SENHA_PORTAL` do `secrets-rgb.h`. Conecte pelo celular, a página abre sozinha,
escolha a rede da lista e digite a senha.

E se você digitar a senha errada no painel, ela tenta, falha e **volta sozinha**
para a última rede que funcionou — foi para isso que o retorno automático existe.

---

## 2. O prompt para colar

Copie daqui para baixo, preencha os campos entre colchetes e envie:

```
Vou trocar a conta do Sinric Pro deste projeto. Leia
docs/trocar-conta-sinric.md e conduza a migração inteira.

CREDENCIAIS NOVAS
- API Key da conta (portal.sinric.pro > Credentials > API Keys): [COLE AQUI]
- App Key (Credentials > App Key and Secret):                    [COLE AQUI]
- App Secret:                                                    [COLE AQUI]
- E-mail da conta nova do Sinric:                                [COLE AQUI]

CONTA DA AMAZON
- Também troquei de conta da Amazon: [SIM ou NÃO]
- Se sim, e-mail da conta nova:      [COLE AQUI]

APARELHOS
- Já criei os aparelhos no portal novo: [SIM ou NÃO]
- Se sim, cole o Device ID de cada um:
    Fita de LED: [COLE AQUI]
    Cafeteira:   [COLE AQUI]
- Se não, crie você mesmo pela API, usando o produto "Smart Light Bulb"
  para a fita e "Smart Switch" para a cafeteira.

O QUE EU ESPERO NO FIM
1. Os aparelhos existindo na conta nova, com o mesmo nome de antes.
2. As três credenciais atualizadas no banco, para os dois aparelhos.
3. As placas rodando a configuração nova, confirmado pela versão aplicada
   em Dispositivos.
4. Um teste de verdade: comando de voz ligando e desligando cada aparelho.
5. Me diga o que preciso fazer no app da Alexa, que é a parte que só eu
   posso fazer.
```

---

## 3. O que o Claude faz, em ordem

Este é o roteiro que o prompt acima dispara. Serve também para fazer à mão.

### 3.1 Antes de mexer em qualquer coisa

Anote as credenciais atuais, para poder voltar atrás:

```bash
set -a; . ./.env; set +a
curl -s "https://${SUPABASE_PROJECT_REF}.supabase.co/rest/v1/devices?select=id,nome,sinric_app_key,sinric_device_id" \
  -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" | python3 -m json.tool
```

Guarde a saída. O App Secret não é legível pelo portal depois de criado, então
se você ainda tiver o antigo em algum lugar, guarde antes de sobrescrever.

### 3.2 Criar os aparelhos na conta nova

Pela API, com a API Key nova:

```bash
curl -s https://api.sinric.pro/api/v1/devices \
  -H "Authorization: Bearer $SINRIC_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
        "name": "Fita de LED",
        "description": "Fita WS2812B controlada pelo ESP32",
        "productId": "5cdfa067f4e3891a6cede968",
        "roomId": null
      }'
```

O `productId` acima é o **Smart Light Bulb**, que aceita ligar, desligar, cor e
brilho. Para a cafeteira, use o produto **Smart Switch**, que só liga e desliga
— é o certo para uma carga que esquenta.

> ⚠️ **Não crie um template próprio com capabilities em formato de texto.**
> Isso já foi tentado neste projeto e quebrou a conta inteira: a listagem de
> aparelhos passou a responder erro 500 e só voltou depois de apagar o aparelho
> e o template. Use os produtos prontos do catálogo.

A resposta traz o `id` de 24 caracteres hexadecimais. É o Device ID.

### 3.3 Atualizar o banco

App Key e App Secret são da conta e valem para os dois aparelhos; o Device ID é
individual. Pelo painel, em **Ajustes → Conta do Sinric Pro**, existe a caixa
"Usar estas chaves em todos os aparelhos", que faz exatamente isso e deixa o
Device ID de fora.

Salvar sobe a versão da configuração. A partir daí é só esperar.

### 3.4 Confirmar que as placas aplicaram

Em **Dispositivos**, cada cartão mostra "versão salva" e "na placa". Quando os
dois números baterem, a placa está usando as credenciais novas.

Se uma placa estiver offline, ela aplica quando voltar. Se passar de dois
minutos com a placa online e o número não subir, veja o log:

```bash
python3 scripts/boot.py
```

### 3.5 A parte que só você pode fazer

No aplicativo da Alexa, no celular:

1. **Desvincule a skill antiga.** Mais dispositivos → Skills → Suas skills →
   Sinric Pro → Desativar skill. Isso remove os aparelhos antigos.
2. **Vincule de novo**, entrando com o e-mail da conta **nova** do Sinric.
3. **Descubra os aparelhos**: "Alexa, procure dispositivos", ou o botão
   Descobrir dispositivos no app. Leva até 45 segundos.
4. Confira os nomes. Se aparecer duplicado, apague o antigo pelo app da Alexa.

Se você trocou de conta da Amazon também, faça isso na conta nova, e confirme
que o Echo está registrado nela — um Echo vinculado à conta antiga não vai
enxergar os aparelhos novos.

### 3.6 Testar de verdade

Não confie na tela verde. Fale com a Alexa:

- "Alexa, ligar a fita de LED"
- "Alexa, desligar a fita de LED"
- "Alexa, ligar a cafeteira"
- "Alexa, desligar a cafeteira"

E confira em **Histórico** se os comandos entraram com origem `alexa`. Se o
aparelho responde mas o histórico fica vazio, o Sinric está funcionando e a
telemetria não — é outro problema, no caminho do Supabase.

---

## 4. Quando algo dá errado

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| A Alexa diz "dispositivo não responde" | A placa ainda não aplicou a configuração nova | Veja a versão aplicada em Dispositivos; espere um minuto |
| A descoberta não acha nada | A skill foi vinculada à conta antiga | Desative a skill e vincule de novo, conferindo o e-mail |
| Aparelho duplicado na Alexa | O antigo não foi removido ao desvincular | Apague pelo app da Alexa, não pelo portal do Sinric |
| Erro 500 ao listar aparelhos no portal | Template com capabilities inválidas | Apague o aparelho e o template; use os produtos prontos |
| A placa conecta e cai em seguida | App Key e Secret de contas diferentes | Confira se os dois vieram da mesma conta, no mesmo momento |
| Funciona pelo painel e não pela voz | Só o Sinric está fora; o MQTT é outro caminho | O problema está nas credenciais do Sinric ou no vínculo da skill |

---

## 5. Voltar atrás

Enquanto a conta antiga existir, dá para reverter: cole as credenciais antigas
em Ajustes, salve, e refaça o vínculo da skill com o e-mail antigo. Por isso o
passo 3.1 pede para anotar tudo antes.

Depois que a conta antiga for apagada, não há volta: os Device IDs somem junto.

---

## 6. Onde cada coisa fica

| O quê | Onde |
|---|---|
| Editar credenciais pelo painel | `/configuracoes`, cartão "Conta do Sinric Pro" |
| Editar credenciais pelo app | Ajustes, ou Dispositivo → Configurar |
| Estado da configuração na placa | `/dispositivos`, em cada cartão |
| Portal do Sinric | https://portal.sinric.pro/credential/list |
| Aparelhos no portal | https://portal.sinric.pro/device/list |
| Código que aplica a configuração | `firmware/comum/config-remota.h` |
| Ação do servidor que salva | `web/src/app/(painel)/configuracoes/acoes.ts` |

---

## 6. O prompt para trocar a rede Wi-Fi

Para quando você preferir conversar em vez de rodar o script:

```
Vou trocar a rede Wi-Fi de casa. Leia docs/trocar-conta-sinric.md e conduza.

REDE NOVA
- SSID:  [COLE AQUI]
- Senha: [COLE AQUI]

A placa ainda está na rede antiga agora. Grave a configuração, acompanhe até
todas confirmarem, e me diga se alguma ficou pendente. Se eu já tiver trocado o
roteador antes de você começar, me explique o caminho do portal.
```

## 7. O que fazer quando der errado

| Sintoma | Causa provável | Saída |
|---|---|---|
| A placa some e não volta | senha nova errada | ela volta sozinha à rede anterior; refaça com a senha certa |
| Some e não volta mesmo assim | roteador trocado antes do cadastro | portal `luz-esp32-XXXX` no celular |
| Alexa diz "não responde" | skill vinculada antes de a placa aplicar | espere a placa confirmar e mande "descobrir dispositivos" |
| Alexa não acha nada | skill vinculada à conta antiga do Sinric | desabilite e habilite a skill, entrando na conta nova |
| Painel funciona, Alexa não | Device ID do banco diferente do que a Alexa conhece | compare os dois; **já aconteceu**, em 17/08/2026 |

Esse último merece explicação, porque custou caro: o `sinric_device_id` do banco
estava diferente do que estava gravado no `secrets-rgb.h`. Enquanto o firmware
lia do `secrets`, ninguém notou. Quando ele passou a ler do banco, a placa
começou a se anunciar como **outro aparelho** — conectava, publicava e parecia
saudável, enquanto a Alexa falava com um device que ninguém atendia. O sintoma
era "a Alexa diz que está desligado", e não havia erro em lugar nenhum.

Ao trocar de conta, confira que os três valores do banco são os da conta nova.
