/**
 * `next/image` como `<img>`.
 *
 * O componente do Next existe para servir tamanhos diferentes conforme a tela e
 * adiar o que está fora da dobra. Numa janela de aplicativo nada disso se
 * aplica: as imagens são poucas, vêm do disco junto do executável e não passam
 * por rede nenhuma.
 *
 * As props que sobram são aceitas e descartadas para os componentes
 * compartilhados continuarem escritos como no painel.
 */

import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"img">, "src" | "width" | "height"> & {
  src: string | { src: string };
  alt: string;
  width?: number | string;
  height?: number | string;
  priority?: boolean;
  sizes?: string;
  quality?: number;
  fill?: boolean;
  placeholder?: string;
  unoptimized?: boolean;
};

export default function Image({
  src,
  alt,
  width,
  height,
  priority,
  sizes: _sizes,
  quality: _quality,
  fill,
  placeholder: _placeholder,
  unoptimized: _unoptimized,
  style,
  ...resto
}: Props) {
  // Import estático de imagem devolve string no Vite e objeto no Next. Aceitar
  // os dois evita que o formato do empacotador vaze para o componente.
  const caminho = typeof src === "string" ? src : src.src;

  return (
    <img
      src={caminho}
      alt={alt}
      width={width}
      height={height}
      // `priority` no Next é pré-carregamento; o equivalente honesto aqui é não
      // adiar o carregamento.
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      style={fill ? { position: "absolute", inset: 0, objectFit: "cover", ...style } : style}
      {...resto}
    />
  );
}
