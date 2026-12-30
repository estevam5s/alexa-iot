# Controle de infravermelho SRW-004 (Tuya)

O que é, por que ele entra no projeto por um caminho diferente dos outros
aparelhos, e o que fazer no dia em que ele chegar. A ficha técnica original
está em `controle-remoto-infra.json`, na raiz.

## O que este aparelho é, e o que não é

Um controle universal de infravermelho vendido como NovaDigital SRW-004, feito
pela Tuya. Liga na USB (5 V / 1 A, sem bateria), entra no Wi-Fi de 2,4 GHz e
emite em 38 kHz para todos os lados, até uns 10 m.

- **Não tem rádio de 433 MHz.** Portão, e ventilador de teto com controle de
  rádio, ficam de fora.
- **Não enxerga rede de 5 GHz.**
- **Aprende códigos** (modo DIY), então equipamento fora da lista de marcas
  também entra.
- **Não roda o firmware deste projeto.** Ele só conversa com a nuvem da Tuya.

Esse último ponto decide a arquitetura:

```
painel -> /api/infravermelho (servidor) -> nuvem da Tuya -> SRW-004 -> TV, ar, som
```

Sem broker, sem `secrets.h`, sem linha em `devices`. É o único aparelho do
projeto que depende de uma nuvem de terceiros para obedecer: se a Tuya cair ou
o plano da API vencer, ele para, e o resto do painel segue.

O irmão feito em casa continua em `firmware/integracoes/controle-universal`: um
ESP32 com LED infravermelho, no nosso broker. Resolve o mesmo problema com
solda no lugar da dependência.

## Onde está o código

| Arquivo | O que faz |
|---|---|
| `web/src/lib/tuya.ts` | assina e chama a API da Tuya. Só servidor |
| `web/src/lib/infravermelho.ts` | ficha, roteiro e o contrato rota/tela |
| `web/src/app/api/infravermelho/route.ts` | GET estado e teclas, POST comando. Só admin |
| `web/src/components/infravermelho.tsx` | a tela, usada pelo painel e pelo desktop |

## Estado honesto

**Nunca falou com um SRW-004.** Foi escrito antes da compra, a partir da
documentação da Tuya. O que já foi verificado, e o que não:

- Verificado: a rota recusa quem não tem sessão (401), devolve o estado "não
  configurado" para o admin, valida o corpo do comando (400), e a tela abre no
  navegador com o roteiro de preparo.
- Verificado: o pedido assinado chega à Tuya de verdade. Com credencial falsa
  ela responde `2009 clientId is invalid`, e a mensagem aparece traduzida.
- **Não verificado:** assinatura aceita com credencial real, formato das listas
  de controles e teclas, envio de tecla, comando de ar-condicionado, códigos
  DIY. Os caminhos seguem a documentação, e a leitura das respostas é tolerante
  porque nenhuma foi vista ao vivo.

## No dia em que o aparelho chegar

1. Parear no **Smart Life**: segurar o botão de 5 a 7 s até o LED azul piscar
   rápido. Celular na rede de 2,4 GHz.
2. Criar no aplicativo um controle por equipamento. Fora da lista de marcas,
   modo DIY.
3. Em <https://iot.tuya.com>, criar um projeto de nuvem no centro de dados
   **Western America** (contas do Brasil).
4. Em Service API, ativar **IoT Core** e **IR Control Hub Open Service**.
5. Em Devices > Link App Account, ler o QR Code com o Smart Life.
6. Preencher em `web/.env.local` e na Vercel:

   ```
   TUYA_CLIENT_ID=      Access ID do projeto
   TUYA_CLIENT_SECRET=  Access Secret do projeto
   TUYA_DEVICE_ID=      Device ID do SRW-004
   TUYA_REGIAO=us
   ```

7. `./iniciar.sh`, abrir `/infravermelho` e apertar uma tecla olhando para o
   equipamento. É esse teste que promove o código de "compila" para "funciona".

Se der erro, a tela mostra o código da Tuya. Os mais prováveis: centro de dados
errado, API não assinada, conta do aplicativo não vinculada.

## O ar-condicionado vai por aqui, não pela placa (decisão de 13/11/2026)

O dono decidiu que o ar-condicionado **não terá placa**: quem emite o
infravermelho é o SRW-004. Isso muda três coisas:

- **Voz:** Alexa > skill **Smart Life** > Tuya > SRW-004 > ar. A Sinric Pro não
  participa. Um aparelho da Sinric só fica online com uma placa rodando a
  biblioteca dela, e o SRW-004 não roda.
- **O aparelho "Ar-condicionado" criado no portal da Sinric** (tipo Window AC
  Unit) fica offline para sempre nesse desenho. Enquanto existir, a Alexa pode
  enxergar dois "Ar-condicionado" depois que a skill Smart Life for vinculada.
- **Painel:** o ar passa a ser comandado em `/infravermelho`, pelo controle de
  ar criado no Smart Life. A linha "Ar-condicionado" em `devices` e a página
  `/produtos/ar-condicionado` ainda descrevem a versão com ESP32 e LED, que
  deixa de ser o plano. Nenhuma das duas foi alterada.

O sketch `firmware/integracoes/ar-condicionado` continua no repositório e
compila; ele só não é mais o caminho escolhido.

## O que ficou de fora, de propósito

- **Histórico.** A tabela `commands` exige um `device_id`, e este aparelho não
  está em `devices`. Os comandos de infravermelho não aparecem em `/historico`.
- **Agenda e cenas.** O `pg_cron` publica no broker; este aparelho não está no
  broker.
- **Aplicativo de celular.** A rota aceita o token do app, mas a tela não foi
  feita no Expo.
- **Voz.** Não passa pelo painel: vincule a skill Smart Life dentro da Alexa e
  ela fala direto com a Tuya.
- **Controle local, sem nuvem.** O JSON cita LocalTuya (IP fixo + Local Key).
  Só faz sentido a partir de uma máquina na mesma rede do aparelho, e o painel
  roda na Vercel.
