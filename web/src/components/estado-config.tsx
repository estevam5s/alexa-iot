"use client";

import { useEffect, useState } from "react";
import { Check, Clock, TriangleAlert, WifiOff } from "lucide-react";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { cn } from "@/components/ui";
import type { Dispositivo } from "@/lib/tipos";

/**
 * Mostra se a placa já aplicou a configuração salva.
 *
 * Sem isto, "salvei no painel" e "a placa está usando" viram a mesma coisa aos
 * olhos do usuário, e não são: entre uma e outra existe até um minuto, e se o
 * aparelho estiver offline pode nunca acontecer.
 */
export default function EstadoConfig({ dispositivo }: { dispositivo: Dispositivo }) {
  const [versao, setVersao] = useState(dispositivo.config_versao);
  const [aplicada, setAplicada] = useState(dispositivo.config_aplicada);
  const [situacao, setSituacao] = useState(dispositivo.status);

  useEffect(() => {
    setVersao(dispositivo.config_versao);
    setAplicada(dispositivo.config_aplicada);
    setSituacao(dispositivo.status);
  }, [dispositivo.config_versao, dispositivo.config_aplicada, dispositivo.status]);

  const emDia = aplicada != null && aplicada >= versao;

  /**
   * Relê por conta própria, sem depender do Realtime.
   *
   * Este componente é o que diz "a placa aplicou", e ele é a única confirmação
   * que a pessoa tem depois de mandar a placa trocar de rede — o momento em que
   * ela mais precisa saber se deu certo. Deixá-lo na mão de um canal que pode
   * não entregar é o mesmo defeito que fazia a telemetria do painel ficar em
   * "aguardando" para sempre.
   *
   * Enquanto a versão não chega, olha de perto; depois afrouxa.
   */
  useEffect(() => {
    const supabase = criarClienteNavegador();
    let vivo = true;

    async function reler() {
      const { data } = await supabase
        .from("devices")
        .select("config_versao, config_aplicada, status")
        .eq("id", dispositivo.id)
        .maybeSingle();
      if (!vivo || !data) return;
      setVersao(data.config_versao);
      setAplicada(data.config_aplicada);
      setSituacao(data.status);
    }

    void reler();
    const relogio = setInterval(reler, emDia ? 20000 : 5000);
    return () => {
      vivo = false;
      clearInterval(relogio);
    };
  }, [dispositivo.id, emDia]);

  // Acompanha em tempo real: o usuário acabou de salvar e quer ver chegar.
  useEffect(() => {
    const supabase = criarClienteNavegador();
    const canal = supabase
      .channel(`config-${dispositivo.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "devices",
          filter: `id=eq.${dispositivo.id}`,
        },
        ({ new: linha }) => {
          const d = linha as Dispositivo;
          setVersao(d.config_versao);
          setAplicada(d.config_aplicada);
          setSituacao(d.status);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [dispositivo.id]);

  const online = situacao === "online";

  const { Icone, texto, classe } = emDia
    ? {
        Icone: Check,
        texto: "A placa está usando esta configuração.",
        classe: "text-[var(--aceso)]",
      }
    : online
      ? {
          Icone: Clock,
          texto: "Salvo. A placa aplica em até um minuto e reinicia sozinha.",
          classe: "text-[var(--acento)]",
        }
      : {
          Icone: WifiOff,
          texto:
            "Salvo, mas o aparelho está offline. Ele aplica assim que voltar a se conectar.",
          classe: "text-[var(--texto-fraco)]",
        };

  return (
    <div className="space-y-2 rounded-lg bg-[var(--superficie-2)] px-3 py-2.5">
      <p className={cn("flex items-start gap-2 text-sm", classe)}>
        <Icone size={15} className="mt-0.5 shrink-0" />
        {texto}
      </p>

      <p className="flex items-center gap-2 text-xs text-[var(--texto-fraco)]">
        <span>
          versão salva <span className="font-medium tabular-nums">{versao}</span>
        </span>
        <span>·</span>
        <span>
          na placa{" "}
          <span className="font-medium tabular-nums">{aplicada ?? "nenhuma"}</span>
        </span>
      </p>

      {!emDia && (
        <p className="flex items-start gap-2 border-t border-[var(--borda)] pt-2 text-xs text-[var(--texto-fraco)]">
          <TriangleAlert size={12} className="mt-0.5 shrink-0" />
          Se a rede Wi-Fi nova estiver errada, a placa volta sozinha para a anterior e
          continua alcançável. Só a troca do código do firmware fica de fora, e mesmo ela vai
          pela rede: veja em Ligação.
        </p>
      )}
    </div>
  );
}
