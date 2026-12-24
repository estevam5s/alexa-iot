"use client";

import { useState, useTransition } from "react";
import {
  Check,
  Copy,
  Download,
  Lightbulb,
  MapPin,
  Mic,
  Pencil,
  Radio,
  Trash2,
  UploadCloud,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { apagarDispositivo, gerarSecrets } from "./acoes";
import FormDispositivo from "./form";
import RedesWifi from "@/components/redes-wifi";
import { Botao, Cartao, Selo } from "@/components/ui";
import EstadoConfig from "@/components/estado-config";
import AtualizarPlaca from "@/components/atualizar-placa";
import { caminhoDoSecrets } from "@/lib/catalogo-projetos";
import type { Dispositivo } from "@/lib/tipos";

export default function CartaoDispositivo({ dispositivo }: { dispositivo: Dispositivo }) {
  const [editando, setEditando] = useState(false);
  const [secrets, setSecrets] = useState<string | null>(null);
  const [atualizar, setAtualizar] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [pendente, iniciar] = useTransition();

  const ehFita = dispositivo.saida === "ws2812";
  // Sai do catálogo, e leva a placa junto: a pasta do sketch e o sufixo do
  // arquivo mudam com o aparelho E com a arquitetura.
  const caminhoSecrets = caminhoDoSecrets(dispositivo.slug, dispositivo.placa);

  async function mostrarSecrets() {
    const r = await gerarSecrets(dispositivo.id);
    setSecrets(r.conteudo ?? `// ${r.erro}`);
  }

  async function copiarSecrets() {
    if (!secrets) return;
    try {
      await navigator.clipboard.writeText(secrets);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Sem permissão: o usuário seleciona à mão.
    }
  }

  function confirmarApagar() {
    const certeza = window.confirm(
      `Apagar "${dispositivo.nome}"? O histórico, a telemetria e os agendamentos dele vão junto.`,
    );
    if (certeza) iniciar(() => void apagarDispositivo(dispositivo.id));
  }

  if (editando) {
    return (
      <Cartao className="2xl:col-span-2">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Configurar {dispositivo.nome}</h2>
          <button
            type="button"
            onClick={() => setEditando(false)}
            className="rounded-lg p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)]"
            aria-label="Fechar edição"
          >
            <X size={16} />
          </button>
        </div>
        <FormDispositivo dispositivo={dispositivo} aoFechar={() => setEditando(false)} />

        {/* A troca de rede era uma seção solta no fim da página, com um seletor
            de aparelho SÓ dela — então configurar um aparelho e trocar a rede
            dele eram dois lugares diferentes, cada um com a sua ideia de qual
            aparelho estava selecionado. Aqui não há ambiguidade: é a rede DESTE
            aparelho, dentro da configuração DELE.

            A lista de redes começa vazia de propósito. Quem varre é a placa, e
            uma lista de varredura anterior pareceria instantânea mostrando o
            que talvez não exista mais — o componente pede a varredura e mostra
            desde quando é o que está na tela. */}
        <div className="mt-6 border-t border-[var(--borda)] pt-5">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <Wifi size={14} className="text-[var(--acento)]" />
            Rede Wi-Fi
          </h3>
          <p className="mb-3 mt-1 text-xs text-[var(--texto-fraco)]">
            A placa varre os canais e devolve o que ela alcança — o computador está na mesa e
            ela atrás do móvel, então as listas não são as mesmas. Escolha a rede, digite a
            senha, e ela grava e reinicia sozinha, sem cabo.
          </p>
          <RedesWifi
            dispositivoId={dispositivo.id}
            nome={dispositivo.nome}
            online={dispositivo.status === "online"}
            redeAtual={dispositivo.wifi_ssid}
            redesIniciais={[]}
            escaneadoEm={dispositivo.wifi_escaneado_em ?? null}
          />
        </div>
      </Cartao>
    );
  }

  return (
    <Cartao className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-semibold">{dispositivo.nome}</h2>
          <p className="text-sm text-[var(--texto-fraco)]">{dispositivo.placa}</p>
        </div>
        {dispositivo.status === "online" ? (
          <Selo cor="aceso">
            <Wifi size={12} />
            online
          </Selo>
        ) : (
          <Selo>
            <WifiOff size={12} />
            {dispositivo.status}
          </Selo>
        )}
      </div>

      {dispositivo.descricao && (
        <p className="text-sm text-[var(--texto-fraco)]">{dispositivo.descricao}</p>
      )}

      <div className="flex flex-wrap gap-1.5">
        <Selo cor="alerta">
          {ehFita ? <Lightbulb size={11} /> : <Zap size={11} />}
          {ehFita ? `WS2812B, ${dispositivo.num_leds} LEDs` : "relé"}
        </Selo>
        <Selo>GPIO {dispositivo.gpio_saida}</Selo>
        {dispositivo.local && (
          <Selo>
            <MapPin size={11} />
            {dispositivo.local}
          </Selo>
        )}
      </div>

      <dl className="space-y-1.5 border-t border-[var(--borda)] pt-3 text-[13px]">
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-1.5 text-[var(--texto-fraco)]">
            <Wifi size={13} />
            Wi-Fi
          </dt>
          <dd className="truncate">
            {dispositivo.wifi_ssid ?? (
              <span className="text-[var(--texto-fraco)]">não configurado</span>
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-1.5 text-[var(--texto-fraco)]">
            <Radio size={13} />
            Broker
          </dt>
          <dd className="truncate font-mono text-[11px]">
            {dispositivo.mqtt_host}:{dispositivo.mqtt_porta}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-1.5 text-[var(--texto-fraco)]">
            <Mic size={13} />
            Alexa
          </dt>
          <dd className="truncate font-mono text-[11px]">
            {dispositivo.sinric_device_id ?? (
              <span className="font-sans text-[var(--texto-fraco)]">não vinculado</span>
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[var(--texto-fraco)]">Último contato</dt>
          <dd className="tabular-nums">
            {dispositivo.ultimo_contato
              ? new Date(dispositivo.ultimo_contato).toLocaleString("pt-BR", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "nunca"}
          </dd>
        </div>
      </dl>

      <EstadoConfig dispositivo={dispositivo} />

      <div className="flex flex-wrap gap-2 border-t border-[var(--borda)] pt-3">
        <Botao onClick={() => setEditando(true)} className="flex-1 py-2 text-sm">
          <Pencil size={14} />
          Configurar
        </Botao>
        <Botao onClick={mostrarSecrets} className="flex-1 py-2 text-sm">
          <Download size={14} />
          secrets.h
        </Botao>
        <Botao
          onClick={() => setAtualizar((v) => !v)}
          className="flex-1 py-2 text-sm"
          title="Como enviar a mudança para a placa"
        >
          <UploadCloud size={14} />
          Atualizar placa
        </Botao>
        <Botao
          variante="perigo"
          onClick={confirmarApagar}
          disabled={pendente}
          className="px-3 py-2"
          aria-label="Apagar dispositivo"
        >
          <Trash2 size={14} />
        </Botao>
      </div>

      {secrets && (
        <div className="space-y-2 border-t border-[var(--borda)] pt-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--texto-fraco)]">
              Salve como{" "}
              <code className="font-mono">{caminhoSecrets}</code>
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={copiarSecrets}
                className="rounded-md p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]"
                title="Copiar"
              >
                {copiado ? (
                  <Check size={14} className="text-[var(--aceso)]" />
                ) : (
                  <Copy size={14} />
                )}
              </button>
              <button
                type="button"
                onClick={() => setSecrets(null)}
                className="rounded-md p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)]"
                title="Fechar"
              >
                <X size={14} />
              </button>
            </div>
          </div>
          <pre className="max-h-72 overflow-auto rounded-lg bg-[var(--superficie-2)] p-3 font-mono text-[11.5px] leading-relaxed">
            {secrets}
          </pre>
          <p className="text-xs text-[var(--texto-fraco)]">
            Você só precisa disto na primeira gravação de uma placa nova. Depois, mudanças
            de rede e credenciais chegam sozinhas pelo painel, sem cabo.
          </p>
        </div>
      )}

      {atualizar && (
        <div className="space-y-3 border-t border-[var(--borda)] pt-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Levar a mudança até a placa</p>
            <button
              type="button"
              onClick={() => setAtualizar(false)}
              className="rounded-md p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)]"
              title="Fechar"
            >
              <X size={14} />
            </button>
          </div>
          <AtualizarPlaca dispositivo={dispositivo} />
        </div>
      )}
    </Cartao>
  );
}
