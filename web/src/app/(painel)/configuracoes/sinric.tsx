"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Mic,
  Save,
  TriangleAlert,
} from "lucide-react";
import { salvarSinric, type EstadoSinric } from "./acoes";
import { Botao, Campo, Cartao, cn } from "@/components/ui";
import type { Dispositivo } from "@/lib/tipos";

function BotaoSalvar() {
  const { pending } = useFormStatus();
  return (
    <Botao type="submit" variante="primario" disabled={pending}>
      <Save size={16} />
      {pending ? "Salvando..." : "Salvar credenciais"}
    </Botao>
  );
}

/**
 * Credenciais do Sinric Pro, editáveis sem mexer em arquivo.
 *
 * Trocar de conta é o caso comum: as chaves mudam todas de uma vez e o Device
 * ID também. Editar aqui e gerar o secrets.h de novo evita ter que abrir o
 * firmware e regravar às cegas.
 */
export default function CredenciaisSinric({
  dispositivos,
}: {
  dispositivos: Dispositivo[];
}) {
  const [estado, acao] = useActionState<EstadoSinric, FormData>(salvarSinric, {});
  const [alvo, setAlvo] = useState(dispositivos[0]?.id ?? "");
  const [aplicarTodos, setAplicarTodos] = useState(false);

  const atual = dispositivos.find((d) => d.id === alvo);
  if (!atual) return null;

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
                  d.id === alvo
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

      <form action={acao} className="space-y-4">
        <input type="hidden" name="dispositivo_id" value={alvo} />
        <input type="hidden" name="aplicar_todos" value={aplicarTodos ? "1" : "0"} />

        <Campo
          rotulo="App Key"
          name="app_key"
          key={`k-${alvo}`}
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
          key={`d-${alvo}`}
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

        <BotaoSalvar />
      </form>

      <div className="space-y-2 border-t border-[var(--borda)] pt-4">
        <p className="flex items-start gap-2 text-xs text-[var(--texto-fraco)]">
          <TriangleAlert size={13} className="mt-0.5 shrink-0 text-[var(--acento)]" />
          A placa busca a configuração a cada minuto e aplica sozinha, reiniciando. Não é
          preciso cabo nem regravar o firmware.
        </p>
        <p className="flex items-start gap-2 text-xs text-[var(--texto-fraco)]">
          <FileText size={13} className="mt-0.5 shrink-0" />
          <span>
            Vai mudar de conta inteira, e não só uma chave? O roteiro completo está em{" "}
            <code className="font-mono text-[11px]">docs/trocar-conta-sinric.md</code>, no
            repositório: ele inclui o que fazer do lado da Alexa, que é a parte que o painel
            não alcança.
          </span>
        </p>
        <a
          href="https://portal.sinric.pro/credential/list"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 text-xs text-[var(--texto-fraco)] underline underline-offset-4 hover:text-[var(--texto)]"
        >
          <ExternalLink size={12} />
          Abrir as credenciais no portal do Sinric Pro
        </a>
      </div>
    </Cartao>
  );
}
