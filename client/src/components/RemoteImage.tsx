import { useEffect, useState } from "react";

type RemoteImageProps = {
  src: string;
  alt: string;
  className?: string;
};

/** Imagem remota com placeholder visual enquanto o ativo é obtido da origem configurada. */
export function RemoteImage({ src, alt, className = "" }: RemoteImageProps) {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");

  useEffect(() => { setState("loading"); }, [src]);

  return <span className={`remote-image remote-image-${state} ${className}`}>
    {state === "loading" && <span className="remote-image-skeleton" aria-hidden="true" />}
    {state === "error" && <span className="remote-image-fallback" aria-hidden="true">AODA</span>}
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => setState("loaded")}
      onError={() => setState("error")}
    />
  </span>;
}
