"use client";

import mqtt, { type MqttClient } from "mqtt";
import { useEffect, useRef, useState } from "react";
import { topicos } from "@/lib/tipos";

export type EstadoConexao = "conectando" | "conectado" | "erro" | "desligado";

export type EstadoDispositivo = {
  ligado: boolean | null;
  online: boolean;
  cor: string | null;
  brilho: number | null;
  efeito: string | null;
  rssi: number | null;
  heap: number | null;
  uptime: number | null;
  ip: string | null;
  recebidoEm: number | null;
};

const VAZIO: EstadoDispositivo = {
  ligado: null,
  online: false,
  cor: null,
  brilho: null,
  efeito: null,
  rssi: null,
  heap: null,
  uptime: null,
  ip: null,
  recebidoEm: null,
};

/** O que dá para pedir ao dispositivo numa mensagem só. */
export type Ajuste = {
  ligado?: boolean;
  cor?: string;
  brilho?: number;
  efeito?: string;
};

/**
 * Conecta ao broker por WebSocket e acompanha um dispositivo.
 *
 * O ESP32 publica estado e telemetria com retain, então a página já abre
 * sabendo como as coisas estão, sem esperar a próxima mensagem. A presença usa
 * o Last Will do MQTT: se a placa cair sem avisar, o broker publica "offline"
 * sozinho.
 */
export function useMqtt(mqttBase: string | null) {
  const [conexao, setConexao] = useState<EstadoConexao>("desligado");
  const [estado, setEstado] = useState<EstadoDispositivo>(VAZIO);
  const clienteRef = useRef<MqttClient | null>(null);

  useEffect(() => {
    if (!mqttBase) return;

    const url = process.env.NEXT_PUBLIC_MQTT_URL;
    if (!url) {
      setConexao("erro");
      return;
    }

    const t = topicos(mqttBase);
    setConexao("conectando");

    const cliente = mqtt.connect(url, {
      clientId: `painel-${Math.random().toString(16).slice(2, 10)}`,
      username: process.env.NEXT_PUBLIC_MQTT_USER,
      password: process.env.NEXT_PUBLIC_MQTT_PASS,
      keepalive: 30,
      reconnectPeriod: 3000,
      connectTimeout: 8000,
      clean: true,
    });
    clienteRef.current = cliente;

    cliente.on("connect", () => {
      setConexao("conectado");
      cliente.subscribe([t.estado, t.telemetria, t.presenca], { qos: 1 });
    });

    cliente.on("message", (topico, buffer) => {
      const texto = buffer.toString();

      if (topico === t.presenca) {
        setEstado((e) => ({ ...e, online: texto === "online", recebidoEm: Date.now() }));
        return;
      }

      let dados: Record<string, unknown>;
      try {
        dados = JSON.parse(texto);
      } catch {
        // O tópico de estado também aceita texto puro: "on" ou "off".
        setEstado((e) => ({ ...e, ligado: texto === "on", recebidoEm: Date.now() }));
        return;
      }

      setEstado((e) => ({
        ...e,
        ligado: typeof dados.ligado === "boolean" ? dados.ligado : e.ligado,
        cor: typeof dados.cor === "string" ? dados.cor.toUpperCase() : e.cor,
        brilho: typeof dados.brilho === "number" ? dados.brilho : e.brilho,
        efeito: typeof dados.efeito === "string" ? dados.efeito : e.efeito,
        rssi: typeof dados.rssi === "number" ? dados.rssi : e.rssi,
        heap: typeof dados.heap === "number" ? dados.heap : e.heap,
        uptime: typeof dados.uptime === "number" ? dados.uptime : e.uptime,
        ip: typeof dados.ip === "string" ? dados.ip : e.ip,
        online: true,
        recebidoEm: Date.now(),
      }));
    });

    cliente.on("error", () => setConexao("erro"));
    cliente.on("close", () => setConexao((c) => (c === "conectado" ? "conectando" : c)));

    return () => {
      cliente.end(true);
      clienteRef.current = null;
    };
  }, [mqttBase]);

  /** Publica direto do navegador. Caminho mais curto, latência menor. */
  function publicar(acao: "ligar" | "desligar" | "alternar") {
    const cliente = clienteRef.current;
    if (!cliente || !mqttBase) return false;
    cliente.publish(topicos(mqttBase).comando, acao, { qos: 1 });
    return true;
  }

  /** Manda cor, brilho e efeito de uma vez, para a fita não piscar entre eles. */
  function ajustar(ajuste: Ajuste) {
    const cliente = clienteRef.current;
    if (!cliente || !mqttBase) return false;
    cliente.publish(topicos(mqttBase).comando, JSON.stringify(ajuste), { qos: 1 });

    // Reflete na hora para o controle não parecer travado enquanto a mensagem
    // vai e o estado volta.
    setEstado((e) => ({
      ...e,
      ligado: ajuste.ligado ?? e.ligado,
      cor: ajuste.cor ?? e.cor,
      brilho: ajuste.brilho ?? e.brilho,
      efeito: ajuste.efeito ?? e.efeito,
    }));
    return true;
  }

  return { conexao, estado, publicar, ajustar };
}
