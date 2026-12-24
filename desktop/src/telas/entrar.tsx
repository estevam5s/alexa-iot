import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, LogIn } from "lucide-react";
import { Botao, Campo, Cartao } from "@/components/ui";
import { MarcaComNome } from "@/components/marca";
import { useSessao } from "../lib/sessao";
import { abrirExterno } from "../lib/area-de-trabalho";

/**
 * Entrada na conta.
 *
 * Não há cadastro por aqui de propósito: criar conta pede confirmação por
 * e-mail, e mandar o usuário sair da janela no meio do fluxo é pior do que
 * mandá-lo criar a conta no site, onde o processo termina onde começou.
 */
export default function Entrar() {
  const { entrar } = useSessao();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    setErro(null);
    const falha = await entrar(email.trim(), senha);
    if (falha) {
      setErro(falha);
      setEnviando(false);
    }
    // Deu certo: o provedor troca a tela sozinho, então não há o que fazer.
  }

  return (
    <div
      data-tauri-drag-region
      className="flex h-full items-center justify-center bg-[var(--fundo)] p-6"
    >
      <div className="w-full max-w-[380px]">
        <div className="mb-6 flex justify-center">
          <MarcaComNome tamanho={40} />
        </div>

        <Cartao className="space-y-5">
          <div>
            <h1 className="text-lg font-semibold">Entrar</h1>
            <p className="mt-0.5 text-sm text-[var(--texto-fraco)]">
              A mesma conta do painel e do aplicativo de celular.
            </p>
          </div>

          <form onSubmit={enviar} className="space-y-4">
            <Campo
              rotulo="E-mail"
              type="email"
              autoComplete="username"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
            />
            <Campo
              rotulo="Senha"
              type="password"
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
            />

            {erro && (
              <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                {erro}
              </p>
            )}

            <Botao variante="primario" type="submit" className="w-full py-3" disabled={enviando}>
              {enviando ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
              {enviando ? "Entrando..." : "Entrar"}
            </Botao>
          </form>

          <p className="border-t border-[var(--borda)] pt-4 text-xs text-[var(--texto-fraco)]">
            Ainda não tem conta?{" "}
            <button
              type="button"
              onClick={() => abrirExterno("https://iot-fita-led.vercel.app/cadastrar")}
              className="underline underline-offset-4 hover:text-[var(--texto)]"
            >
              Criar no site
            </button>
            . O cadastro pede confirmação por e-mail e termina lá mesmo.
          </p>
        </Cartao>

        <p className="mt-4 text-center text-xs text-[var(--texto-fraco)]">
          A sessão fica guardada nesta máquina e é renovada sozinha.
        </p>
      </div>
    </div>
  );
}
