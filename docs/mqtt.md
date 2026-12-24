# Broker MQTT na VPS

O projeto saiu do broker público e passou a usar o Mosquitto que já roda na VPS
Contabo, com autenticação e ACL por tópico.

## O que já existia

O container `mosquitto` (imagem `eclipse-mosquitto:2`) estava no ar desde
2026-07-01, servindo o Home Assistant, com `allow_anonymous false` e um único
usuário. Ele não é gerenciado pelo EasyPanel: é um container avulso, criado com
`docker run`, com bind mounts em `/opt/mosquitto/{config,data,log}`.

Nada disso foi substituído. O que mudou foi aditivo.

## O que foi acrescentado

| Item | Antes | Agora |
|---|---|---|
| Listeners | 1883 (MQTT) | 1883 (MQTT) e 9001 (WebSocket) |
| Usuários | `homeassistant` | mais `iot_estagio` e `iot_painel` |
| ACL | nenhuma | por usuário e por tópico |
| TLS | nenhum | WebSocket exposto pelo Traefik com Let's Encrypt |

O listener 9001 **não** é publicado no host. Quem chega nele é o Traefik, pela
rede docker `easypanel`, à qual o container do Mosquitto foi conectado. O
container manteve também a rede `bridge` de antes.

## Endereços

| Quem | URL | Usuário |
|---|---|---|
| Firmware do ESP32 | `mqtt://213.199.54.69:1883` | `iot_estagio` |
| Navegador | `wss://mqtt-iot.ucpvkj.easypanel.host:443/mqtt` | `iot_painel` |
| API do Next.js | `mqtt://213.199.54.69:1883` | `iot_estagio` |

O certificado é o wildcard `*.ucpvkj.easypanel.host`, que o Traefik do EasyPanel
já mantinha renovado.

## Por que dois usuários

A senha usada pelo navegador vai para o bundle do painel, ou seja, é pública na
prática. Se ela fosse a mesma do firmware, e sem ACL, qualquer visitante da
página teria acesso a todos os tópicos do broker, inclusive os do Home
Assistant.

A ACL em `/opt/mosquitto/config/acl` resolve isso:

```
user homeassistant
topic readwrite #

user iot_estagio
topic readwrite estagio/#

user iot_painel
topic readwrite estagio/#
```

Verificado na prática: um cliente autenticado como `iot_painel` assinando `#`
recebe apenas mensagens de `estagio/`. Publicações fora desse prefixo são
descartadas pelo broker.

## Detalhe que custou tempo

No Mosquitto 2.1, com mais de um listener, as diretivas de segurança precisam
vir **antes** dos blocos `listener` no arquivo de configuração. Com `acl_file`
declarado no fim, o broker sobe sem reclamar, o log não mostra erro, e a ACL
simplesmente não vale. A confirmação de que está ativa é esta linha no log:

```
Plugin builtin-security has registered to receive 'acl-check' events.
```

Sem ela, só aparece o registro do evento `basic-auth`, e aí a autenticação
funciona mas a autorização não.

Outro detalhe: o `passwd` precisa pertencer ao uid 1883, que é o usuário
`mosquitto` dentro do container. Editar o arquivo pelo host como root deixa o
dono errado e o broker entra em ciclo de reinício com
`Unable to open pwfile`.

## Arquivos na VPS

```
/opt/mosquitto/config/mosquitto.conf    configuração
/opt/mosquitto/config/passwd            usuários, dono uid 1883, modo 0700
/opt/mosquitto/config/acl               permissões por tópico
/opt/mosquitto/config.bak-AAAAMMDD-HHMMSS   backup do que existia antes
/etc/easypanel/traefik/config/zz-mqtt-iot.yaml   rota TLS do WebSocket
```

O arquivo do Traefik foi escrito à mão, seguindo o formato dos que o EasyPanel
gera. Se o EasyPanel algum dia limpar arquivos que não reconhece, é esse que
precisa ser recriado, e o sintoma será o painel perder a conexão com o broker
enquanto o ESP32 continua funcionando.

## Conferir o estado

```bash
ssh root@213.199.54.69

docker ps --filter name=mosquitto
docker logs mosquitto --tail 20
cut -d: -f1 /opt/mosquitto/config/passwd
cat /opt/mosquitto/config/acl
```

## Voltar atrás

```bash
cp /opt/mosquitto/config.bak-AAAAMMDD-HHMMSS/* /opt/mosquitto/config/
chown 1883:1883 /opt/mosquitto/config/*
docker restart mosquitto
```

Isso devolve a configuração de antes, com o listener único em 1883 e apenas o
usuário do Home Assistant.
