# App móvel

React Native com Expo SDK 57 e Expo Router. Mesmas funções do painel web:
controle da fita, cor e efeitos, telemetria ao vivo, pinagem, histórico e a
lista de comandos de voz da Alexa.

## Rodar

```bash
cd App
npm install
cp .env.example .env      # e preencha
npx expo start
```

Leia o QR code com o app **Expo Go** no celular, ou aperte `i` para o simulador
do iOS e `a` para o Android.

## Telas

| Aba | O que faz |
|---|---|
| Painel | liga, desliga, cor, brilho, efeitos e telemetria |
| Alexa | frases de voz, toque para copiar, e diagnóstico |
| Ligação | pinagem do hardware montado, lida do banco |
| Histórico | comandos com origem, e eventos do firmware |
| Ajustes | conta, tipo de saída, credenciais do firmware |

## Como o comando viaja

```
  App  ->  API do painel (JWT no header)  ->  broker MQTT  ->  ESP32
  ESP32  ->  Supabase  ->  Realtime  ->  App
```

O app **não fala MQTT direto**, e isso é de propósito. A credencial do broker
viraria parte do bundle, e bundle de app é tão inspecionável quanto o de um
site. Quem publica é a API, com a senha guardada só no servidor da Vercel.

A volta é o Realtime do Supabase, que roda sobre o JWT do próprio usuário e
respeita as mesmas policies de RLS do banco. Consequência prática: o app precisa
de internet mesmo estando na mesma rede da placa.

## O que vai no bundle

Só `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` e
`EXPO_PUBLIC_API_URL`. A chave anon é pública por design: sozinha ela não abre
nada, porque toda tabela tem RLS.

Conferido no bundle exportado: nenhuma senha de MQTT, nenhuma service_role.

## Gerar instalável

O Expo Go serve para desenvolver. Para um APK ou IPA de verdade:

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

Precisa de conta Expo. O build roda na nuvem deles e devolve um link.
