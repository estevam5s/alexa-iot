import Image from "next/image";

/**
 * Marca do projeto.
 *
 * O logo é neon sobre preto: sobre fundo claro ele sumiria. Por isso a imagem
 * vive dentro de um quadrado escuro próprio, que funciona nos dois temas em vez
 * de depender do fundo da página.
 */
export function Marca({
  tamanho = 30,
  className,
}: {
  tamanho?: number;
  className?: string;
}) {
  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        width: tamanho,
        height: tamanho,
        flexShrink: 0,
        borderRadius: Math.round(tamanho * 0.26),
        overflow: "hidden",
        background: "#000",
        boxShadow: "0 0 0 1px color-mix(in srgb, var(--borda) 80%, transparent)",
      }}
    >
      <Image
        src="/icon.png"
        alt=""
        width={tamanho}
        height={tamanho}
        // Sempre visível no topo da página: carregar cedo evita o pulo.
        priority
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    </span>
  );
}

/** Marca com o nome ao lado, para cabeçalhos e para a barra lateral. */
export function MarcaComNome({
  tamanho = 30,
  compacto = false,
}: {
  tamanho?: number;
  compacto?: boolean;
}) {
  return (
    <span className="flex items-center gap-2.5">
      <Marca tamanho={tamanho} />
      {!compacto && (
        <span className="text-[15px] font-semibold tracking-tight">
          Alexa<span className="text-[var(--acento)]">IoT</span>
        </span>
      )}
    </span>
  );
}
