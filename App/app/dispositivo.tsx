import { useEffect, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Check,
  Cpu,
  Lightbulb,
  MapPin,
  Mic,
  Radio,
  Save,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react-native";
import { supabase } from "../lib/supabase";
import { useDispositivo } from "../lib/dispositivo";
import { espaco, raio, useTema } from "../lib/tema";
import { Botao, Cartao, Campo, Carregando, Linha, Selo, Texto, Titulo, Vazio } from "../components/ui";
import EstadoConfig from "../components/estado-config";
import AtualizarPlaca from "../components/atualizar-placa";
import ReconhecerPlaca from "../components/reconhecer-placa";
import SeletorDeDispositivo from "../components/seletor-dispositivo";
import type { Dispositivo } from "../lib/tipos";

/**
 * Configuração do dispositivo pelo celular.
 *
 * Trocar de roteador ou refazer a credencial da Alexa acontece longe do
 * computador. Poder ajustar isso pelo telefone evita ter que voltar para a
 * bancada só para editar um arquivo.
 */
export default function Dispositivos() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();
  const { dispositivo, carregando, recarregar } = useDispositivo();
  const [atualizando, setAtualizando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [editando, setEditando] = useState(false);

  const [form, setForm] = useState({
    nome: "",
    local: "",
    wifi_ssid: "",
    wifi_senha: "",
    sinric_device_id: "",
    sinric_app_key: "",
    sinric_app_secret: "",
    mqtt_host: "",
    mqtt_porta: "1883",
    mqtt_usuario: "",
    mqtt_senha: "",
    gpio_saida: "26",
    num_leds: "60",
  });

  useEffect(() => {
    if (!dispositivo) return;
    setForm({
      nome: dispositivo.nome,
      local: dispositivo.local ?? "",
      wifi_ssid: dispositivo.wifi_ssid ?? "",
      wifi_senha: "",
      sinric_device_id: dispositivo.sinric_device_id ?? "",
      sinric_app_key: dispositivo.sinric_app_key ?? "",
      sinric_app_secret: "",
      mqtt_host: dispositivo.mqtt_host ?? "",
      mqtt_porta: String(dispositivo.mqtt_porta ?? 1883),
      mqtt_usuario: dispositivo.mqtt_usuario ?? "",
      mqtt_senha: "",
      gpio_saida: String(dispositivo.gpio_saida ?? 26),
      num_leds: String(dispositivo.num_leds ?? 60),
    });
  }, [dispositivo]);

  async function puxar() {
    setAtualizando(true);
    await recarregar();
    setAtualizando(false);
  }

  async function salvar() {
    if (!dispositivo) return;

    const gpio = Number(form.gpio_saida);
    if (Number.isNaN(gpio) || gpio < 0 || gpio > 39) {
      Alert.alert("GPIO inválido", "Escolha um número entre 0 e 39.");
      return;
    }
    if ([6, 7, 8, 9, 10, 11].includes(gpio)) {
      Alert.alert("GPIO reservado", "Os pinos 6 a 11 são usados pela memória flash.");
      return;
    }
    if (gpio >= 34) {
      Alert.alert("GPIO só de entrada", "Os pinos 34 a 39 não funcionam como saída.");
      return;
    }

    // Campo de senha em branco significa "manter", não "apagar": o app nunca
    // recebe a senha atual de volta.
    const dados: Record<string, unknown> = {
      nome: form.nome.trim(),
      local: form.local.trim() || null,
      wifi_ssid: form.wifi_ssid.trim() || null,
      sinric_device_id: form.sinric_device_id.trim() || null,
      sinric_app_key: form.sinric_app_key.trim() || null,
      mqtt_host: form.mqtt_host.trim(),
      mqtt_porta: Number(form.mqtt_porta) || 1883,
      mqtt_usuario: form.mqtt_usuario.trim() || null,
      gpio_saida: gpio,
      num_leds: Number(form.num_leds) || 60,
    };
    if (form.wifi_senha) dados.wifi_senha = form.wifi_senha;
    if (form.sinric_app_secret) dados.sinric_app_secret = form.sinric_app_secret;
    if (form.mqtt_senha) dados.mqtt_senha = form.mqtt_senha;

    setSalvando(true);
    const { error } = await supabase.from("devices").update(dados).eq("id", dispositivo.id);
    setSalvando(false);

    if (error) {
      Alert.alert("Não deu certo", error.message);
      return;
    }

    setEditando(false);
    await recarregar();
    Alert.alert(
      "Configuração salva",
      "A placa busca a configuração a cada minuto e aplica sozinha, reiniciando. Não precisa de cabo nem de regravar o firmware.",
    );
  }

  if (carregando) return <Carregando />;

  const ehFita = dispositivo?.saida === "ws2812";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: cores.fundo }}
      contentContainerStyle={{
        padding: espaco.lg,
        paddingTop: espaco.lg,
        paddingBottom: espaco.xxl,
        gap: espaco.lg,
      }}
      refreshControl={
        <RefreshControl refreshing={atualizando} onRefresh={puxar} tintColor={cores.acento} />
      }
      keyboardShouldPersistTaps="handled"
    >
      <Texto fraco tamanho={14}>
        Rede, credenciais e hardware. Mudou o roteador? Ajuste aqui.
      </Texto>

      {/* Esta tela é empilhada, sem o cabeçalho das abas: o seletor vem junto. */}
      <SeletorDeDispositivo />

      {!dispositivo ? (
        <Cartao>
          <Vazio
            icone={<Cpu size={32} strokeWidth={1.5} color={cores.textoFraco} />}
            titulo="Nenhum dispositivo"
            texto="Cadastre pelo painel web para configurá-lo por aqui."
          />
        </Cartao>
      ) : !editando ? (
        <>
          <Cartao>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: espaco.md,
                marginBottom: espaco.sm,
              }}
            >
              <View style={{ flex: 1 }}>
                <Texto tamanho={17} peso="600">
                  {dispositivo.nome}
                </Texto>
                <Texto fraco tamanho={13}>
                  {dispositivo.placa}
                </Texto>
              </View>
              {dispositivo.status === "online" ? (
                <Selo tom="aceso">
                  <Wifi size={11} color={cores.aceso} /> online
                </Selo>
              ) : (
                <Selo>
                  <WifiOff size={11} color={cores.textoFraco} /> {dispositivo.status}
                </Selo>
              )}
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: espaco.sm }}>
              <Selo tom="alerta">
                {ehFita ? (
                  <Lightbulb size={10} color={cores.acento} />
                ) : (
                  <Zap size={10} color={cores.acento} />
                )}
                {ehFita ? `WS2812B, ${dispositivo.num_leds} LEDs` : "relé"}
              </Selo>
              <Selo>GPIO {dispositivo.gpio_saida}</Selo>
              {dispositivo.local && (
                <Selo>
                  <MapPin size={10} color={cores.textoFraco} /> {dispositivo.local}
                </Selo>
              )}
            </View>

            <Linha
              rotulo="Wi-Fi"
              valor={dispositivo.wifi_ssid ?? "não configurado"}
              icone={<Wifi size={14} color={cores.textoFraco} />}
            />
            <Linha
              rotulo="Broker"
              valor={`${dispositivo.mqtt_host}:${dispositivo.mqtt_porta}`}
              icone={<Radio size={14} color={cores.textoFraco} />}
            />
            <Linha
              rotulo="Alexa"
              valor={dispositivo.sinric_device_id ?? "não vinculado"}
              icone={<Mic size={14} color={cores.textoFraco} />}
            />
          </Cartao>

          <ReconhecerPlaca dispositivo={dispositivo} />

          <EstadoConfig dispositivo={dispositivo} />

          <Botao variante="primario" onPress={() => setEditando(true)}>
            Configurar dispositivo
          </Botao>

          <View style={{ gap: espaco.md }}>
            <Titulo>Levar a mudança até a placa</Titulo>
            <AtualizarPlaca dispositivo={dispositivo} />
          </View>
        </>
      ) : (
        <>
          <Cartao>
            <Titulo>Identificação</Titulo>
            <Campo
              rotulo="Nome"
              value={form.nome}
              onChangeText={(v) => setForm({ ...form, nome: v })}
            />
            <Campo
              rotulo="Onde fica"
              value={form.local}
              onChangeText={(v) => setForm({ ...form, local: v })}
              placeholder="Quarto, bancada"
            />
          </Cartao>

          <Cartao>
            <Titulo>Rede Wi-Fi</Titulo>
            <Texto fraco tamanho={12} style={{ marginBottom: espaco.md }}>
              O ESP32 só enxerga redes de 2.4 GHz.
            </Texto>
            <Campo
              rotulo="Nome da rede"
              value={form.wifi_ssid}
              onChangeText={(v) => setForm({ ...form, wifi_ssid: v })}
              autoCapitalize="none"
            />
            <Campo
              rotulo="Senha da rede"
              value={form.wifi_senha}
              onChangeText={(v) => setForm({ ...form, wifi_senha: v })}
              secureTextEntry
              placeholder="deixe em branco para manter"
              dica="Em branco mantém a senha atual."
            />
          </Cartao>

          <Cartao>
            <Titulo>Alexa, via Sinric Pro</Titulo>
            <Campo
              rotulo="Device ID"
              value={form.sinric_device_id}
              onChangeText={(v) => setForm({ ...form, sinric_device_id: v })}
              autoCapitalize="none"
              dica="Para cor por voz, o device precisa ser do tipo Light."
            />
            <Campo
              rotulo="App Key"
              value={form.sinric_app_key}
              onChangeText={(v) => setForm({ ...form, sinric_app_key: v })}
              autoCapitalize="none"
            />
            <Campo
              rotulo="App Secret"
              value={form.sinric_app_secret}
              onChangeText={(v) => setForm({ ...form, sinric_app_secret: v })}
              secureTextEntry
              placeholder="deixe em branco para manter"
            />
          </Cartao>

          <Cartao>
            <Titulo>Broker MQTT</Titulo>
            <Campo
              rotulo="Endereço"
              value={form.mqtt_host}
              onChangeText={(v) => setForm({ ...form, mqtt_host: v })}
              autoCapitalize="none"
            />
            <Campo
              rotulo="Porta"
              value={form.mqtt_porta}
              onChangeText={(v) => setForm({ ...form, mqtt_porta: v })}
              keyboardType="number-pad"
            />
            <Campo
              rotulo="Usuário"
              value={form.mqtt_usuario}
              onChangeText={(v) => setForm({ ...form, mqtt_usuario: v })}
              autoCapitalize="none"
            />
            <Campo
              rotulo="Senha"
              value={form.mqtt_senha}
              onChangeText={(v) => setForm({ ...form, mqtt_senha: v })}
              secureTextEntry
              placeholder="deixe em branco para manter"
            />
          </Cartao>

          <Cartao>
            <Titulo>Hardware</Titulo>
            <Campo
              rotulo={ehFita ? "GPIO de dados" : "GPIO do relé"}
              value={form.gpio_saida}
              onChangeText={(v) => setForm({ ...form, gpio_saida: v })}
              keyboardType="number-pad"
              dica={ehFita ? "13 é o padrão." : "26 é o padrão."}
            />
            {ehFita && (
              <Campo
                rotulo="Quantidade de LEDs"
                value={form.num_leds}
                onChangeText={(v) => setForm({ ...form, num_leds: v })}
                keyboardType="number-pad"
              />
            )}
            <Texto fraco tamanho={12}>
              O tipo de saída, relé ou fita, muda em Ajustes.
            </Texto>
          </Cartao>

          <View style={{ flexDirection: "row", gap: espaco.sm }}>
            <Botao
              variante="primario"
              onPress={salvar}
              carregando={salvando}
              style={{ flex: 1 }}
            >
              <Save size={16} color={cores.fundo} />
              Salvar
            </Botao>
            <Botao onPress={() => setEditando(false)} style={{ flex: 1 }}>
              Cancelar
            </Botao>
          </View>

          <Cartao>
            <View style={{ flexDirection: "row", gap: espaco.sm }}>
              <Check size={15} color={cores.acento} style={{ marginTop: 2 }} />
              <Texto fraco tamanho={13} style={{ flex: 1 }}>
                O que você salva aqui é a configuração desejada. Para valer no firmware,
                gere o secrets.h no painel web e regrave a placa.
              </Texto>
            </View>
          </Cartao>
        </>
      )}
    </ScrollView>
  );
}
