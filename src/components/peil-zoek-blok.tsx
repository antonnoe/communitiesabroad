"use client";

import { useEffect, useRef, useState } from "react";
import PeilZoekFrame from "@/components/peil-zoek-frame";

interface Props {
  label: string;
  placeholder: string;
  knop: string;
  uitleg: string;
  frameTitel: string;
  /** Korte leeswijzer boven de resultaten bij zoektermen die een van de genoemde stukken bevatten (zonder accenten, kleine letters). */
  leeswijzer?: { termen: string[]; tekst: string; linkTekst: string; href: string };
}

// Zoekveld van /peil. De zoekresultaten komen uit dezelfde zoekfunctie als overal (public/manifest/peil-zoek.html),
// zonder eigen veld in het frame: het frame krijgt de zoekterm via de adresbalk en daarna via postMessage.
export default function PeilZoekBlok({ label, placeholder, knop, uitleg, frameTitel, leeswijzer }: Props) {
  const [invoer, setInvoer] = useState("");
  const [start, setStart] = useState<string | null>(null);
  const term = invoer.trim();
  const [teller, setTeller] = useState(0);
  const kaart = useRef<HTMLFormElement>(null);
  const normaal = term.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const toonWijzer = Boolean(leeswijzer && leeswijzer.termen.some((t) => normaal.includes(t)));

  // Na een zoekopdracht (Enter of de knop) direct naar het zoekveld, zonder soepele beweging, met de hoogte van de vaste kop als afstand:
  // zoekveld en "N gevonden" blijven zichtbaar onder de kop.
  useEffect(() => {
    if (teller === 0 || !kaart.current) return;
    const kop = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
    const boven = kaart.current.getBoundingClientRect().top + window.scrollY - kop - 12;
    window.scrollTo({ top: Math.max(0, boven), behavior: "auto" });
  }, [teller]);

  function zoek(waarde: string) {
    const t = waarde.trim();
    if (t && start === null) setStart(t);
  }

  return (
    <>
      <form
        ref={kaart}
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
        <div>
          {toonWijzer && leeswijzer && (
            <p className="pw-wijzer" role="note">{leeswijzer.tekst} <a href={leeswijzer.href} target="_blank" rel="noopener noreferrer">{leeswijzer.linkTekst}</a></p>
          )}
          <PeilZoekFrame src={`/manifest/peil-zoek.html?zonderveld=1&q=${encodeURIComponent(start)}`} titel={frameTitel} zoek={term} />
        </div>
      )}
    </>
  );
}
