// Consultas auxiliares. O estado do dispositivo em si vive em dispositivo.tsx,
// num provedor único, porque várias telas o usam ao mesmo tempo.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Agendamento, Cena, Comando, Evento, Pino, Telemetria } from "./tipos";

export function usePinos(deviceId: string | undefined, saida: string | undefined) {
  const [pinos, setPinos] = useState<Pino[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    if (!deviceId || !saida) return;
    let vivo = true;

    supabase
      .from("device_pins")
      .select("*")
      .eq("device_id", deviceId)
      .eq("saida", saida)
      .order("ordem")
      .then(({ data }) => {
        if (!vivo) return;
        setPinos((data as Pino[]) ?? []);
        setCarregando(false);
      });

    return () => {
      vivo = false;
    };
  }, [deviceId, saida]);

  return { pinos, carregando };
}

export function useHistorico() {
  const [comandos, setComandos] = useState<Comando[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    const [{ data: c }, { data: e }] = await Promise.all([
      supabase.from("commands").select("*").order("criado_em", { ascending: false }).limit(40),
      supabase.from("events").select("*").order("criado_em", { ascending: false }).limit(40),
    ]);
    setComandos((c as Comando[]) ?? []);
    setEventos((e as Evento[]) ?? []);
    setCarregando(false);
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  return { comandos, eventos, carregando, recarregar: carregar };
}

export function useTelemetria(deviceId: string | undefined, limite = 40) {
  const [leituras, setLeituras] = useState<Telemetria[]>([]);

  useEffect(() => {
    if (!deviceId) return;
    let vivo = true;

    supabase
      .from("telemetry")
      .select("*")
      .eq("device_id", deviceId)
      .order("criado_em", { ascending: false })
      .limit(limite)
      .then(({ data }) => {
        if (vivo) setLeituras(((data as Telemetria[]) ?? []).reverse());
      });

    return () => {
      vivo = false;
    };
  }, [deviceId, limite]);

  return leituras;
}

/** Agendamentos e cenas do dispositivo. */
export function useAgenda(deviceId: string | undefined) {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [cenas, setCenas] = useState<Cena[]>([]);
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    if (!deviceId) return;
    const [{ data: a }, { data: c }] = await Promise.all([
      supabase.from("schedules").select("*").eq("device_id", deviceId).order("horario"),
      supabase.from("scenes").select("*").eq("device_id", deviceId).order("ordem"),
    ]);
    setAgendamentos((a as Agendamento[]) ?? []);
    setCenas((c as Cena[]) ?? []);
    setCarregando(false);
  }, [deviceId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const alternar = useCallback(
    async (id: string, ativo: boolean) => {
      await supabase.from("schedules").update({ ativo }).eq("id", id);
      await carregar();
    },
    [carregar],
  );

  const apagar = useCallback(
    async (id: string) => {
      await supabase.from("schedules").delete().eq("id", id);
      await carregar();
    },
    [carregar],
  );

  return { agendamentos, cenas, carregando, recarregar: carregar, alternar, apagar };
}
