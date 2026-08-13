"use client";

/**
 * Como levar uma mudança até a placa.
 *
 * A pergunta que sempre volta é "preciso plugar o cabo de novo?". Depende do
 * que mudou, e o usuário não tem como saber de cabeça em que categoria a
 * mudança dele cai. Este componente responde isso a partir do aparelho que está
 * na tela: monta o comando certo, com o sketch certo e o IP certo, pronto para
 * copiar.
 */

import { useState } from "react";
import {
  Cable,
  Cloud,
  Info,
  RefreshCw,
  TriangleAlert,
  Usb,
  Wifi,
} from "lucide-react";
import { Comando } from "@/components/montagem";
import { Cartao, Selo, cn } from "@/components/ui";
import type { Dispositivo } from "@/lib/tipos";

type Via = "config" | "ota" | "cabo";

/** Qual pasta de firmware corresponde a este aparelho. */
function sketchDe(d: Dispositivo) {
  if (d.saida === "ws2812") return { apelido: "rgb", pasta: "luz-rgb" };
  if (d.carga === "rede_eletrica") return { apelido: "cafeteira", pasta: "cafeteira" };
  return { apelido: "completo", pasta: "luz-completo" };
}

const ABAS: { id: Via; rotulo: string; icone: typeof Cloud; selo: string }[] = [
  { id: "config", rotulo: "Configuração", icone: Cloud, selo: "sem cabo, automático" },
  { id: "ota", rotulo: "Firmware pela rede", icone: Wifi, selo: "sem cabo, um comando" },
  { id: "cabo", rotulo: "Firmware por cabo", icone: Usb, selo: "quando não tem jeito" },
];

export default function AtualizarPlaca({ dispositivo }: { dispositivo: Dispositivo }) {
  const [via, setVia] = useState<Via>("config");
  const { apelido, pasta } = sketchDe(dispositivo);
  const ip = dispositivo.ip_local;
  const emDia =
    dispositivo.config_aplicada != null &&
    dispositivo.config_aplicada >= dispositivo.config_versao;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {ABAS.map(({ id, rotulo, icone: Icone, selo }) => (
          <button
            key={id}
            type="button"
            onClick={() => setVia(id)}
            className={cn(
              "flex flex-col items-start gap-0.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors",
              via === id
                ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
            )}
          >
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <Icone size={14} className={via === id ? "text-[var(--acento)]" : undefined} />
              {rotulo}
            </span>
            <span className="text-[11px] text-[var(--texto-fraco)]">{selo}</span>
          </button>
        ))}
      </div>

      {/* ----------------------------------------------------- configuração */}
      {via === "config" && (
        <Cartao className="space-y-4">
          <div>
            <p className="text-sm font-medium">Não precisa fazer nada. Já está a caminho.</p>
            <p className="mt-1 text-sm text-[var(--texto-fraco)]">
              Rede Wi-Fi, credenciais do Sinric Pro, broker MQTT, GPIO de saída, número de
              LEDs e a lógica invertida do relé são lidos do banco, não do firmware. Assim que
              você salva no painel, a versão sobe; a placa consulta a cada minuto, vê que ficou
              para trás, grava na memória interna e reinicia sozinha.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              "Rede Wi-Fi",
              "Senha do Wi-Fi",
              "App Key do Sinric",
              "App Secret do Sinric",
              "Device ID",
              "Host e porta MQTT",
              "Usuário e senha MQTT",
              "GPIO de saída",
              "Relé ativo em nível baixo",
              "Número de LEDs",
            ].map((c) => (
              <Selo key={c} cor="aceso">
                {c}
              </Selo>
            ))}
          </div>

          <div
            className={cn(
              "flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm",
              emDia
                ? "bg-[color-mix(in_srgb,var(--aceso)_10%,transparent)]"
                : "bg-[var(--superficie-2)]",
            )}
          >
            <RefreshCw size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
            <span>
              {emDia
                ? `A ${dispositivo.nome} já está rodando a versão ${dispositivo.config_versao} da configuração.`
                : `Salvo na versão ${dispositivo.config_versao}; a placa ainda está na ${dispositivo.config_aplicada ?? "nenhuma"}. Ela busca de novo em até um minuto.`}
            </span>
          </div>

          <p className="flex items-start gap-2 text-xs text-[var(--texto-fraco)]">
            <Info size={13} className="mt-0.5 shrink-0" />
            Trocar de Wi-Fi tem rede de segurança: a rede nova entra em teste e, se a placa não
            conseguir conectar, ela volta para a anterior e marca a configuração como recusada
            no painel. Você não perde o acesso por causa de uma senha digitada errada.
          </p>
        </Cartao>
      )}

      {/* -------------------------------------------------------------- OTA */}
      {via === "ota" && (
        <Cartao className="space-y-4">
          <div>
            <p className="text-sm font-medium">
              Quando o que mudou foi o código do firmware
            </p>
            <p className="mt-1 text-sm text-[var(--texto-fraco)]">
              Efeito novo, correção de lógica, biblioteca atualizada: nada disso vem do banco,
              é código compilado. Mas ainda assim não precisa de cabo, desde que a placa esteja
              ligada e na mesma rede que o seu computador. O firmware atual recebe o novo e se
              substitui.
            </p>
          </div>

          {ip ? (
            <>
              <div>
                <p className="mb-1.5 text-sm font-medium">Comando para a {dispositivo.nome}</p>
                <Comando>{`./scripts/gravar.sh ${apelido} ota ${ip}`}</Comando>
                <p className="mt-1 text-xs text-[var(--texto-fraco)]">
                  compila <code className="font-mono">firmware/{pasta}</code> e envia para{" "}
                  <span className="font-mono">{ip}</span> pela rede
                </p>
              </div>
              <p className="text-xs text-[var(--texto-fraco)]">
                O IP acima é o último que a placa informou. Se ela trocou de endereço, o comando
                falha na hora, sem estragar nada: recarregue esta página para pegar o atual.
              </p>
            </>
          ) : (
            <p className="flex items-start gap-2 rounded-lg bg-[var(--superficie-2)] px-3 py-2.5 text-sm">
              <TriangleAlert size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />
              Esta placa ainda não informou o IP local. Ele aparece assim que ela se conectar e
              enviar a primeira telemetria; até lá, use o cabo.
            </p>
          )}

          <div className="space-y-2 border-t border-[var(--borda)] pt-3">
            <p className="text-sm font-medium">Quando o envio pela rede não serve</p>
            {[
              "A placa está offline, travada ou em loop de reinício: o OTA é servido pelo próprio firmware, então um firmware que não roda não recebe nada.",
              "Você está fora de casa. O OTA é da rede local; ele não passa pela internet.",
              "É a primeira gravação de uma placa nova, que ainda não tem firmware com OTA dentro.",
            ].map((t) => (
              <p key={t} className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--texto-fraco)]" />
                {t}
              </p>
            ))}
          </div>
        </Cartao>
      )}

      {/* ------------------------------------------------------------- cabo */}
      {via === "cabo" && (
        <Cartao className="space-y-4">
          <div>
            <p className="text-sm font-medium">
              O caminho que sempre funciona, e o único para uma placa nova
            </p>
            <p className="mt-1 text-sm text-[var(--texto-fraco)]">
              Use um cabo USB de dados, não um só de carga: cabo de carga alimenta a placa e não
              aparece nenhuma porta serial no computador, o que parece defeito da placa e não é.
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-sm font-medium">1. Gere o secrets.h deste aparelho</p>
              <p className="mb-1.5 text-sm text-[var(--texto-fraco)]">
                Em Dispositivos, botão <span className="font-medium">secrets.h</span>. Salve o
                conteúdo em{" "}
                <code className="font-mono text-[12px]">
                  firmware/{pasta}/secrets-{apelido === "completo" ? "completo" : apelido}.h
                </code>
                . Só é necessário na primeira gravação: depois disso a configuração chega pelo
                painel.
              </p>
            </div>

            <div>
              <p className="mb-1.5 text-sm font-medium">2. Conecte só esta placa e grave</p>
              <Comando>{`./scripts/gravar.sh ${apelido}`}</Comando>
              <p className="mt-1 text-xs text-[var(--texto-fraco)]">
                Se travar em <span className="font-mono">Connecting....</span>, segure o botão
                BOOT até a barra começar a subir.
              </p>
            </div>

            <div>
              <p className="mb-1.5 text-sm font-medium">
                3. Com as duas placas ligadas, diga qual é
              </p>
              <p className="mb-1.5 text-sm text-[var(--texto-fraco)]">
                O script se recusa a adivinhar entre duas portas, de propósito: gravar o firmware
                da fita na cafeteira dá trabalho para desfazer. Liste as portas e escolha.
              </p>
              <Comando>{`ls /dev/cu.usbserial-*`}</Comando>
              <div className="mt-2">
                <Comando>{`PORTA=/dev/cu.usbserial-110 ./scripts/gravar.sh ${apelido}`}</Comando>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-sm font-medium">4. Confira o boot</p>
              <Comando>{`python3 scripts/boot.py`}</Comando>
              <p className="mt-1 text-xs text-[var(--texto-fraco)]">
                reinicia a placa e mostra o log inteiro com o tempo de cada linha; é onde você vê
                o Wi-Fi conectar e o Sinric registrar
              </p>
            </div>
          </div>

          <p className="flex items-start gap-2 border-t border-[var(--borda)] pt-3 text-xs text-[var(--texto-fraco)]">
            <Cable size={13} className="mt-0.5 shrink-0" />
            Depois desta primeira gravação, você provavelmente não vai precisar de cabo de novo:
            configuração vem pelo painel e código vem pela rede.
          </p>
        </Cartao>
      )}
    </div>
  );
}
