"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Lightbulb,
  Mic,
  Plus,
  Radio,
  Save,
  Wifi,
  Zap,
} from "lucide-react";
import { criarDispositivo, editarDispositivo, type EstadoForm } from "./acoes";
import { Botao, Campo, cn } from "@/components/ui";
import type { Dispositivo } from "@/lib/tipos";

function Secao({
  titulo,
  descricao,
  icone,
  children,
}: {
  titulo: string;
  descricao: string;
  icone: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="border-t border-[var(--borda)] pt-5">
      <legend className="sr-only">{titulo}</legend>
      <div className="mb-3 flex items-start gap-2">
        <span className="mt-0.5 text-[var(--acento)]">{icone}</span>
        <div>
          <h3 className="text-sm font-medium">{titulo}</h3>
          <p className="text-xs text-[var(--texto-fraco)]">{descricao}</p>
        </div>
      </div>
      {children}
    </fieldset>
  );
}

function BotaoEnviar({ editando }: { editando: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante="primario" disabled={pending}>
      {editando ? <Save size={16} /> : <Plus size={16} />}
      {pending ? "Salvando..." : editando ? "Salvar configuração" : "Cadastrar dispositivo"}
    </Botao>
  );
}

export default function FormDispositivo({
  dispositivo,
  aoFechar,
}: {
  dispositivo?: Dispositivo;
  aoFechar?: () => void;
}) {
  const editando = Boolean(dispositivo);
  const [estado, acao] = useActionState<EstadoForm, FormData>(
    editando ? editarDispositivo : criarDispositivo,
    {},
  );
  const [saida, setSaida] = useState<"rele" | "ws2812">(dispositivo?.saida ?? "rele");
  const [chip, setChip] = useState<"ws2812b" | "ws2811">(dispositivo?.chip_fita ?? "ws2812b");

  const gpioPadrao = dispositivo?.gpio_saida ?? (saida === "ws2812" ? 13 : 26);

  return (
    <form action={acao} className="space-y-5">
      {editando && <input type="hidden" name="id" value={dispositivo!.id} />}
      <input type="hidden" name="saida" value={saida} />

      {/* -------------------------------------------------- identificação */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          rotulo="Nome"
          name="nome"
          defaultValue={dispositivo?.nome}
          placeholder="Fita da bancada"
          required
        />
        <Campo
          rotulo="Onde fica"
          name="local"
          defaultValue={dispositivo?.local ?? ""}
          placeholder="Quarto, bancada, sala"
        />
      </div>

      <Campo
        rotulo="Descrição"
        name="descricao"
        defaultValue={dispositivo?.descricao ?? ""}
        placeholder="O que esse dispositivo controla"
      />

      {/* -------------------------------------------------- hardware */}
      <Secao
        titulo="Hardware"
        descricao="Define o que o painel mostra e qual firmware você vai gravar."
        icone={<Cpu size={15} />}
      >
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          {(
            [
              {
                v: "rele" as const,
                nome: "Relé",
                icone: Zap,
                desc: "Liga e desliga uma fita comum de 12V.",
              },
              {
                v: "ws2812" as const,
                nome: "Fita WS2812B",
                icone: Lightbulb,
                desc: "Cor, brilho e efeitos por LED.",
              },
            ]
          ).map((o) => {
            const Icone = o.icone;
            const ativo = saida === o.v;
            return (
              <button
                key={o.v}
                type="button"
                onClick={() => setSaida(o.v)}
                className={cn(
                  "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors",
                  ativo
                    ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                    : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
                )}
              >
                <Icone size={16} className="mt-0.5 shrink-0 text-[var(--texto-fraco)]" />
                <span>
                  <span className="block text-sm font-medium">{o.nome}</span>
                  <span className="block text-xs text-[var(--texto-fraco)]">{o.desc}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            rotulo="Placa"
            name="placa"
            defaultValue={dispositivo?.placa ?? "ESP32 Freenove WROOM"}
          />
          <Campo
            rotulo={saida === "ws2812" ? "GPIO de dados" : "GPIO do relé"}
            name="gpio_saida"
            type="number"
            min={0}
            max={39}
            defaultValue={gpioPadrao}
            dica={
              saida === "ws2812"
                ? "13 é o padrão. Evite 6 a 11 (flash) e 34 a 39 (só entrada)."
                : "26 é o padrão. Evite 0, 2, 12 e 15, que são strapping pins."
            }
          />
        </div>

        {saida === "ws2812" && (
          <div className="mb-4">
            <span className="mb-1.5 block text-sm font-medium">Chip da fita</span>
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  {
                    v: "ws2812b" as const,
                    nome: "WS2812B, 5V",
                    desc: "Um LED por pixel. É a do guia original.",
                  },
                  {
                    v: "ws2811" as const,
                    nome: "WS2811, 12V",
                    desc: 'Três LEDs por pixel. Vendida como "digital 6803".',
                  },
                ]
              ).map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setChip(o.v)}
                  className={cn(
                    "rounded-lg border px-3 py-2.5 text-left transition-colors",
                    chip === o.v
                      ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)]"
                      : "border-[var(--borda)] hover:border-[var(--texto-fraco)]",
                  )}
                >
                  <span className="block text-sm font-medium">{o.nome}</span>
                  <span className="block text-xs text-[var(--texto-fraco)]">{o.desc}</span>
                </button>
              ))}
            </div>
            <input type="hidden" name="chip_fita" value={chip} />
            <p className="mt-1.5 text-xs text-[var(--texto-fraco)]">
              Muda o diagrama e a lista de materiais. Três fios saindo da fita e 12V na fonte
              querem dizer WS2811, mesmo que o anúncio não diga o nome do chip.
            </p>
          </div>
        )}

        {saida === "ws2812" ? (
          <Campo
            rotulo={chip === "ws2811" ? "Quantidade de pixels" : "Quantidade de LEDs"}
            name="num_leds"
            type="number"
            min={1}
            max={1000}
            defaultValue={dispositivo?.num_leds ?? 60}
            dica={
              chip === "ws2811"
                ? "Numa fita de 12V os LEDs vêm em grupos de três. 150 LEDs são 50 pixels."
                : "Conte os LEDs da sua fita. Declarar mais deixa os efeitos lentos."
            }
          />
        ) : (
          <label className="flex items-start gap-2.5 rounded-lg border border-[var(--borda)] px-3 py-2.5">
            <input
              type="checkbox"
              name="rele_ativo_baixo"
              defaultChecked={dispositivo?.rele_ativo_baixo ?? true}
              className="mt-0.5 size-4"
            />
            <span>
              <span className="block text-sm font-medium">Relé aciona em nível baixo</span>
              <span className="block text-xs text-[var(--texto-fraco)]">
                Vale para a maioria dos módulos com optoacoplador. Desmarque se a fita
                acender quando você mandar desligar.
              </span>
            </span>
          </label>
        )}
      </Secao>

      {/* -------------------------------------------------- Wi-Fi */}
      <Secao
        titulo="Rede Wi-Fi"
        descricao="O ESP32 só enxerga redes de 2.4 GHz. Trocou de roteador? Atualize aqui e gere o secrets de novo."
        icone={<Wifi size={15} />}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            rotulo="Nome da rede"
            name="wifi_ssid"
            defaultValue={dispositivo?.wifi_ssid ?? ""}
            placeholder="MinhaRede"
            autoComplete="off"
          />
          <Campo
            rotulo="Senha da rede"
            name="wifi_senha"
            type="password"
            placeholder={editando ? "deixe em branco para manter" : "senha do Wi-Fi"}
            autoComplete="new-password"
            dica={editando ? "Em branco mantém a senha atual." : undefined}
          />
        </div>
      </Secao>

      {/* -------------------------------------------------- Alexa */}
      <Secao
        titulo="Alexa, via Sinric Pro"
        descricao="Credenciais do portal.sinric.pro. Refez a credencial? Cole a nova aqui."
        icone={<Mic size={15} />}
      >
        <Campo
          rotulo="Device ID"
          name="sinric_device_id"
          defaultValue={dispositivo?.sinric_device_id ?? ""}
          placeholder="24 caracteres hexadecimais"
          dica="Para cor e brilho por voz, o device precisa ser do tipo Light."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            rotulo="App Key"
            name="sinric_app_key"
            defaultValue={dispositivo?.sinric_app_key ?? ""}
            placeholder="xxxxxxxx-xxxx-..."
          />
          <Campo
            rotulo="App Secret"
            name="sinric_app_secret"
            type="password"
            placeholder={editando ? "deixe em branco para manter" : "app secret"}
            autoComplete="new-password"
          />
        </div>
      </Secao>

      {/* -------------------------------------------------- MQTT */}
      <Secao
        titulo="Broker MQTT"
        descricao="Onde o painel e a placa se encontram. Mudou de servidor? Ajuste aqui."
        icone={<Radio size={15} />}
      >
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <Campo
            rotulo="Endereço"
            name="mqtt_host"
            defaultValue={dispositivo?.mqtt_host ?? "213.199.54.69"}
          />
          <Campo
            rotulo="Porta"
            name="mqtt_porta"
            type="number"
            min={1}
            max={65535}
            defaultValue={dispositivo?.mqtt_porta ?? 1883}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            rotulo="Usuário"
            name="mqtt_usuario"
            defaultValue={dispositivo?.mqtt_usuario ?? "iot_estagio"}
          />
          <Campo
            rotulo="Senha"
            name="mqtt_senha"
            type="password"
            placeholder={editando ? "deixe em branco para manter" : "senha do broker"}
            autoComplete="new-password"
          />
        </div>
      </Secao>

      <Secao
        titulo="Anotações"
        descricao="Espaço livre para lembrar de detalhes da montagem."
        icone={<Cpu size={15} />}
      >
        <Campo
          rotulo="Observações"
          name="observacoes"
          defaultValue={dispositivo?.observacoes ?? ""}
          placeholder="Fonte de 12V 5A, fita de 3 metros atrás da bancada"
        />
      </Secao>

      {estado.erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {estado.erro}
        </p>
      )}
      {estado.ok && (
        <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          {estado.ok}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <BotaoEnviar editando={editando} />
        {aoFechar && (
          <Botao type="button" onClick={aoFechar}>
            Cancelar
          </Botao>
        )}
      </div>
    </form>
  );
}
