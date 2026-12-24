import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Lightbulb,
  MapPin,
  Mic,
  Pencil,
  Plus,
  Radio,
  Save,
  Trash2,
  UploadCloud,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { Botao, Campo, Cartao, Selo, Vazio, cn } from "@/components/ui";
import EstadoConfig from "@/components/estado-config";
import AtualizarPlaca from "@/components/atualizar-placa";
import ReconhecerPlaca from "@/components/reconhecer-placa";
import type { Dispositivo } from "@/lib/tipos";
import { supabase } from "../lib/supabase";
import { useDados } from "../lib/dados";
import { ponteNativa } from "../lib/maquina";
import { Carregando, Topo, quando } from "../componentes/base";

/**
 * Cadastro e configuração dos aparelhos.
 *
 * As mesmas seções do painel, gravando direto no banco em vez de passar por
 * ação de servidor. Vale de novo o cuidado que o painel documenta: campo em
 * branco significa "não mexer", nunca "apagar". O formulário nunca recebe as
 * senhas de volta, então tratá-las como vazias apagaria o que existe — foi
 * exatamente assim que uma placa já ficou tentando conectar sem senha.
 */

export default function Dispositivos() {
  const { dispositivos, carregando, recarregar } = useDados();
  const [criando, setCriando] = useState(false);
  // Clicar numa rede reconhecida abre o formulário já com o SSID digitado. É o
  // único uso da lista: errar o nome da rede é o motivo mais comum de a placa
  // sumir depois de uma troca de configuração.
  const [ssidSugerido, setSsidSugerido] = useState<string | undefined>(undefined);

  if (carregando) return <Carregando />;

  return (
    <div className="space-y-8">
      <Topo
        titulo="Dispositivos"
        descricao="Cadastro, rede, credenciais e o que a placa já aplicou."
        comSeletor={false}
        acao={
          !criando && (
            <Botao variante="primario" onClick={() => setCriando(true)}>
              <Plus size={16} />
              Novo dispositivo
            </Botao>
          )
        }
      />

      <ReconhecerPlaca
        ponte={ponteNativa}
        aoEscolherRede={(ssid) => {
          setSsidSugerido(ssid);
          setCriando(true);
        }}
      />

      {criando && (
        <Cartao>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Novo dispositivo</h2>
            <button
              type="button"
              onClick={() => setCriando(false)}
              className="rounded-lg p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)]"
              aria-label="Fechar"
            >
              <X size={16} />
            </button>
          </div>
          <Formulario
            ssidInicial={ssidSugerido}
            aoConcluir={async () => {
              setCriando(false);
              setSsidSugerido(undefined);
              await recarregar();
            }}
            aoFechar={() => {
              setCriando(false);
              setSsidSugerido(undefined);
            }}
          />
        </Cartao>
      )}

      {dispositivos.length === 0 && !criando ? (
        <Cartao>
          <Vazio
            icone={<Cpu size={32} strokeWidth={1.5} />}
            titulo="Nenhum dispositivo cadastrado"
            texto="Cadastre o ESP32 para controlar, agendar e ver a telemetria dele."
          />
        </Cartao>
      ) : (
        <div className="grid gap-4 2xl:grid-cols-2">
          {dispositivos.map((d) => (
            <CartaoDispositivo key={d.id} dispositivo={d} aoMudar={recarregar} />
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ cartão

function CartaoDispositivo({
  dispositivo,
  aoMudar,
}: {
  dispositivo: Dispositivo;
  aoMudar: () => Promise<void>;
}) {
  const [editando, setEditando] = useState(false);
  const [secrets, setSecrets] = useState<string | null>(null);
  const [atualizar, setAtualizar] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [apagando, setApagando] = useState(false);

  const ehFita = dispositivo.saida === "ws2812";

  async function mostrarSecrets() {
    const { data, error } = await supabase.rpc("gerar_secrets", { p_device: dispositivo.id });
    setSecrets(error ? `// ${error.message}` : (data as string));
  }

  async function copiar() {
    if (!secrets) return;
    try {
      await navigator.clipboard.writeText(secrets);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Sem permissão de área de transferência: o usuário seleciona à mão.
    }
  }

  async function apagar() {
    const certeza = window.confirm(
      `Apagar "${dispositivo.nome}"? O histórico, a telemetria e os agendamentos dele vão junto.`,
    );
    if (!certeza) return;
    setApagando(true);
    await supabase.from("devices").delete().eq("id", dispositivo.id);
    await aoMudar();
    setApagando(false);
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
        <Formulario
          dispositivo={dispositivo}
          aoConcluir={async () => {
            setEditando(false);
            await aoMudar();
          }}
          aoFechar={() => setEditando(false)}
        />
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
        {[
          {
            icone: <Wifi size={13} />,
            rotulo: "Wi-Fi",
            valor: dispositivo.wifi_ssid ?? "não configurado",
            mono: false,
          },
          {
            icone: <Radio size={13} />,
            rotulo: "Broker",
            valor: `${dispositivo.mqtt_host}:${dispositivo.mqtt_porta}`,
            mono: true,
          },
          {
            icone: <Mic size={13} />,
            rotulo: "Alexa",
            valor: dispositivo.sinric_device_id ?? "não vinculado",
            mono: true,
          },
          {
            icone: null,
            rotulo: "Último contato",
            valor: quando(dispositivo.ultimo_contato),
            mono: false,
          },
        ].map((l) => (
          <div key={l.rotulo} className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-1.5 text-[var(--texto-fraco)]">
              {l.icone}
              {l.rotulo}
            </dt>
            <dd className={cn("truncate", l.mono && "font-mono text-[11px]")}>{l.valor}</dd>
          </div>
        ))}
      </dl>

      <EstadoConfig dispositivo={dispositivo} />

      <div className="flex flex-wrap gap-2 border-t border-[var(--borda)] pt-3">
        <Botao onClick={() => setEditando(true)} className="flex-1 py-2 text-sm">
          <Pencil size={14} />
          Configurar
        </Botao>
        <Botao onClick={() => void mostrarSecrets()} className="flex-1 py-2 text-sm">
          <Download size={14} />
          secrets.h
        </Botao>
        <Botao onClick={() => setAtualizar((v) => !v)} className="flex-1 py-2 text-sm">
          <UploadCloud size={14} />
          Atualizar placa
        </Botao>
        <Botao
          variante="perigo"
          onClick={() => void apagar()}
          disabled={apagando}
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
              <code className="font-mono">
                firmware/{ehFita ? "luz-rgb/secrets-rgb.h" : "luz-completo/secrets-completo.h"}
              </code>
            </p>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => void copiar()}
                className="rounded-md p-1.5 text-[var(--texto-fraco)] hover:bg-[var(--superficie-2)] hover:text-[var(--texto)]"
                title="Copiar"
              >
                {copiado ? <Check size={14} className="text-[var(--aceso)]" /> : <Copy size={14} />}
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
            Você só precisa disto na primeira gravação de uma placa nova. Depois, mudanças de
            rede e credenciais chegam sozinhas pelo painel, sem cabo.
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

// -------------------------------------------------------------- formulário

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

function gerarSlug(nome: string) {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function Formulario({
  dispositivo,
  ssidInicial,
  aoConcluir,
  aoFechar,
}: {
  dispositivo?: Dispositivo;
  /** Rede escolhida no reconhecimento, para não digitar o nome à mão. */
  ssidInicial?: string;
  aoConcluir: () => Promise<void>;
  aoFechar?: () => void;
}) {
  const editando = Boolean(dispositivo);
  const [saida, setSaida] = useState<"rele" | "ws2812">(dispositivo?.saida ?? "rele");
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setErro(null);
    setOk(null);

    const dados = new FormData(evento.currentTarget);
    const texto = (chave: string) => {
      const v = String(dados.get(chave) ?? "").trim();
      return v === "" ? null : v;
    };
    const numero = (chave: string, padrao: number) => {
      const v = String(dados.get(chave) ?? "").trim();
      const n = Number(v);
      return v === "" || Number.isNaN(n) ? padrao : n;
    };

    const nome = texto("nome");
    const gpio = numero("gpio_saida", saida === "ws2812" ? 13 : 26);
    const numLeds = numero("num_leds", 60);
    const porta = numero("mqtt_porta", 1883);

    // As mesmas validações da ação do painel: pinos que não existem ou que
    // travam o boot são erro de configuração, não de solda.
    if (!nome || nome.length < 2) return setErro("Dê um nome com pelo menos 2 caracteres.");
    if (gpio < 0 || gpio > 39) return setErro("O GPIO precisa estar entre 0 e 39.");
    if ([6, 7, 8, 9, 10, 11].includes(gpio))
      return setErro("Os GPIOs 6 a 11 são usados pela memória flash e não podem ser saída.");
    if (gpio >= 34) return setErro("Os GPIOs 34 a 39 são apenas de entrada.");
    if (porta < 1 || porta > 65535) return setErro("Porta MQTT inválida.");
    if (saida === "ws2812" && (numLeds < 1 || numLeds > 1000))
      return setErro("A quantidade de LEDs precisa estar entre 1 e 1000.");

    const campos: Record<string, unknown> = {
      nome,
      descricao: texto("descricao"),
      placa: texto("placa") ?? "ESP32 Freenove WROOM",
      local: texto("local"),
      observacoes: texto("observacoes"),
      saida,
      gpio_saida: gpio,
      rele_ativo_baixo: dados.get("rele_ativo_baixo") === "on",
      num_leds: numLeds,
      wifi_ssid: texto("wifi_ssid"),
      wifi_senha: texto("wifi_senha"),
      sinric_device_id: texto("sinric_device_id"),
      sinric_app_key: texto("sinric_app_key"),
      sinric_app_secret: texto("sinric_app_secret"),
      mqtt_host: texto("mqtt_host") ?? "213.199.54.69",
      mqtt_porta: porta,
      mqtt_usuario: texto("mqtt_usuario"),
      mqtt_senha: texto("mqtt_senha"),
    };

    setEnviando(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (editando) {
      // Senha em branco significa "não mexer": o formulário nunca recebe a
      // senha atual de volta, então enviá-la vazia apagaria o que existe.
      if (!campos.wifi_senha) delete campos.wifi_senha;
      if (!campos.mqtt_senha) delete campos.mqtt_senha;
      if (!campos.sinric_app_secret) delete campos.sinric_app_secret;

      const { error } = await supabase.from("devices").update(campos).eq("id", dispositivo!.id);
      setEnviando(false);
      if (error) return setErro(error.message);

      await supabase.from("events").insert({
        device_id: dispositivo!.id,
        user_id: user?.id,
        tipo: "sistema",
        mensagem: "Configuração do dispositivo atualizada pelo aplicativo de computador.",
      });

      setOk("Configuração salva. A placa aplica em até um minuto, sem precisar de cabo.");
      await aoConcluir();
      return;
    }

    const slug = gerarSlug(nome);
    if (!slug) {
      setEnviando(false);
      return setErro("Use um nome com letras ou números.");
    }

    // Sufixo aleatório no tópico: sem ele, quem soubesse o nome do aparelho
    // poderia publicar comandos no broker.
    const sufixo = crypto.randomUUID().replace(/-/g, "").slice(0, 12);

    const { error } = await supabase.from("devices").insert({
      ...campos,
      user_id: user?.id,
      slug,
      mqtt_base: `estagio/${slug}-${sufixo}`,
    });

    setEnviando(false);
    if (error) {
      return setErro(
        error.code === "23505" ? "Já existe um dispositivo com esse nome." : error.message,
      );
    }

    setOk(`${nome} cadastrado. As credenciais do firmware estão no botão secrets.h.`);
    await aoConcluir();
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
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

      <Secao
        titulo="Hardware"
        descricao="Define o que o aplicativo mostra e qual firmware você vai gravar."
        icone={<Cpu size={15} />}
      >
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          {(
            [
              {
                v: "rele" as const,
                nome: "Relé",
                icone: Zap,
                desc: "Liga e desliga uma fita comum de 12V, ou a cafeteira.",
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
            key={`gpio-${saida}`}
            defaultValue={dispositivo?.gpio_saida ?? (saida === "ws2812" ? 13 : 26)}
            dica={
              saida === "ws2812"
                ? "13 é o padrão. Evite 6 a 11 (flash) e 34 a 39 (só entrada)."
                : "26 é o padrão. Evite 0, 2, 12 e 15, que são strapping pins."
            }
          />
        </div>

        {saida === "ws2812" ? (
          <Campo
            rotulo="Quantidade de LEDs"
            name="num_leds"
            type="number"
            min={1}
            max={1000}
            defaultValue={dispositivo?.num_leds ?? 60}
            dica="Conte os LEDs da sua fita. Declarar mais deixa os efeitos lentos."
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
                Vale para a maioria dos módulos com optoacoplador. Desmarque se o aparelho
                ligar quando você mandar desligar.
              </span>
            </span>
          </label>
        )}
      </Secao>

      <Secao
        titulo="Rede Wi-Fi"
        descricao="O ESP32 só enxerga redes de 2.4 GHz. A placa aplica a mudança sozinha, em até um minuto."
        icone={<Wifi size={15} />}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            rotulo="Nome da rede"
            name="wifi_ssid"
            // A chave força o campo a renascer quando a rede muda: sem ela o
            // React mantém o valor não controlado que já estava lá.
            key={ssidInicial ?? "sem-sugestao"}
            defaultValue={dispositivo?.wifi_ssid ?? ssidInicial ?? ""}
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

      <Secao
        titulo="Alexa, via Sinric Pro"
        descricao="Credenciais do portal.sinric.pro. Trocou de conta? Cole as novas aqui."
        icone={<Mic size={15} />}
      >
        <Campo
          rotulo="Device ID"
          name="sinric_device_id"
          defaultValue={dispositivo?.sinric_device_id ?? ""}
          placeholder="24 caracteres hexadecimais"
          dica="Para cor e brilho por voz, o device precisa ser do tipo Light."
        />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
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

      <Secao
        titulo="Broker MQTT"
        descricao="Onde o servidor e a placa se encontram. Mudou de servidor? Ajuste aqui."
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
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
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

      <div className="flex flex-wrap gap-2">
        <Botao type="submit" variante="primario" disabled={enviando}>
          {editando ? <Save size={16} /> : <Plus size={16} />}
          {enviando ? "Salvando..." : editando ? "Salvar configuração" : "Cadastrar dispositivo"}
        </Botao>
        {aoFechar && (
          <Botao type="button" onClick={aoFechar}>
            Cancelar
          </Botao>
        )}
      </div>
    </form>
  );
}
