"use client";

import { useEffect, useRef, useState } from "react";

// Het dorp meldt zijn hoogte met postMessage {bron:"dorp",type:"hoogte",hoogte}.
// Op mobiel staat het dorp staand (van de Franse bronnen tot Le dossier) en is het dus veel hoger.
export default function DorpFrame({ title }: { title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [hoogte, setHoogte] = useState<number | null>(null);
  useEffect(() => {
    const luister = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || !ref.current || e.source !== ref.current.contentWindow) return;
      const d = e.data;
      if (d && d.bron === "dorp" && d.type === "hoogte" && typeof d.hoogte === "number" && d.hoogte > 100 && d.hoogte < 8000) setHoogte(Math.ceil(d.hoogte));
    };
    window.addEventListener("message", luister);
    return () => window.removeEventListener("message", luister);
  }, []);
  return (
    <iframe
      ref={ref}
      src="/dorp/index.html"
      title={title}
      className={hoogte ? "block w-full border-0" : "block w-full border-0 h-[504px] md:h-auto md:aspect-[1440/840]"}
      style={hoogte ? { height: hoogte } : undefined}
      loading="lazy"
    />
  );
}
