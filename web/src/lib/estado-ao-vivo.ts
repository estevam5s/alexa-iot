"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { useMqtt, type Ajuste, type EstadoConexao, type EstadoDispositivo } from "@/lib/mqtt";
import type { Dispositivo } from "@/lib/tipos";

/** Quanto esperar pela confirmação antes de assumir que o comando se perdeu. */
const LIMITE_CONFIRMACAO_MS = 12000;

/**
 * Estado ao vivo do dispositivo, por dois caminhos possíveis.
 *
 * Em produção o navegador NÃO fala MQTT. A credencial do broker viraria parte
 * do bundle, e um bundle é público mesmo em rota protegida. Então o estado
 * chega pelo Realtime do Supabase, que usa o JWT do próprio usuário e respeita
 * RLS, e o comando sai pela API, que publica do lado do servidor.
 *
 * Como o caminho de volta passa por nuvem, banco e firmware, ele leva alguns
 * segundos. Para o botão não parecer travado, a intenção é aplicada na hora e
 * marcada como pendente; quando a confirmação chega, ela substitui a intenção.
 * Se não chegar dentro do limite, o estado volta ao real e o usuário é avisado
 * em vez de ficar olhando para uma tela que mente.
 *
 * Em desenvolvimento, com NEXT_PUBLIC_MQTT_URL definido, o MQTT direto volta a
 * ser usado: latência menor e útil para depurar o firmware.
 */
export function useEstadoAoVivo(dispositivo: Dispositivo) {
  const usaMqtt = Boolean(process.env.NEXT_PUBLIC_MQTT_URL);
  const mqtt = useMqtt(usaMqtt ? dispositivo.mqtt_base : null);

  const [viaBanco, setViaBanco] = useState<Partial<EstadoDispositivo>>({});
  const [pendente, setPendente] = useState<Ajuste | null>(null);
  const [expirou, setExpirou] = useState(false);
  const supabaseRef = useRef<ReturnType<typeof criarClienteNavegador> | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const limparPendente = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    setPendente(null);
  }, []);

  useEffect(() => {
    if (usaMqtt) return;

    const supabase = supabaseRef.current ?? criarClienteNavegador();
    supabaseRef.current = supabase;

    const canal = supabase
      .channel(`dispositivo-${dispositivo.id}`)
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
          setViaBanco({
            ligado: d.ligado,
            cor: d.cor_hex,
            brilho: d.brilho,
            efeito: d.efeito,
            online: d.status === "online",
            ip: d.ip_local,
            recebidoEm: Date.now(),
          });
          // Chegou notícia do dispositivo: a intenção já não é mais necessária.
          limparPendente();
          setExpirou(false);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "telemetry",
          filter: `device_id=eq.${dispositivo.id}`,
        },
        ({ new: linha }) => {
          const t = linha as {
            rssi: number | null;
            heap_livre: number | null;
            uptime_ms: number | null;
          };
          setViaBanco((e) => ({
            ...e,
            rssi: t.rssi,
            heap: t.heap_livre,
            uptime: t.uptime_ms,
            recebidoEm: Date.now(),
          }));
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [dispositivo.id, usaMqtt, limparPendente]);

  /** Registra a intenção e arma o prazo de confirmação. */
  const marcarPendente = useCallback((ajuste: Ajuste) => {
    setExpirou(false);
    setPendente((p) => ({ ...(p ?? {}), ...ajuste }));

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setPendente(null);
      setExpirou(true);
      timerRef.current = null;
    }, LIMITE_CONFIRMACAO_MS);
  }, []);

  if (usaMqtt) {
    return {
      modo: "mqtt" as const,
      conexao: mqtt.conexao,
      estado: mqtt.estado,
      pendente: null as Ajuste | null,
      expirou: false,
      publicarLocal: mqtt.publicar,
      ajustarLocal: mqtt.ajustar,
      marcarPendente: (_: Ajuste) => {},
    };
  }

  const confirmado: EstadoDispositivo = {
    ligado: viaBanco.ligado ?? null,
    online: viaBanco.online ?? false,
    cor: viaBanco.cor ?? null,
    brilho: viaBanco.brilho ?? null,
    efeito: viaBanco.efeito ?? null,
    rssi: viaBanco.rssi ?? null,
    heap: viaBanco.heap ?? null,
    uptime: viaBanco.uptime ?? null,
    ip: viaBanco.ip ?? null,
    recebidoEm: viaBanco.recebidoEm ?? null,
  };

  // A intenção pendente cobre o confirmado enquanto a resposta não volta.
  const estado: EstadoDispositivo = pendente
    ? {
        ...confirmado,
        ligado: pendente.ligado ?? confirmado.ligado,
        cor: pendente.cor ?? confirmado.cor,
        brilho: pendente.brilho ?? confirmado.brilho,
        efeito: pendente.efeito ?? confirmado.efeito,
      }
    : confirmado;

  const conexao: EstadoConexao = "desligado";
  return {
    modo: "servidor" as const,
    conexao,
    estado,
    pendente,
    expirou,
    publicarLocal: () => false,
    ajustarLocal: (_: Ajuste) => false,
    marcarPendente,
  };
}
