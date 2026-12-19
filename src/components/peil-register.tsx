"use client";

import { useEffect, useRef, useState } from "react";
import { alsWaarde, type PeilGrondslag, type PeilWaarde } from "@/lib/peil-waarde";

// Zoeken en bladeren op /peil. Frankrijk en Nederland staan altijd apart, en binnen een land staan tarieven, regels,
// berekeningsgrondslagen en marktprijzen apart (besluit opdrachtgever 19-12-2026). De server geeft de eerste waarden mee; de rest
// haalt de browser op uit /manifest/peil-pagina.json, één keer voor de hele pagina.
let ophalen: Promise<PeilWaarde[]> | null = null;
const haal = () => {
  ophalen ??= fetch("/manifest/peil-pagina.json").then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }).then((j) => [...(j.parameters as PeilWaarde[]), ...(j.grondslagen as PeilGrondslag[]).map(alsWaarde)]).catch((e) => { ophalen = null; throw e; });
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
const SOORTEN = ["T", "R", "B", "G"] as const;
const rang = (eerst: string[]) => (p: PeilWaarde) => { const i = eerst.indexOf(p.id); return i < 0 ? eerst.length : i; };

export interface WaardeTekst { vastgesteld: string; nagelopen: string; volgende: string; loopt: string; land: Record<string, string>; soort: Record<string, { naam: string; uitleg: string }> }

function Waarde({ p, t, vandaag }: { p: PeilWaarde; t: WaardeTekst; vandaag: string }) {
  return (
    <article className={p.soort === "B" ? "pr-w b" : "pr-w"}>
      <h3>{p.naam}</h3>
      {p.waarde && <p className={p.waarde.length > 90 ? "pr-wa lang" : "pr-wa"}>{hoofd(p.waarde)}</p>}
      <div className="pr-br">
        {p.bron && <span>{p.url ? <a href={p.url} target="_blank" rel="noopener">{p.bron}</a> : p.bron}</span>}
        {p.vastgesteld && <span>{t.vastgesteld} <b>{dag(p.vastgesteld)}</b></span>}
        {p.nagelopen && p.nagelopen !== p.vastgesteld && <span>{t.nagelopen} {dag(p.nagelopen)}</span>}
        {p.controle && <span>{p.controle < vandaag ? t.loopt : t.volgende} {dag(p.controle)}</span>}
      </div>
    </article>
  );
}

export interface ZoekTekst { label: string; plaatshouder: string; tips: string[]; een: string; meer: string; gevonden: string; rest: string; niets: Record<string, string> }
interface Leeswijzer { termen: string[]; tekst: string; linkTekst: string; href: string }

function Kolom({ land, lijst, t, w, vandaag, voorbeeld }: { land: string; lijst: PeilWaarde[]; t: ZoekTekst; w: WaardeTekst; vandaag: string; voorbeeld?: boolean }) {
  return (
    <section className={`pr-ko ${land.toLowerCase()}`} aria-label={w.land[land]}>
      <h2>{w.land[land]}{!voorbeeld && <small>{lijst.length} {t.gevonden}</small>}</h2>
      {!lijst.length && <p className="pr-let">{t.niets[land]}</p>}
      {SOORTEN.map((s) => {
        const x = lijst.filter((p) => p.soort === s);
        const n = x.length === 3 ? 3 : 2;
        return x.length ? (
          <div key={s}>
            <h3 className="pr-so"><span>{w.soort[s].naam}</span></h3>
            {x.slice(0, n).map((p) => <Waarde key={p.id} p={p} t={w} vandaag={vandaag} />)}
            {x.length > n && <p className="pr-let">{t.rest.replace("{n}", String(x.length - n))}</p>}
          </div>
        ) : null;
      })}
    </section>
  );
}

export function PeilZoek({ t, w, voorbeelden, eerst, aantal, leeswijzer, vandaag }: { t: ZoekTekst; w: WaardeTekst; voorbeelden: PeilWaarde[]; eerst: string[]; aantal: number; leeswijzer: Leeswijzer; vandaag: string }) {
  const alles = useWaarden();
  const [vraag, zet] = useState("");
  const q = plat(vraag.trim());
  const actief = q.length > 1 && alles !== null;
  let uit: PeilWaarde[] = voorbeelden;
  if (actief) {
    const alleWoorden = q.split(/\s+/);
    const zonder = alleWoorden.filter((x) => !STOP.test(x));
    const woorden = zonder.length ? zonder : alleWoorden;
    const plek = rang(eerst);
    uit = alles.map((p) => {
      const naam = plat(p.naam), extra = plat(p.woorden), waarde = plat(p.waarde);
      let s = naam.startsWith(q) ? 5 : 0;
      for (const x of woorden) { const k = naam.includes(x) ? 3 : extra.includes(x) ? 2 : waarde.includes(x) ? 1 : 0; if (!k) return { s: 0, p }; s += k; }
      return { s, p };
    }).filter((x) => x.s > 0).sort((a, b) => plek(a.p) - plek(b.p) || b.s - a.s).map((x) => x.p);
  }
  const n = actief ? uit.length : aantal;
  const van = (land: string) => uit.filter((p) => p.land === land);
  return (
    <div id="zoek" role="search" style={{ scrollMarginTop: 120 }}>
      <div className="pr-zoek" id="zoeken">
        <input type="search" value={vraag} onChange={(e) => zet(e.target.value)} aria-label={t.label} placeholder={t.plaatshouder} autoComplete="off" />
        <span aria-live="polite">{n} {n === 1 ? t.een : t.meer}</span>
      </div>
      <div className="pr-tips">{t.tips.map((x) => <button key={x} type="button" onClick={() => zet(x)}>{x}</button>)}</div>
      {actief && leeswijzer.termen.some((x) => q.includes(x)) && <p className="pr-lw">{leeswijzer.tekst} <a href={leeswijzer.href}>{leeswijzer.linkTekst}</a></p>}
      <div className="pr-uit">
        {["FR", "NL"].map((l) => <Kolom key={l} land={l} lijst={van(l)} t={t} w={w} vandaag={vandaag} voorbeeld={!actief} />)}
        {actief && van("XB").length > 0 && <Kolom land="XB" lijst={van("XB")} t={t} w={w} vandaag={vandaag} />}
      </div>
    </div>
  );
}

const TOON = 4;
export interface BladerTekst { alle: string; kiesLand: string; kiesDomein: string; waarden: string; recht: Record<string, { naam: string; bron: string }>; tussen: string }
export function PeilDomeinen({ domeinen, eerst, start, t, w, vandaag }: { domeinen: { id: string; naam: string; aantal: Record<string, number> }[]; eerst: string[]; start: PeilWaarde[]; t: BladerTekst; w: WaardeTekst; vandaag: string }) {
  const alles = useWaarden();
  const [land, zetLand] = useState("FR");
  const [gekozen, zetDomein] = useState(domeinen[0].id);
  const [open, zetOpen] = useState<string[]>([]);
  const paneel = useRef<HTMLDivElement>(null);
  const lijstDomeinen = domeinen.filter((d) => d.aantal[land]);
  const kies = lijstDomeinen.some((d) => d.id === gekozen) ? gekozen : lijstDomeinen[0].id;
  const plek = rang(eerst);
  const lijst = (alles ?? start).filter((p) => p.land === land && p.domein === kies).sort((a, b) => plek(a) - plek(b));
  const totaal = (l: string) => domeinen.reduce((s, d) => s + (d.aantal[l] ?? 0), 0);
  const kiesDomein = (id: string) => {
    zetDomein(id); zetOpen([]);
    // Op een telefoon staat de lijst onder de knoppen: breng die in beeld.
    if (window.innerWidth <= 860) requestAnimationFrame(() => {
      const kopHoogte = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      if (paneel.current) window.scrollTo({ top: paneel.current.getBoundingClientRect().top + window.scrollY - kopHoogte - 12 });
    });
  };
  const naarLand = (l: string) => { zetLand(l); zetOpen([]); };
  return (
    <>
      <div className="pr-la" role="group" aria-label={t.kiesLand}>
        {["FR", "NL"].map((l) => (
          <button key={l} type="button" aria-pressed={land === l} onClick={() => naarLand(l)}><b>{t.recht[l].naam}</b><span>{totaal(l)} {t.waarden}<br />{t.recht[l].bron}</span></button>
        ))}
      </div>
      {totaal("XB") > 0 && <p className="pr-tu"><button type="button" aria-pressed={land === "XB"} onClick={() => naarLand("XB")}>{t.tussen.replace("{n}", String(totaal("XB")))}</button></p>}
      <div className="pr-dom">
        <div className="pr-dl" role="group" aria-label={t.kiesDomein}>
          {lijstDomeinen.map((d) => <button key={d.id} type="button" aria-pressed={kies === d.id} onClick={() => kiesDomein(d.id)}>{d.naam}<span>{d.aantal[land]}</span></button>)}
        </div>
        <div className="pr-pa" ref={paneel}>
          <h3 className="pr-pk">{w.land[land]}: {domeinen.find((d) => d.id === kies)?.naam.toLowerCase().replace("aow", "AOW")}</h3>
          {SOORTEN.map((s) => {
            const x = lijst.filter((p) => p.soort === s);
            const alle = open.includes(s) || x.length <= TOON + 1;
            return x.length ? (
              <div key={s}>
                <h4 className="pr-so"><span>{w.soort[s].naam} ({x.length})</span><i>{w.soort[s].uitleg}</i></h4>
                {(alle ? x : x.slice(0, TOON)).map((p) => <Waarde key={p.id} p={p} t={w} vandaag={vandaag} />)}
                {!alle && <button type="button" className="pr-meer" onClick={() => zetOpen([...open, s])}>{t.alle.replace("{n}", String(x.length))}</button>}
              </div>
            ) : null;
          })}
        </div>
      </div>
    </>
  );
}
