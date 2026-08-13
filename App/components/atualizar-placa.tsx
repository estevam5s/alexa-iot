import { useState } from "react";
import { Pressable, View } from "react-native";
import { Cloud, Info, Usb, Wifi } from "lucide-react-native";
import { espaco, MONO, raio, useTema } from "../lib/tema";
import { Cartao, Texto } from "./ui";
import type { Dispositivo } from "../lib/tipos";

/**
 * "Preciso plugar o cabo de novo?"
 *
 * A resposta depende do que mudou, e o usuário não tem como saber em que
 * categoria a mudança dele cai. Mesmo conteúdo do painel web, resumido para a
 * tela do celular: aqui não dá para rodar o comando, só para entender qual é.
 */

type Via = "config" | "ota" | "cabo";

function sketchDe(d: Dispositivo) {
  if (d.saida === "ws2812") return "rgb";
  if (d.carga === "rede_eletrica") return "cafeteira";
  return "completo";
}

const ABAS: { id: Via; rotulo: string; icone: typeof Cloud }[] = [
  { id: "config", rotulo: "Configuração", icone: Cloud },
  { id: "ota", rotulo: "Pela rede", icone: Wifi },
  { id: "cabo", rotulo: "Por cabo", icone: Usb },
];

function Comando({ children }: { children: string }) {
  const { cores } = useTema();
  return (
    <View
      style={{
        backgroundColor: cores.superficie2,
        borderRadius: raio.sm,
        paddingHorizontal: espaco.md,
        paddingVertical: espaco.sm,
      }}
    >
      <Texto tamanho={12} style={{ fontFamily: MONO }} selectable>
        {children}
      </Texto>
    </View>
  );
}

export default function AtualizarPlaca({ dispositivo }: { dispositivo: Dispositivo }) {
  const { cores } = useTema();
  const [via, setVia] = useState<Via>("config");
  const sketch = sketchDe(dispositivo);
  const ip = dispositivo.ip_local;

  return (
    <View style={{ gap: espaco.md }}>
      <View style={{ flexDirection: "row", gap: espaco.sm }}>
        {ABAS.map(({ id, rotulo, icone: Icone }) => {
          const ativo = via === id;
          return (
            <Pressable
              key={id}
              onPress={() => setVia(id)}
              style={{
                flex: 1,
                alignItems: "center",
                gap: 4,
                paddingVertical: espaco.md,
                borderRadius: raio.md,
                borderWidth: 1,
                borderColor: ativo ? cores.acento : cores.borda,
                backgroundColor: ativo ? cores.superficie2 : "transparent",
              }}
            >
              <Icone size={16} color={ativo ? cores.acento : cores.textoFraco} />
              <Texto tamanho={12} peso={ativo ? "600" : "400"}>
                {rotulo}
              </Texto>
            </Pressable>
          );
        })}
      </View>

      {via === "config" && (
        <Cartao style={{ gap: espaco.sm }}>
          <Texto peso="600" tamanho={14}>
            Não precisa fazer nada
          </Texto>
          <Texto fraco tamanho={13}>
            Rede Wi-Fi, credenciais do Sinric Pro, broker MQTT, GPIO de saída e número de LEDs
            vêm do banco, não do firmware. Você salva aqui, a placa consulta a cada minuto, vê
            que ficou para trás, grava na memória interna e reinicia sozinha.
          </Texto>
          <View style={{ flexDirection: "row", gap: espaco.sm }}>
            <Info size={13} color={cores.textoFraco} style={{ marginTop: 2 }} />
            <Texto fraco tamanho={12} style={{ flex: 1 }}>
              Trocar de Wi-Fi tem rede de segurança: se a placa não conseguir conectar na rede
              nova, ela volta para a anterior e marca a configuração como recusada.
            </Texto>
          </View>
        </Cartao>
      )}

      {via === "ota" && (
        <Cartao style={{ gap: espaco.sm }}>
          <Texto peso="600" tamanho={14}>
            Quando mudou o código do firmware
          </Texto>
          <Texto fraco tamanho={13}>
            Efeito novo ou correção de lógica é código compilado, não vem do banco. Ainda assim
            não precisa de cabo: com a placa ligada e na mesma rede do computador, o firmware
            atual recebe o novo e se substitui.
          </Texto>
          {ip ? (
            <>
              <Comando>{`./scripts/gravar.sh ${sketch} ota ${ip}`}</Comando>
              <Texto fraco tamanho={11}>
                rode no computador, dentro da pasta do projeto
              </Texto>
            </>
          ) : (
            <Texto fraco tamanho={12}>
              Esta placa ainda não informou o IP local. Ele aparece assim que ela enviar a
              primeira telemetria; até lá, só por cabo.
            </Texto>
          )}
        </Cartao>
      )}

      {via === "cabo" && (
        <Cartao style={{ gap: espaco.sm }}>
          <Texto peso="600" tamanho={14}>
            O caminho que sempre funciona
          </Texto>
          <Texto fraco tamanho={13}>
            Necessário só na primeira gravação de uma placa nova, ou quando ela está travada e
            não recebe mais nada pela rede. Use um cabo USB de dados: cabo de carga alimenta a
            placa e não cria porta serial nenhuma.
          </Texto>
          <Comando>{`./scripts/gravar.sh ${sketch}`}</Comando>
          <Texto fraco tamanho={11}>
            com as duas placas ligadas, escolha a porta: PORTA=/dev/cu.usbserial-110
          </Texto>
        </Cartao>
      )}
    </View>
  );
}
