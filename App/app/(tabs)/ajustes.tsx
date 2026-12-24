import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Check,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  Lightbulb,
  LogOut,
  Cable,
  ChevronRight,
  Radio,
  ShieldAlert,
  User,
  Zap,
} from "lucide-react-native";
import { Link } from "expo-router";
import { supabase } from "../../lib/supabase";
import { useDispositivo } from "../../lib/dispositivo";
import { useSessao } from "../../lib/sessao";
import { espaco, raio, useTema } from "../../lib/tema";
import Cabecalho from "../../components/cabecalho";
import { Botao, Cartao, Carregando, Linha, Texto, Titulo } from "../../components/ui";

function Segredo({
  rotulo,
  valor,
  publico,
}: {
  rotulo: string;
  valor: string;
  publico?: boolean;
}) {
  const { cores } = useTema();
  const [visivel, setVisivel] = useState(Boolean(publico));
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    await Clipboard.setStringAsync(valor);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1600);
  }

  return (
    <View style={{ marginBottom: espaco.md }}>
      <Texto fraco tamanho={12} style={{ marginBottom: 4 }}>
        {rotulo}
      </Texto>
      <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.sm }}>
        <View
          style={{
            flex: 1,
            backgroundColor: cores.superficie2,
            borderRadius: raio.sm,
            paddingHorizontal: espaco.sm,
            paddingVertical: 8,
          }}
        >
          <Texto tamanho={12} numberOfLines={1}>
            {visivel ? valor : "•".repeat(Math.min(valor.length, 28))}
          </Texto>
        </View>
        {!publico && (
          <Pressable onPress={() => setVisivel((v) => !v)} hitSlop={8}>
            {visivel ? (
              <EyeOff size={16} color={cores.textoFraco} />
            ) : (
              <Eye size={16} color={cores.textoFraco} />
            )}
          </Pressable>
        )}
        <Pressable onPress={copiar} hitSlop={8}>
          {copiado ? (
            <Check size={16} color={cores.aceso} />
          ) : (
            <Copy size={16} color={cores.textoFraco} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

export default function Ajustes() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { sessao, nome, sair } = useSessao();
  const { dispositivo, carregando, recarregar } = useDispositivo();
  const [trocando, setTrocando] = useState(false);

  async function trocarSaida(saida: "rele" | "ws2812") {
    if (!dispositivo || dispositivo.saida === saida) return;
    setTrocando(true);
    const { error } = await supabase.from("devices").update({ saida }).eq("id", dispositivo.id);
    setTrocando(false);
    if (error) Alert.alert("Não deu certo", error.message);
    else await recarregar();
  }

  function confirmarSaida() {
    Alert.alert("Sair da conta", "Você vai precisar entrar de novo.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Sair",
        style: "destructive",
        onPress: async () => {
          await sair();
          router.replace("/entrar");
        },
      },
    ]);
  }

  if (carregando) return <Carregando />;

  const OPCOES = [
    { valor: "rele" as const, nome: "Relé", icone: Zap, desc: "Liga e desliga. Firmware luz-completo." },
    {
      valor: "ws2812" as const,
      nome: "Fita WS2812B",
      icone: Lightbulb,
      desc: "Cor, brilho e efeitos. Firmware luz-rgb.",
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{
        padding: espaco.lg,
        paddingTop: insets.top + espaco.md,
        paddingBottom: espaco.xxl,
        gap: espaco.lg,
      }}
    >
      <Cabecalho titulo="Ajustes" subtitulo="Conta, Sinric e tipo de saída." />

      <Cartao style={{ paddingVertical: espaco.sm }}>
        {[
          { href: "/dispositivo" as const, icone: Cpu, titulo: "Dispositivo", sub: "rede, credenciais e hardware" },
          { href: "/ligacao" as const, icone: Cable, titulo: "Ligação", sub: "pinagem, montagem e diagnóstico" },
        ].map((l) => {
          const Icone = l.icone;
          return (
            <Link key={l.href} href={l.href} asChild>
              <Pressable
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: espaco.md,
                  paddingVertical: espaco.md,
                }}
              >
                <Icone size={18} color={cores.acento} />
                <View style={{ flex: 1 }}>
                  <Texto peso="500" tamanho={15}>
                    {l.titulo}
                  </Texto>
                  <Texto fraco tamanho={12}>
                    {l.sub}
                  </Texto>
                </View>
                <ChevronRight size={17} color={cores.textoFraco} />
              </Pressable>
            </Link>
          );
        })}
      </Cartao>

      <Cartao>
        <Titulo>Conta</Titulo>
        <Linha rotulo="Nome" valor={nome} icone={<User size={14} color={cores.textoFraco} />} />
        <Linha rotulo="E-mail" valor={sessao?.user?.email ?? "-"} />
      </Cartao>

      {dispositivo && (
        <>
          <Cartao>
            <Titulo>Tipo de saída</Titulo>
            <Texto fraco tamanho={12} style={{ marginBottom: espaco.md }}>
              Troque depois de gravar o firmware correspondente. É isto que decide se
              aparecem os controles de cor.
            </Texto>
            <View style={{ gap: espaco.sm }}>
              {OPCOES.map((o) => {
                const Icone = o.icone;
                const ativo = dispositivo.saida === o.valor;
                return (
                  <Pressable
                    key={o.valor}
                    disabled={trocando}
                    onPress={() => trocarSaida(o.valor)}
                    style={{
                      flexDirection: "row",
                      gap: espaco.sm,
                      padding: espaco.md,
                      borderRadius: raio.md,
                      borderWidth: StyleSheet.hairlineWidth * 2,
                      borderColor: ativo ? cores.acento : cores.borda,
                      backgroundColor: ativo ? `${cores.acento}14` : "transparent",
                      opacity: trocando ? 0.6 : 1,
                    }}
                  >
                    <Icone size={16} color={cores.textoFraco} style={{ marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Texto peso="500" tamanho={14}>
                          {o.nome}
                        </Texto>
                        {ativo && <Check size={13} color={cores.aceso} />}
                      </View>
                      <Texto fraco tamanho={12}>
                        {o.desc}
                      </Texto>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </Cartao>

          <Cartao>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: espaco.md }}
            >
              <Cpu size={15} color={cores.acento} />
              <Texto peso="600" tamanho={15}>
                {dispositivo.nome}
              </Texto>
            </View>
            <Segredo rotulo="Namespace MQTT" valor={dispositivo.mqtt_base} publico />
            <Segredo rotulo="Token do dispositivo" valor={dispositivo.device_token} />
            {dispositivo.sinric_device_id && (
              <Segredo rotulo="Device ID no Sinric" valor={dispositivo.sinric_device_id} publico />
            )}
          </Cartao>

          <Cartao>
            <Titulo>Como o comando viaja</Titulo>
            <View style={{ flexDirection: "row", gap: espaco.sm }}>
              <Radio size={15} color={cores.textoFraco} style={{ marginTop: 2 }} />
              <Texto fraco tamanho={13} style={{ flex: 1 }}>
                O app não fala MQTT direto. Ele chama a API do painel, que publica no broker
                com uma credencial que nunca sai do servidor. A resposta volta pelo Realtime
                do Supabase.
              </Texto>
            </View>
            <View style={{ flexDirection: "row", gap: espaco.sm, marginTop: espaco.sm }}>
              <ShieldAlert size={15} color={cores.acento} style={{ marginTop: 2 }} />
              <Texto fraco tamanho={13} style={{ flex: 1 }}>
                Por isso o app precisa de internet mesmo estando na mesma rede da placa.
              </Texto>
            </View>
          </Cartao>
        </>
      )}

      <Botao onPress={confirmarSaida}>
        <LogOut size={16} color={cores.texto} />
        Sair da conta
      </Botao>
    </ScrollView>
  );
}
