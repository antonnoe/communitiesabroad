"use client";

import { useEffect, useRef, useState } from "react";
import PeilZoekFrame from "@/components/peil-zoek-frame";

interface Props {
  label: string;
  placeholder: string;
  knop: string;
  uitleg: string;
  frameTitel: string;
}

// Zoekveld van /peil. De zoekresultaten komen uit dezelfde zoekfunctie als overal (public/manifest/peil-zoek.html),
// zonder eigen veld in het frame: het frame krijgt de zoekterm via de adresbalk en daarna via postMessage.
export default function PeilZoekBlok({ label, placeholder, knop, uitleg, frameTitel }: Props) {
  const [invoer, setInvoer] = useState("");
  const [start, setStart] = useState<string | null>(null);
  const term = invoer.trim();
  const [teller, setTeller] = useState(0);
  const resultaten = useRef<HTMLDivElement>(null);

  // Na een zoekopdracht (Enter of de knop) soepel naar het begin van de resultaten; zonder beweging bij prefers-reduced-motion.
  useEffect(() => {
    if (teller === 0 || !resultaten.current) return;
    const rustig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultaten.current.scrollIntoView({ behavior: rustig ? "auto" : "smooth", block: "start" });
  }, [teller]);

  function zoek(waarde: string) {
    const t = waarde.trim();
    if (t && start === null) setStart(t);
  }

  return (
    <>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          zoek(invoer);
          if (invoer.trim()) setTeller((n) => n + 1);
        }}
      >
        <label htmlFor="zoekveld" className="p">{label}</label>
        <input
          id="zoekveld"
          type="search"
          value={invoer}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => {
            setInvoer(e.target.value);
            zoek(e.target.value);
          }}
        />
        <button type="submit" className="pw-knop vol">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          {knop}
        </button>
      </form>
      <p>{uitleg}</p>
      {start !== null && (
        <div ref={resultaten} style={{ scrollMarginTop: 16 }}>
          <PeilZoekFrame src={`/manifest/peil-zoek.html?zonderveld=1&q=${encodeURIComponent(start)}`} titel={frameTitel} zoek={term} />
        </div>
      )}
    </>
  );
}
