"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

interface Props {
  src: string;
  alt: string;
  live?: string;
  title?: string;
}

// Toont een echte schermafbeelding en legt daar, zodra de bezoeker de pagina
// heeft, de live site overheen. De afbeelding verdwijnt pas als de live site
// geladen is, zodat een site zonder eigen achtergrondkleur niet door de
// afbeelding heen laat kijken.
export default function TelefoonScherm({ src, alt, live, title }: Props) {
  const [mounted, setMounted] = useState(false);
  const [geladen, setGeladen] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <>
      {!geladen && (
        <Image
          src={src}
          alt={alt}
          width={780}
          height={1688}
          sizes="320px"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {live && mounted && (
        <iframe
          src={live}
          title={title ?? alt}
          loading="lazy"
          width={390}
          height={844}
          onLoad={() => setGeladen(true)}
          className="absolute left-0 top-0 max-w-none origin-top-left border-0 bg-white"
          style={{ transform: "scale(var(--s))", opacity: geladen ? 1 : 0 }}
        />
      )}
    </>
  );
}
