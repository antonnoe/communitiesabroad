"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  src: string;
  titel: string;
  beginHoogte?: number;
}

// De zoekfunctie meldt de hoogte van haar inhoud met postMessage ({ type: "ca-hoogte", id: "peil-zoek", hoogte }); het frame krijgt precies die hoogte, zonder ondergrens.
// Tot de eerste melding geldt een beginhoogte.
export default function PeilZoekFrame({ src, titel, beginHoogte = 240 }: Props) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [hoogte, setHoogte] = useState(beginHoogte);

  useEffect(() => {
    function ontvang(e: MessageEvent) {
      if (e.source !== ref.current?.contentWindow) return;
      const d = e.data;
      if (d && d.type === "ca-hoogte" && d.id === "peil-zoek" && typeof d.hoogte === "number" && d.hoogte > 0) {
        setHoogte(Math.ceil(d.hoogte));
      }
    }
    window.addEventListener("message", ontvang);
    return () => window.removeEventListener("message", ontvang);
  }, []);

  return (
    <iframe
      ref={ref}
      src={src}
      title={titel}
      style={{ width: "100%", height: hoogte, border: 0, display: "block" }}
    />
  );
}
