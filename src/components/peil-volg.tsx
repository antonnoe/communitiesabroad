"use client";

import { useState, type ReactNode } from "react";
import { opbouw, type Volg } from "@/lib/peil-volg.mjs";

// "Volg één waarde door het netwerk" op /peil: de bezoeker wisselt tussen de waarde van nu en die na de wijziging en rekent zelf mee.
// De getallen komen uit Peil (src/lib/peil-volg.mjs), de teksten uit content/peil.md (pagina.volg).
export interface VolgTekst {
  titel: string; omhoog: string; omlaag: string; wasOmhoog: string; wasOmlaag: string;
  kies: string; vandaag: string; vanaf: string; tot: string; nu: string;
  geldtVanaf: string; geldtTot: string; eenheid: string;
  jarenLabel: string; jarenWaarde: string; uitkomst: string;
  bewaard: string; bewaardTekst: string; bewaardToen: string; gewijzigd: string; gewijzigdTekst: string; voet: string;
}
const euro = (n: number) => "€\u00a0" + n.toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const vul = (t: string, w: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (m, k) => String(w[k] ?? m));

export function PeilVolg({ v, t, datum, namen, picto }: { v: Volg; t: VolgTekst; datum: string; namen: Record<"bron" | "datahub" | "rekentool" | "dossier", string>; picto: Record<"bron" | "datahub" | "rekentool" | "dossier", ReactNode> }) {
  // Vóór de ingangsdatum begint de bezoeker bij vandaag, daarna bij de waarde die nu geldt.
  const [na, zetNa] = useState(!v.komt);
  const [jaren, zetJaren] = useState(Math.round(v.jaren * 0.8));
  const oud = opbouw(v.oud, jaren, v.procent), nieuw = opbouw(v.nieuw, jaren, v.procent);
  const bron = na ? v.bronNieuw : v.bronOud;
  const hoger = v.nieuw > v.oud;
  const kop = (id: keyof typeof namen) => <h3><svg viewBox="0 0 24 24" aria-hidden="true">{picto[id]}</svg>{namen[id]}</h3>;
  return (
    <>
      <p className="pr-lead">{vul(v.komt ? (hoger ? t.omhoog : t.omlaag) : hoger ? t.wasOmhoog : t.wasOmlaag, { datum })}</p>
      <div className="pr-vk" role="group" aria-label={t.kies}>
        <button type="button" aria-pressed={!na} onClick={() => zetNa(false)}>{v.komt ? t.vandaag : vul(t.tot, { datum })}</button>
        <button type="button" aria-pressed={na} onClick={() => zetNa(true)}>{v.komt ? vul(t.vanaf, { datum }) : t.nu}</button>
      </div>
      <ol className={na ? "pr-vs na" : "pr-vs"}>
        <li>
          {kop("bron")}
          {bron && <p><a href={bron.url} target="_blank" rel="noopener">{bron.naam}</a></p>}
          <small>{vul(na ? t.geldtVanaf : t.geldtTot, { datum })}</small>
        </li>
        <li>{kop("datahub")}<p className="g">{euro(na ? v.nieuw : v.oud)}</p><small>{t.eenheid}</small></li>
        <li>
          {kop("rekentool")}
          <label htmlFor="volg-jaren">{t.jarenLabel} <b>{vul(t.jarenWaarde, { n: jaren, max: v.jaren })}</b></label>
          <input id="volg-jaren" type="range" min={0} max={v.jaren} step={1} value={jaren} onChange={(e) => zetJaren(Number(e.target.value))} aria-valuetext={vul(t.jarenWaarde, { n: jaren, max: v.jaren })} />
          <p className="g" aria-live="polite" aria-atomic="true">{euro(na ? nieuw : oud)}</p><small>{t.uitkomst}</small>
        </li>
        <li>
          {kop("dossier")}
          <p>{na && jaren > 0 ? t.gewijzigd : t.bewaard}</p>
          <small>{na && jaren > 0 ? vul(t.gewijzigdTekst, { oud: euro(oud), nieuw: euro(nieuw) }) : vul(na === v.komt ? t.bewaardToen : t.bewaardTekst, { uitkomst: euro(na ? nieuw : oud) })}</small>
        </li>
      </ol>
      <p className="pr-nb">{vul(t.voet, { procent: v.procent })}</p>
    </>
  );
}
