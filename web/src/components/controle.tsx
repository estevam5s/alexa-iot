"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Cpu,
  Lightbulb,
  LightbulbOff,
  Power,
  RadioTower,
  RefreshCw,
  Signal,
  Loader2,
  Timer,
  TriangleAlert,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useEstadoAoVivo } from "@/lib/estado-ao-vivo";
import type { Ajuste } from "@/lib/mqtt";
import { Botao, Cartao, Selo, cn } from "@/components/ui";
import ControlesDeCor from "@/components/cores";
import type { Dispositivo, Efeito } from "@/lib/tipos";

function duracao(ms: number | null) {
  if (ms == null) return "-";
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}min`;
  if (m > 0) return `${m}min ${s % 60}s`;
  return `${s}s`;
}

/**
 * Há quanto tempo a última leitura chegou.
 *
 * Sem isto o cartão não distingue "a placa acabou de responder" de "estes
 * números são de meia hora atrás e ninguém percebeu". Números velhos com cara
 * de novos são piores que números ausentes.
 */
function desdeQuando(quando: number | null) {
  if (quando == null) return "aguardando";
  const s = Math.round((Date.now() - quando) / 1000);
  if (s < 5) return "agora";
  if (s < 60) return `há ${s}s`;
  return `há ${Math.floor(s / 60)}min`;
}

function qualidadeSinal(rssi: number | null) {
  if (rssi == null) return "-";
  if (rssi >= -55) return "excelente";
  if (rssi >= -67) return "bom";
  if (rssi >= -78) return "fraco";
  return "muito fraco";
}

export default function Controle({
  dispositivo,
  efeitos = [],
}: {
  dispositivo: Dispositivo;
  efeitos?: Efeito[];
}) {
  const { modo, conexao, estado, pendente, expirou, publicarLocal, ajustarLocal, marcarPendente } =
    useEstadoAoVivo(dispositivo);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  // Enquanto o MQTT não responde, mostra o último estado salvo no banco.
  const ligado = estado.ligado ?? dispositivo.ligado;
  const online = estado.online || dispositivo.status === "online";
  const cor = estado.cor ?? dispositivo.cor_hex;
  const brilho = estado.brilho ?? dispositivo.brilho;
  const efeito = estado.efeito ?? dispositivo.efeito;
  const efeitoAtual = efeitos.find((e) => e.slug === efeito);

  // Relé não tem cor. Mostrar o seletor nesse caso seria prometer o que o
  // hardware não faz.
  const temCor = dispositivo.saida === "ws2812" && efeitos.length > 0;

  useEffect(() => {
    if (conexao === "conectado") setAviso(null);
  }, [conexao]);

  async function acionar(acao: "ligar" | "desligar" | "alternar") {
    setEnviando(true);
    setAviso(null);

    // Aplica a intenção antes de sair a requisição: o botão responde na hora e
    // o Realtime confirma em seguida.
    if (acao !== "alternar") marcarPendente({ ligado: acao === "ligar" });
    else marcarPendente({ ligado: !ligado });

    // Em desenvolvimento o navegador publica direto, que é mais rápido. Em
    // produção quem publica é o servidor, para não expor a senha do broker.
    const publicou = publicarLocal(acao);

    // Caminho de registro: grava o comando e serve de reserva se o MQTT do
    // navegador estiver bloqueado por firewall ou proxy.
    try {
      const r = await fetch("/api/comando", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dispositivo_id: dispositivo.id,
          acao,
          publicar_servidor: !publicou,
        }),
      });
      if (!r.ok) {
        const corpo = await r.json().catch(() => ({}));
        setAviso(corpo.erro ?? "Não foi possível registrar o comando.");
      }
    } catch {
      if (!publicou) setAviso("Sem conexão com o servidor e com o broker.");
    } finally {
      setTimeout(() => setEnviando(false), 400);
    }
  }

  /** Cor, brilho e efeito. Mesmo desenho: publica onde der e registra sempre. */
  async function mudarVisual(ajuste: Ajuste, acao: "cor" | "brilho" | "efeito") {
    marcarPendente(ajuste);
    const publicou = ajustarLocal(ajuste);
    setAviso(null);
    try {
      const r = await fetch("/api/comando", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dispositivo_id: dispositivo.id,
          acao,
          ajuste,
          publicar_servidor: !publicou,
        }),
      });
      if (!r.ok && !publicou) {
        const corpo = await r.json().catch(() => ({}));
        setAviso(corpo.erro ?? "O ajuste não chegou no dispositivo.");
      }
    } catch {
      if (!publicou) setAviso("Sem conexão com o servidor.");
    }
  }

  return (
    // Em tela larga os três blocos ficam lado a lado; abaixo disso empilham.
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <Cartao className="flex flex-col md:col-span-2 xl:col-span-1">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">{dispositivo.nome}</h2>
            <p className="text-sm text-[var(--texto-fraco)]">{dispositivo.placa}</p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            {online ? (
              <Selo cor="aceso">
                {/* O anel que lateja é a diferença entre "diz online" e "está
                    respondendo agora". Rótulo estático a gente para de ler. */}
                <span className="batendo relative size-2 rounded-full bg-current" />
                <Wifi size={12} />
                online
              </Selo>
            ) : (
              <Selo>
                <WifiOff size={12} />
                offline
              </Selo>
            )}
            <span className="flex items-center gap-1 text-[11px] text-[var(--texto-fraco)]">
              {pendente ? (
                <>
                  <Loader2 size={11} className="animate-spin" />
                  aguardando o dispositivo
                </>
              ) : (
                <>
                  <RadioTower size={11} />
                  {modo === "servidor"
                    ? "comando pelo servidor"
                    : conexao === "conectado"
                      ? "broker conectado"
                      : conexao === "conectando"
                        ? "conectando ao broker"
                        : conexao === "erro"
                          ? "broker indisponível"
                          : "broker desligado"}
                </>
              )}
            </span>
          </div>
        </div>

        {/* A prévia usa a cor real da fita, com o brilho aplicado na opacidade. */}
        <div
          className={cn(
            "flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border py-12 transition-colors",
            // A moldura anda junto no efeito que corre de ponta a ponta: é o
            // único em que o movimento é espacial, e não de intensidade.
            ligado && efeito === "onda" && "efeito-onda",
          )}
          style={
            ligado && temCor
              ? {
                  borderColor: `color-mix(in srgb, ${cor} 45%, transparent)`,
                  background:
                    efeito === "onda"
                      ? `linear-gradient(90deg, transparent, color-mix(in srgb, ${cor} ${Math.max(10, brilho * 0.2)}%, transparent), transparent)`
                      : `color-mix(in srgb, ${cor} ${Math.max(6, brilho * 0.12)}%, transparent)`,
                }
              : undefined
          }
        >
          {ligado ? (
            <Lightbulb
              size={72}
              strokeWidth={1.25}
              // A lâmpada imita o efeito que está rodando na fita: respira,
              // gira o matiz, tremula ou pisca. Assim o painel diz o que ela
              // está fazendo sem depender de você ler o nome do efeito.
              className={cn(
                efeito === "respirar" && "efeito-respirar",
                efeito === "arco-iris" && "efeito-arco-iris",
                efeito === "fogo" && "efeito-fogo",
                efeito === "cintilar" && "efeito-cintilar",
              )}
              style={{ color: temCor ? cor : "var(--acento)", opacity: 0.35 + brilho / 155 }}
            />
          ) : (
            <LightbulbOff size={72} strokeWidth={1.25} className="text-[var(--apagado)]" />
          )}
          <span className="text-sm font-medium">
            {ligado ? (temCor ? `Acesa em ${cor}` : "Ligado") : "Desligado"}
          </span>
          {ligado && efeitoAtual && efeito !== "solido" && (
            <span className="text-xs text-[var(--texto-fraco)]">{efeitoAtual.nome}</span>
          )}
        </div>

        <div className="mt-5 space-y-2.5">
          <Botao
            variante="primario"
            className="w-full py-3.5"
            onClick={() => acionar("alternar")}
            disabled={enviando}
          >
            <Power size={17} />
            {enviando ? "Enviando..." : ligado ? "Desligar" : "Ligar"}
          </Botao>
          <div className="grid grid-cols-2 gap-2.5">
            <Botao onClick={() => acionar("ligar")} disabled={enviando || ligado}>
              Ligar
            </Botao>
            <Botao onClick={() => acionar("desligar")} disabled={enviando || !ligado}>
              Desligar
            </Botao>
          </div>
        </div>

        {aviso && (
          <p className="mt-3 flex items-start gap-2 text-sm text-[var(--perigo)]">
            <TriangleAlert size={15} className="mt-0.5 shrink-0" />
            {aviso}
          </p>
        )}

        {expirou && !aviso && (
          <p className="mt-3 flex items-start gap-2 text-sm text-[var(--acento)]">
            <TriangleAlert size={15} className="mt-0.5 shrink-0" />
            O comando saiu, mas o dispositivo não confirmou. O que aparece aqui é o último
            estado conhecido.
          </p>
        )}

        {!online && (
          <p className="mt-3 text-xs text-[var(--texto-fraco)]">
            O dispositivo está fora do ar. O comando fica registrado e o aparelho continua
            como está até a placa voltar.
          </p>
        )}
      </Cartao>

      {temCor && (
        <ControlesDeCor
          cor={cor}
          brilho={brilho}
          efeito={efeito}
          efeitos={efeitos}
          desabilitado={!ligado || enviando}
          aoMudarCor={(hex) => mudarVisual({ cor: hex }, "cor")}
          aoMudarBrilho={(v) => mudarVisual({ brilho: v }, "brilho")}
          aoMudarEfeito={(slug) => mudarVisual({ efeito: slug }, "efeito")}
        />
      )}

      <Cartao>
        <h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--texto-fraco)]">
          Telemetria
        </h3>
          <dl className="space-y-3 text-sm">
            {[
              {
                icone: Signal,
                rotulo: "Sinal Wi-Fi",
                valor:
                  estado.rssi != null
                    ? `${estado.rssi} dBm, ${qualidadeSinal(estado.rssi)}`
                    : "aguardando",
              },
              {
                icone: Cpu,
                rotulo: "Memória livre",
                valor: estado.heap != null ? `${Math.round(estado.heap / 1024)} KB` : "aguardando",
              },
              { icone: Timer, rotulo: "Ligado há", valor: duracao(estado.uptime) },
              {
                icone: Activity,
                rotulo: "IP na rede",
                valor: estado.ip ?? dispositivo.ip_local ?? "desconhecido",
              },
              {
                icone: RefreshCw,
                rotulo: "Última leitura",
                valor: desdeQuando(estado.recebidoEm),
              },
            ].map(({ icone: Icone, rotulo, valor }) => (
              <div key={rotulo} className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-[var(--texto-fraco)]">
                  <Icone size={14} />
                  {rotulo}
                </dt>
                <dd className="text-right font-medium tabular-nums">{valor}</dd>
              </div>
            ))}
        </dl>
      </Cartao>

      <Cartao>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--texto-fraco)]">
          Tópicos MQTT
        </h3>
        <ul className="space-y-2 font-mono text-[11px] text-[var(--texto-fraco)]">
          {["comando", "estado", "telemetria", "online"].map((sufixo) => (
            <li key={sufixo} className="truncate rounded-md bg-[var(--superficie-2)] px-2 py-1.5">
              {dispositivo.mqtt_base}/{sufixo}
            </li>
          ))}
        </ul>
        <p className="mt-3 border-t border-[var(--borda)] pt-3 text-xs text-[var(--texto-fraco)]">
          Broker próprio na VPS, com usuário e senha. A ACL limita estas credenciais
          aos tópicos do projeto.
        </p>
      </Cartao>
    </div>
  );
}
