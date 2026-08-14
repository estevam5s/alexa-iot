import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileText,
  KeyRound,
  Lightbulb,
  Mic,
  Monitor,
  Power,
  Save,
  ShieldAlert,
  TriangleAlert,
  User,
  Zap,
} from "lucide-react";
import { Botao, Campo, Cartao, TituloSecao, Vazio, cn } from "@/components/ui";
import Segredo from "@/components/segredo";
import type { Dispositivo } from "@/lib/tipos";
import { supabase } from "../lib/supabase";
import { useDados } from "../lib/dados";
import { useSessao } from "../lib/sessao";
import {
  abrirExterno,
  autostart,
  autostartLigado,
  avisar,
  naJanela,
} from "../lib/area-de-trabalho";
import { Carregando, Topo } from "../componentes/base";

/**
 * Ajustes.
 *
 * As mesmas seções do painel — conta, Alexa, broker e credenciais do firmware —
 * mais uma que só existe aqui: o comportamento do aplicativo na área de
 * trabalho. Iniciar com o sistema e avisar quando uma placa cai são coisas que
 * uma aba de navegador não tem como fazer.
 */
export default function Ajustes() {
  const { dispositivos, carregando, recarregar } = useDados();
  const { nome, email } = useSessao();

  if (carregando) return <Carregando />;

  return (
    <div className="space-y-8">
      <Topo
        titulo="Ajustes"
        descricao="Conta, credenciais do firmware e comportamento do aplicativo."
        comSeletor={false}
      />

      <section>
        <TituloSecao>Conta</TituloSecao>
        <Cartao>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="flex items-center gap-2 text-[var(--texto-fraco)]">
                <User size={14} />
                Nome
              </dt>
              <dd className="font-medium">{nome || "sem nome"}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--texto-fraco)]">E-mail</dt>
              <dd className="font-medium">{email}</dd>
            </div>
          </dl>
        </Cartao>
      </section>

      <section>
        <TituloSecao>Este aplicativo</TituloSecao>
        <PreferenciasDoAplicativo />
      </section>

      <section>
        <TituloSecao>Alexa</TituloSecao>
        <CredenciaisSinric dispositivos={dispositivos} aoSalvar={recarregar} />
      </section>

      <section>
        <TituloSecao>Broker MQTT</TituloSecao>
        <Cartao className="space-y-3">
          <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-[var(--acento)]" />O broker é o
            Mosquitto da sua VPS, com usuário, senha e ACL por tópico. Este aplicativo não fala
            MQTT: quem publica é o servidor, para a senha do broker não acabar dentro do
            executável, que é tão inspecionável quanto o bundle de uma página. O endereço de cada
            aparelho fica em Dispositivos.
          </p>
        </Cartao>
      </section>

      <section>
        <TituloSecao>Credenciais do firmware</TituloSecao>
        {dispositivos.length > 0 ? (
          <div className="space-y-4">
            {dispositivos.map((d) => (
              <Cartao key={d.id} className="space-y-3">
                <h3 className="flex items-center gap-2 font-medium">
                  <Cpu size={16} className="text-[var(--acento)]" />
                  {d.nome}
                </h3>

                <div className="border-b border-[var(--borda)] pb-4">
                  <SeletorDeSaida dispositivo={d} aoSalvar={recarregar} />
                </div>

                <div className="space-y-2.5">
                  <Segredo rotulo="Namespace MQTT" valor={d.mqtt_base} publico />
                  <Segredo rotulo="Token do dispositivo" valor={d.device_token} />
                  <Segredo rotulo="ID interno" valor={d.id} publico />
                  {d.sinric_device_id && (
                    <Segredo rotulo="Device ID no Sinric" valor={d.sinric_device_id} publico />
                  )}
                </div>

                <p className="flex items-start gap-2 border-t border-[var(--borda)] pt-3 text-xs text-[var(--texto-fraco)]">
                  <KeyRound size={13} className="mt-0.5 shrink-0" />O token vai no firmware e serve
                  para gravar telemetria sem expor a chave de serviço. Se vazar, gere outro com{" "}
                  <code className="font-mono">./scripts/supabase.sh</code> e regrave a placa.
                </p>
              </Cartao>
            ))}
          </div>
        ) : (
          <Cartao>
            <Vazio
              icone={<Cpu size={28} strokeWidth={1.5} />}
              titulo="Nenhum dispositivo"
              texto="Cadastre um dispositivo para gerar as credenciais."
            />
          </Cartao>
        )}
      </section>
    </div>
  );
}

// ------------------------------------------------- preferências da janela

function PreferenciasDoAplicativo() {
  const [comSistema, setComSistema] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    void autostartLigado().then(setComSistema);
  }, []);

  async function alternarInicio(ligar: boolean) {
    setSalvando(true);
    setComSistema(await autostart(ligar));
    setSalvando(false);
  }

  if (!naJanela()) {
    return (
      <Cartao>
        <p className="flex items-start gap-2 text-sm text-[var(--texto-fraco)]">
          <Monitor size={15} className="mt-0.5 shrink-0" />
          Estas opções aparecem quando o aplicativo roda instalado, não no modo de
          desenvolvimento pelo navegador.
        </p>
      </Cartao>
    );
  }

  return (
    <Cartao className="space-y-4">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={comSistema}
          disabled={salvando}
          onChange={(e) => void alternarInicio(e.target.checked)}
          className="mt-0.5 size-4"
        />
        <span>
          <span className="flex items-center gap-2 text-sm font-medium">
            <Power size={14} className="text-[var(--acento)]" />
            Abrir junto com o sistema
          </span>
          <span className="mt-0.5 block text-xs text-[var(--texto-fraco)]">
            O aplicativo inicia recolhido na bandeja. Útil para os avisos de queda chegarem sem
            você precisar lembrar de abrir.
          </span>
        </span>
      </label>

      <div className="border-t border-[var(--borda)] pt-4">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Bell size={14} className="text-[var(--acento)]" />
          Avisos do sistema
        </p>
        <p className="mt-0.5 text-xs text-[var(--texto-fraco)]">
          O aplicativo avisa quando um aparelho cai ou volta. A permissão é pedida na primeira
          vez; se você negou, precisa liberar nas configurações do sistema.
        </p>
        <Botao
          className="mt-2 py-2 text-sm"
          onClick={() => void avisar("AlexaIoT", "É assim que um aviso aparece.")}
        >
          Testar aviso
        </Botao>
      </div>

      <div className="border-t border-[var(--borda)] pt-4">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Monitor size={14} className="text-[var(--acento)]" />
          Fechar a janela
        </p>
        <p className="mt-0.5 text-xs text-[var(--texto-fraco)]">
          Fechar recolhe o aplicativo para a bandeja em vez de encerrar, para os avisos
          continuarem chegando. Para sair de verdade, use o item Sair no menu da bandeja.
        </p>
      </div>
    </Cartao>
  );
}

// ------------------------------------------------------------- tipo de saída

function SeletorDeSaida({
  dispositivo,
  aoSalvar,
}: {
  dispositivo: Dispositivo;
  aoSalvar: () => Promise<void>;
}) {
  const [salvando, setSalvando] = useState(false);

  async function trocar(saida: "rele" | "ws2812") {
    if (saida === dispositivo.saida) return;
    setSalvando(true);
    // O GPIO padrão muda junto: 13 leva dado para a fita, 26 aciona o relé.
    await supabase
      .from("devices")
      .update({ saida, gpio_saida: saida === "ws2812" ? 13 : 26 })
      .eq("id", dispositivo.id);
    await aoSalvar();
    setSalvando(false);
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">Tipo de saída</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            { v: "rele" as const, nome: "Relé", icone: Zap, desc: "Liga e desliga." },
            {
              v: "ws2812" as const,
              nome: "Fita WS2812B",
              icone: Lightbulb,
              desc: "Cor, brilho e efeitos.",
            },
          ]
        ).map((o) => {
          const Icone = o.icone;
          const ativo = dispositivo.saida === o.v;
          return (
            <button
              key={o.v}
              type="button"
              disabled={salvando}
              onClick={() => void trocar(o.v)}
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
      <p className="mt-2 text-xs text-[var(--texto-fraco)]">
        Muda o que este aplicativo mostra e qual firmware gravar. A placa recebe o GPIO novo
        sozinha, em até um minuto.
      </p>
    </div>
  );
}

// ----------------------------------------------------------------- Sinric

function CredenciaisSinric({
  dispositivos,
  aoSalvar,
}: {
  dispositivos: Dispositivo[];
  aoSalvar: () => Promise<void>;
}) {
  const [alvo, setAlvo] = useState(dispositivos[0]?.id ?? "");
  const [aplicarTodos, setAplicarTodos] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const atual = dispositivos.find((d) => d.id === alvo) ?? dispositivos[0];
  if (!atual) return null;

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setOk(null);

    const dados = new FormData(evento.currentTarget);
    const appKey = String(dados.get("app_key") ?? "").trim();
    const appSecret = String(dados.get("app_secret") ?? "").trim();
    const deviceId = String(dados.get("device_id") ?? "").trim();

    if (deviceId && !/^[0-9a-f]{24}$/i.test(deviceId))
      return setErro("O Device ID tem 24 caracteres hexadecimais.");

    setSalvando(true);

    // App Key e Secret são da conta; o Device ID é de cada aparelho e nunca é
    // copiado junto, senão os dois responderiam pelo mesmo device na Alexa.
    const daConta: Record<string, unknown> = {};
    if (appKey) daConta.sinric_app_key = appKey;
    if (appSecret) daConta.sinric_app_secret = appSecret;

    const { error } = await supabase
      .from("devices")
      .update({ ...daConta, sinric_device_id: deviceId || null })
      .eq("id", atual.id);

    if (!error && aplicarTodos && Object.keys(daConta).length > 0) {
      const outros = dispositivos.filter((d) => d.id !== atual.id).map((d) => d.id);
      if (outros.length > 0) await supabase.from("devices").update(daConta).in("id", outros);
    }

    setSalvando(false);
    if (error) return setErro(error.message);

    setOk("Credenciais salvas. A placa aplica em até um minuto e reinicia sozinha.");
    await aoSalvar();
  }

  return (
    <Cartao className="space-y-5">
      <div className="flex items-start gap-2">
        <Mic size={16} className="mt-0.5 shrink-0 text-[var(--acento)]" />
        <div>
          <h3 className="text-sm font-medium">Conta do Sinric Pro</h3>
          <p className="text-xs text-[var(--texto-fraco)]">
            É a ponte com a Alexa. Ao trocar de conta, cole aqui as chaves novas.
          </p>
        </div>
      </div>

      {dispositivos.length > 1 && (
        <div>
          <span className="mb-1.5 block text-sm font-medium">Aparelho</span>
          <div className="flex flex-wrap gap-2">
            {dispositivos.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setAlvo(d.id)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-sm transition-colors",
                  d.id === atual.id
                    ? "border-[var(--acento)] bg-[color-mix(in_srgb,var(--acento)_8%,transparent)] font-medium"
                    : "border-[var(--borda)] text-[var(--texto-fraco)] hover:border-[var(--texto-fraco)]",
                )}
              >
                {d.nome}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={enviar} className="space-y-4">
        <Campo
          rotulo="App Key"
          name="app_key"
          key={`k-${atual.id}`}
          defaultValue={atual.sinric_app_key ?? ""}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
          autoComplete="off"
          dica="Em Credentials > App Key and Secret, no portal."
        />

        <Campo
          rotulo="App Secret"
          name="app_secret"
          type="password"
          placeholder="deixe em branco para manter o atual"
          autoComplete="new-password"
          dica="Só é mostrado uma vez no portal. Guarde ao criar."
        />

        <Campo
          rotulo="Device ID"
          name="device_id"
          key={`d-${atual.id}`}
          defaultValue={atual.sinric_device_id ?? ""}
          placeholder="24 caracteres hexadecimais"
          autoComplete="off"
          dica="Aparece no card do aparelho, na lista de Devices."
        />

        {dispositivos.length > 1 && (
          <label className="flex items-start gap-2.5 rounded-lg border border-[var(--borda)] px-3 py-2.5">
            <input
              type="checkbox"
              checked={aplicarTodos}
              onChange={(e) => setAplicarTodos(e.target.checked)}
              className="mt-0.5 size-4"
            />
            <span>
              <span className="block text-sm font-medium">
                Usar estas chaves em todos os aparelhos
              </span>
              <span className="block text-xs text-[var(--texto-fraco)]">
                App Key e App Secret são da conta, não do aparelho. O Device ID continua
                individual e não é copiado.
              </span>
            </span>
          </label>
        )}

        {erro && (
          <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            {erro}
          </p>
        )}
        {ok && (
          <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
            {ok}
          </p>
        )}

        <Botao type="submit" variante="primario" disabled={salvando}>
          <Save size={16} />
          {salvando ? "Salvando..." : "Salvar credenciais"}
        </Botao>
      </form>

      <div className="space-y-2 border-t border-[var(--borda)] pt-4">
        <p className="flex items-start gap-2 text-xs text-[var(--texto-fraco)]">
          <TriangleAlert size={13} className="mt-0.5 shrink-0 text-[var(--acento)]" />A placa busca
          a configuração a cada minuto e aplica sozinha, reiniciando. Não é preciso cabo nem
          regravar o firmware.
        </p>
        <p className="flex items-start gap-2 text-xs text-[var(--texto-fraco)]">
          <FileText size={13} className="mt-0.5 shrink-0" />
          <span>
            Vai mudar de conta inteira? O roteiro completo está em{" "}
            <code className="font-mono text-[11px]">docs/trocar-conta-sinric.md</code>, no
            repositório: ele inclui o que fazer do lado da Alexa.
          </span>
        </p>
        <button
          type="button"
          onClick={() => abrirExterno("https://portal.sinric.pro/credential/list")}
          className="flex items-center gap-1.5 text-xs text-[var(--texto-fraco)] underline underline-offset-4 hover:text-[var(--texto)]"
        >
          <ExternalLink size={12} />
          Abrir as credenciais no portal do Sinric Pro
        </button>
      </div>
    </Cartao>
  );
}
