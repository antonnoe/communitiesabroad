"use client";

import { useEffect, useRef, useState } from "react";
import type { PeilWaarde } from "@/lib/peil-pagina";

// Zoeken, bladeren per domein en wijzigingen filteren op /peil. De server geeft de eerste waarden mee; de rest haalt de browser op
// uit /manifest/peil-pagina.json, één keer voor de hele pagina.
let ophalen: Promise<PeilWaarde[]> | null = null;
const haal = () => {
  ophalen ??= fetch("/manifest/peil-pagina.json").then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }).then((j) => j.parameters as PeilWaarde[]).catch((e) => { ophalen = null; throw e; });
  return ophalen;
};
function useWaarden() {
  const [w, zet] = useState<PeilWaarde[] | null>(null);
  useEffect(() => { let aan = true; haal().then((x) => { if (aan) zet(x); }).catch(() => {}); return () => { aan = false; }; }, []);
  return w;
}

const MAAND = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
export const dag = (iso: string) => { const [j, m, d] = iso.split("-").map(Number); return `${d} ${MAAND[m - 1]} ${j}`; };
const hoofd = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plat = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const STOP = /^(de|het|een|van|in|op|bij|voor|of|en|mijn)$/;

export interface WaardeTekst { vastgesteld: string; nagelopen: string; volgende: string; loopt: string; land: Record<string, string> }

function Waarde({ p, t, vandaag }: { p: PeilWaarde; t: WaardeTekst; vandaag: string }) {
  return (
    <article className="pr-w">
      <div><h3>{p.naam}</h3><small>{t.land[p.land] ?? ""}</small></div>
      <p className="pr-wa">{hoofd(p.waarde)}</p>
      <div className="pr-br">
        {p.bron && <span>{p.url ? <a href={p.url} target="_blank" rel="noopener">{p.bron}</a> : p.bron}</span>}
        {p.vastgesteld && <span>{t.vastgesteld} <b>{dag(p.vastgesteld)}</b></span>}
        {p.nagelopen && p.nagelopen !== p.vastgesteld && <span>{t.nagelopen} {dag(p.nagelopen)}</span>}
        {p.controle && <span>{p.controle < vandaag ? t.loopt : t.volgende} {dag(p.controle)}</span>}
      </div>
    </article>
  );
}

export interface ZoekTekst { label: string; plaatshouder: string; tips: string[]; een: string; meer: string; rest: string; niets: string }
interface Leeswijzer { termen: string[]; tekst: string; linkTekst: string; href: string }

export function PeilZoek({ t, w, voorbeeld, aantal, leeswijzer, vandaag }: { t: ZoekTekst; w: WaardeTekst; voorbeeld: PeilWaarde | null; aantal: number; leeswijzer: Leeswijzer; vandaag: string }) {
  const alles = useWaarden();
  const [vraag, zet] = useState("");
  const q = plat(vraag.trim());
  const actief = q.length > 1 && alles !== null;
  let uit: PeilWaarde[] = [];
  if (actief) {
    const alleWoorden = q.split(/\s+/);
    const zonder = alleWoorden.filter((x) => !STOP.test(x));
    const woorden = zonder.length ? zonder : alleWoorden;
    uit = alles.map((p) => {
      const naam = plat(p.naam), extra = plat(p.woorden), waarde = plat(p.waarde);
      let s = naam.startsWith(q) ? 5 : 0;
      for (const x of woorden) { const k = naam.includes(x) ? 3 : extra.includes(x) ? 2 : waarde.includes(x) ? 1 : 0; if (!k) return { s: 0, p }; s += k; }
      return { s, p };
    }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.p);
  }
  const n = actief ? uit.length : aantal;
  return (
    <div id="zoek" role="search" style={{ scrollMarginTop: 120 }}>
      <div className="pr-zoek" id="zoeken">
        <input type="search" value={vraag} onChange={(e) => zet(e.target.value)} aria-label={t.label} placeholder={t.plaatshouder} autoComplete="off" />
        <span aria-live="polite">{n} {n === 1 ? t.een : t.meer}</span>
      </div>
      <div className="pr-tips">{t.tips.map((x) => <button key={x} type="button" onClick={() => zet(x)}>{x}</button>)}</div>
      <div className="pr-uit">
        {!actief && voorbeeld && <Waarde p={voorbeeld} t={w} vandaag={vandaag} />}
        {actief && leeswijzer.termen.some((x) => q.includes(x)) && <p className="pr-let">{leeswijzer.tekst} <a href={leeswijzer.href}>{leeswijzer.linkTekst}</a></p>}
        {actief && uit.slice(0, 5).map((p) => <Waarde key={p.id} p={p} t={w} vandaag={vandaag} />)}
        {actief && uit.length > 5 && <p className="pr-let">{t.rest.replace("{n}", String(uit.length - 5))}</p>}
        {actief && uit.length === 0 && <p className="pr-let">{t.niets}</p>}
      </div>
    </div>
  );
}

export function PeilWijzigingen({ regels, t, land }: { regels: { id: string; land: string; titel: string; eenheid: string; datum: string; oud: string; nieuw: string }[]; t: { vanaf: string; wordt: string; alles: string; keuze: string }; land: Record<string, string> }) {
  const [kies, zet] = useState("");
  return (
    <>
      <div className="pr-seg" role="group" aria-label={t.keuze}>
        {[["", t.alles], ["FR", land.FR], ["NL", land.NL]].map(([k, n]) => <button key={k} type="button" aria-pressed={kies === k} onClick={() => zet(k)}>{n}</button>)}
      </div>
      <div className="pr-wijz">
        {regels.filter((r) => !kies || r.land === kies || r.land === "XB").map((r) => (
          <article key={r.id} className="pr-v">
            <div><h3>{r.titel}</h3><small>{land[r.land]}, {t.vanaf} {dag(r.datum)}</small></div>
            <span className="o">{r.oud}</span><span className="p" role="img" aria-label={t.wordt}>→</span><span className="u">{r.nieuw}</span><span className="e">{r.eenheid}</span>
          </article>
        ))}
      </div>
    </>
  );
}

const TOON = 5;
export function PeilDomeinen({ domeinen, eerst, start, t, w, vandaag }: { domeinen: { id: string; naam: string; aantal: number }[]; eerst: string[]; start: PeilWaarde[]; t: { alle: string; keuze: string }; w: WaardeTekst; vandaag: string }) {
  const alles = useWaarden();
  const [kies, zet] = useState(domeinen[0].id);
  const [open, zetOpen] = useState(false);
  const paneel = useRef<HTMLDivElement>(null);
  const plek = (p: PeilWaarde) => { const i = eerst.indexOf(p.id); return i < 0 ? eerst.length : i; };
  const lijst = alles ? alles.filter((p) => p.domein === kies).sort((a, b) => plek(a) - plek(b)) : kies === domeinen[0].id ? start : [];
  const aantal = domeinen.find((d) => d.id === kies)?.aantal ?? 0;
  const kiesDomein = (id: string) => {
    zet(id); zetOpen(false);
    // Op een telefoon staat de lijst onder de knoppen: breng die in beeld.
    if (window.innerWidth <= 860) requestAnimationFrame(() => {
      const kopHoogte = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      if (paneel.current) window.scrollTo({ top: paneel.current.getBoundingClientRect().top + window.scrollY - kopHoogte - 12 });
    });
  };
  return (
    <div className="pr-dom">
      <div className="pr-dl" role="group" aria-label={t.keuze}>
        {domeinen.map((d) => <button key={d.id} type="button" aria-pressed={kies === d.id} onClick={() => kiesDomein(d.id)}>{d.naam}<span>{d.aantal}</span></button>)}
      </div>
      <div className="pr-pa" ref={paneel}>
        {(open ? lijst : lijst.slice(0, TOON)).map((p) => <Waarde key={p.id} p={p} t={w} vandaag={vandaag} />)}
        {!open && aantal > TOON && <button type="button" className="pr-meer" onClick={() => zetOpen(true)} disabled={!alles}>{t.alle.replace("{n}", String(aantal))}</button>}
      </div>
    </div>
  );
}
