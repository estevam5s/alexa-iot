"use client";

import { useState } from "react";
import { AlertCircle, Check, HousePlug, Loader2, Trash2 } from "lucide-react";
import { Botao, Cartao, Selo } from "@/components/ui";
import type { Dispositivo } from "@/lib/tipos";

/**
 * Publica o aparelho no Home Assistant sem sair do painel.
 *
 * O botão não "conecta" nada: ele publica uma mensagem retida no tópico que o
 * Home Assistant escuta, e ele monta a entidade sozinho. Por ser retida, ele
 * descobre o aparelho mesmo tendo sido ligado depois — e por isso mesmo, tirar
 * a entidade pela interface dele não adianta: o anúncio a traz de volta no
 * próximo reinício. Daí o botão de remover aqui.
 */
export default function HomeAssistant({ dispositivo }: { dispositivo: Dispositivo }) {
  const [estado, setEstado] = useState<"parado" | "enviando">("parado");
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function chamar(metodo: "POST" | "DELETE") {
    setEstado("enviando");
    setErro(null);
    setOk(null);

    try {
      const r = await fetch("/api/home-assistant", {
        method: metodo,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dispositivo_id: dispositivo.id }),
      });
      const corpo = await r.json().catch(() => ({}));

      if (!r.ok) {
        setErro(corpo.erro ?? "não deu para falar com o broker");
      } else {
        const n = corpo.entidades?.length ?? 0;
        setOk(
          metodo === "POST"
            ? `${n} entidades anunciadas. Elas aparecem no Home Assistant em segundos.`
            : `${n} entidades retiradas.`,
        );
      }
    } catch {
      setErro("a requisição não completou");
    } finally {
      setEstado("parado");
    }
  }

  const ehFita = dispositivo.saida === "ws2812";

  return (
    <Cartao className="space-y-4">
      <div className="flex items-start gap-3">
        <HousePlug size={18} className="mt-0.5 shrink-0 text-[var(--acento)]" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium">Home Assistant</h3>
          <p className="mt-0.5 text-sm text-[var(--texto-fraco)]">
            Anuncia este aparelho por MQTT Discovery. O Home Assistant monta a entidade
            sozinho, sem integração personalizada e sem regravar a placa.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Selo cor="neutro">{ehFita ? "light" : "switch"}</Selo>
        {ehFita && <Selo cor="neutro">cor</Selo>}
        {ehFita && <Selo cor="neutro">brilho</Selo>}
        {ehFita && <Selo cor="neutro">efeitos</Selo>}
        <Selo cor="neutro">sinal</Selo>
        <Selo cor="neutro">memória</Selo>
        <Selo cor="neutro">disponibilidade</Selo>
      </div>

      <div className="flex flex-wrap gap-2">
        <Botao
          variante="primario"
          disabled={estado === "enviando"}
          onClick={() => void chamar("POST")}
        >
          {estado === "enviando" ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <HousePlug size={16} />
          )}
          {estado === "enviando" ? "Anunciando..." : "Anunciar no Home Assistant"}
        </Botao>
        <Botao disabled={estado === "enviando"} onClick={() => void chamar("DELETE")}>
          <Trash2 size={16} />
          Retirar
        </Botao>
      </div>

      {erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--perigo)]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {erro}
        </p>
      )}
      {ok && !erro && (
        <p className="flex items-start gap-2 text-sm text-[var(--aceso)]">
          <Check size={15} className="mt-0.5 shrink-0" />
          {ok}
        </p>
      )}

      <div className="space-y-1.5 text-xs text-[var(--texto-fraco)]">
        <p>
          O Home Assistant precisa estar ligado ao mesmo broker MQTT que a placa usa. Ele não
          precisa enxergar este painel nem a internet: quem conversa são ele e o broker.
        </p>
        <p>
          <b className="text-[var(--texto)]">O prefixo não é o padrão.</b> Este broker só
          aceita publicação sob <code>estagio/</code>, então os anúncios saem em{" "}
          <code>estagio/homeassistant</code>. Na integração MQTT do Home Assistant, troque o
          prefixo de descoberta para o mesmo — senão ele escuta um lugar onde nada é
          publicado, e nenhuma entidade aparece sem dar erro nenhum.
        </p>
      </div>
    </Cartao>
  );
}
