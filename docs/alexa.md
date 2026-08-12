# Como conectar a Alexa ao ESP32

Existem três caminhos. Eles resolvem problemas diferentes e o projeto pode
usar mais de um ao mesmo tempo.

| | Emulação Hue (Espalexa) | Sinric Pro | Skill própria |
|---|---|---|---|
| Precisa de conta em serviço | não | sim, plano grátis | sim, conta de desenvolvedor |
| Funciona fora de casa | não | sim | sim |
| Precisa de skill na Alexa | não | sim, instalada em 1 clique | sim, você publica |
| Latência típica | menos de 100 ms | 500 ms a 1 s | 500 ms a 1 s |
| Funciona sem internet | sim | não | não |
| Esforço | já está pronto | cerca de 30 min | dias |
| Risco | Amazon pode quebrar a emulação | depende de terceiro | você mantém |

**O que está implementado agora:** emulação Hue, em `firmware/luz-alexa`.
É o caminho que liga a fita hoje, sem cadastro em lugar nenhum.

---

## Caminho 1: emulação Hue (implementado)

O ESP32 se passa por uma ponte Philips Hue na rede local. A Alexa acha o
aparelho sozinha, sem skill e sem nuvem. O comando vai do Echo direto para o
ESP32 pela rede.

### Passo a passo

1. Grave o firmware e anote o IP que aparece no monitor serial.
2. Confirme que o Echo e o ESP32 estão na **mesma rede de 2.4 GHz**. Este é o
   motivo número um de falha na descoberta.
3. No app Alexa: **Dispositivos** > **+** > **Adicionar dispositivo** >
   **Outro** > **Descobrir dispositivos**. Ou diga "Alexa, procurar
   dispositivos". A busca leva cerca de 45 segundos.
4. O aparelho aparece com o nome definido em `NOME_ALEXA` (`config.h`).
5. Teste: "Alexa, ligar fita de led".

### Se a Alexa não achar o dispositivo

Em ordem de probabilidade:

- **Redes diferentes.** O Echo em 5 GHz e o ESP32 em 2.4 GHz, ou um deles na
  rede de convidados. Coloque os dois na mesma rede de 2.4 GHz.
- **Isolamento de clientes (AP isolation).** Muito roteador de operadora vem
  com isso ligado e bloqueia a conversa entre aparelhos da rede. Desligue nas
  configurações de Wi-Fi do roteador.
- **IGMP snooping ou bloqueio de multicast.** A descoberta usa SSDP, que é
  multicast na porta 1900. Se o roteador filtra, nada é encontrado.
- **Echo de geração 3 ou 4 e modelos Show.** Os aparelhos mais novos aplicam
  regras mais rígidas e às vezes ignoram a emulação. Se for o seu caso e
  nenhum ajuste de rede resolver, vá para o caminho 2.
- **Descoberta rodada cedo demais.** Espere o serial mostrar o IP antes de
  mandar procurar.

Antes de culpar a Alexa, confirme que o firmware está de pé: abra
`http://IP-DO-ESP32/` no navegador. Se a página carrega e o botão liga a fita,
o problema é só de descoberta na rede.

### Limitação a aceitar

Esse caminho **não funciona fora de casa**. Quando você estiver na rua, o app
Alexa até mostra o aparelho, porque quem executa o comando é o Echo dentro de
casa, mas a página web em `http://IP-local` fica inacessível. Para controle de
verdade fora de casa, veja o caminho 2.

---

## Caminho 2: Sinric Pro (já configurado)

O ESP32 mantém uma conexão WebSocket aberta com a nuvem do Sinric Pro. A skill
oficial deles liga a sua conta Alexa a essa nuvem. Como quem inicia a conexão é
o ESP32, **não é preciso abrir porta no roteador**, que é o ponto importante
para segurança.

```
  Voz  ->  Echo  ->  nuvem Alexa  ->  nuvem Sinric  ->  WebSocket  ->  ESP32
  App  ->  nuvem Sinric  ->  WebSocket  ->  ESP32
```

### O que já está feito

O device foi criado na conta em 2026-08-11, pela API do Sinric Pro:

| | |
|---|---|
| Nome | Fita de LED |
| Tipo | Switch (`sinric.devices.types.SWITCH`) |
| Device ID | `6a7b3e8a09efd1746c3c20d6` |
| Credencial | Alexa Luz Led - PMF |
| Room | Living Room |

As credenciais já estão em `firmware/luz-sinric/secrets-sinric.h`, que está no
`.gitignore`. O sketch compila e usa o mesmo pino de relé e a mesma lógica de
estado do firmware local.

### O que falta, e só você pode fazer

Vincular a conta Amazon exige o seu login, então esses dois passos são manuais:

1. **Ativar a skill.** Link direto na loja brasileira:
   <https://www.amazon.com.br/HOME-Sinric-Pro/dp/B07ZT5VDT8> (ASIN
   `B07ZT5VDT8`). Abra logado na mesma conta Amazon do seu Echo, toque em
   **Ativar** e faça login com a conta do portal.sinric.pro. Essa é a etapa que
   liga as duas nuvens.

   Pelo app: Mais > Skills e Jogos > buscar "Sinric Pro" > Ativar para usar.

   Cuidado para não pegar a skill **Sinric** (ASIN `B078RGYWQQ`), sem o "Pro".
   É a versão antiga, de outra plataforma, e não funciona com estas credenciais.
2. **Descobrir.** Ainda no app Alexa: Dispositivos > **+** > Adicionar
   dispositivo > Outro > Descobrir dispositivos. Ou diga "Alexa, procurar
   dispositivos". A "Fita de LED" aparece na lista.

Antes disso, grave o firmware e confira no monitor serial que apareceu
`Conectado a nuvem Sinric Pro.` Se o ESP32 não estiver online, a Alexa até acha
o dispositivo, mas o comando não chega em lugar nenhum.

```bash
./scripts/wifi.sh              # se ainda não configurou a rede
./scripts/gravar.sh sinric
./scripts/monitor.sh
```

### Conferindo sem a Alexa

Dá para testar o caminho inteiro pela API, sem depender do app:

```bash
curl -H "X-SINRIC-API-KEY: SUA_API_KEY" \
  https://api.sinric.pro/api/v1/devices | python3 -m json.tool
```

Procure `"isOnline": true` no device da fita. Esse campo é a prova de que o
ESP32 está falando com a nuvem.

### O que muda

Ganha: comando por voz e pelo app funcionando de qualquer lugar, sem porta
aberta, sem IP fixo, sem DDNS.

Perde: se a internet cair, o controle por voz para. Vale manter o botão físico
ou a página local como plano B.

### O que muda

Ganha: comando por voz e pelo app funcionando de qualquer lugar, sem porta
aberta, sem IP fixo, sem DDNS.

Perde: se a internet cair, o controle por voz para. Vale manter o botão físico
ou a página local como plano B.

---

## Caminho 3: skill própria com backend seu

Você mantém uma Smart Home Skill na conta de desenvolvedor da Amazon, com um
backend seu recebendo as diretivas `PowerController` e repassando ao ESP32.

Como você já tem a VPS Contabo com EasyPanel, o desenho natural é:

```
  Alexa  ->  Lambda ou endpoint HTTPS na VPS  ->  broker MQTT na VPS  ->  ESP32
  Web    ->  API na VPS  ->  mesmo broker  ->  ESP32
```

O broker MQTT (Mosquitto) resolve o problema central do controle remoto: o
ESP32 abre a conexão de dentro para fora e fica escutando, então o roteador de
casa continua fechado.

Vale a pena quando: você quiser vários aparelhos, histórico, regras próprias e
não depender de terceiro. Não vale para acender uma fita de LED.

O caminho de menor esforço para chegar lá é começar pelo MQTT sem a Alexa: faça
a página web e o ESP32 conversarem pelo broker da VPS, e só depois plugue a
skill por cima. Assim o controle remoto pela web já funciona antes de você
encostar no console da Amazon.

---

## Frases que a Alexa entende

Com o nome `fita de led`:

- "Alexa, ligar fita de led"
- "Alexa, desligar fita de led"
- "Alexa, a fita de led está ligada?"

Evite nomes com número ("fita 1") ou com palavras que a Alexa usa em comandos
próprios ("luz", "sala" sozinhos). Se quiser trocar, ajuste `NOME_ALEXA` em
`config.h`, grave de novo e mande a Alexa procurar dispositivos outra vez. O
nome antigo continua no app até você removê-lo à mão.

---

## Fontes

- [Espalexa (biblioteca usada)](https://github.com/Aircoookie/Espalexa)
- [Por que a emulação falha e como corrigir, pelo suporte do Sinric Pro](https://help.sinric.pro/pages/tutorials/general/device-not-found-fauxmoESP-espalexa)
- [Sinric Pro](https://sinric.pro/)
- [Automação com ESP32, Alexa e Sinric Pro, passo a passo](https://circuitdigest.com/microcontroller-projects/esp32-smart-home-automation-google-assistant-alexa-sinric-pro)
