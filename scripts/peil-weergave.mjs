// Gedeelde tekstlogica voor de openbare Peil-pagina's: gebruikt door de pagina (src/components, src/lib/peil-open.ts),
// door de export (scripts/peil-export.mjs) en door de tests (scripts/peil-audit.test.mjs). Zo toetst de test precies de tekst die de bezoeker ziet.

const MAANDEN = "januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december";

/** Vaste spaties in datums, bedragen en artikelnummers, zodat ze niet over twee regels breken. */
export function nietBreken(t) {
  return String(t)
    .replace(new RegExp(`\\b(\\d{1,2}) (${MAANDEN}) (\\d{4})`, "gi"), "$1 $2 $3")
    .replace(/(\d[\d.,]*) (euro|procent|%|jaar|maanden|uur)(?!\w)/gi, "$1 $2")
    .replace(/\b(\d{2,4}) ([A-Z])\b/g, "$1 $2")
    .replace(/\b(art\.|artikel|n°|nr\.|Stcrt\.) (\d)/gi, "$1 $2");
}

/**
 * "(raming)" in een toelichting. De uitleg staat er alleen als de regel echt een geraamd bedrag noemt (een getal met euro of
 * procent) en nergens zegt dat het bedrag nog niet bekend is; anders valt het woord weg. Een "(raming ...)" zonder bedrag bestaat niet.
 */
export function ramingLabel(tekst, uitleg) {
  const heeftRaming = /\(raming\)/i.test(tekst);
  let t = String(tekst).replace(/\s*\(raming\)\s*/gi, " ").replace(/\s{2,}/g, " ").trim();
  if (!heeftRaming) return t;
  const noemtBedrag = /\d[\d.,]*\s*(euro|%|procent)/i.test(t);
  const onbekend = /nog niet (gepubliceerd|vastgesteld|bekend)|blijft|blijven|verlengt|niet gepubliceerd|volgt/i.test(t);
  if (noemtBedrag && !onbekend) t = `${t.replace(/[.;,]$/, "")} (${uitleg})`;
  return t;
}

/** Eerste zin van een toelichting, ingekort op een woordgrens. */
export function eersteZin(tekst, max = 170) {
  const z = String(tekst).split(/(?<=[.?!])\s+(?=[A-ZÉ])/)[0] ?? "";
  if (z.length <= max) return z;
  return `${z.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

/** Zin eindigt op een punt (of ! of ?). */
export const metPunt = (z) => {
  const t = String(z ?? "").trim();
  return t && !/[.!?]$/.test(t) ? `${t}.` : t;
};

/** Toevoeging achter de nieuwe waarde: "(verwacht)" bij een secundaire bron of raming, "(nog niet definitief)" bij een aangekondigde wijziging. */
export function wordtToevoeging(m, t) {
  // Een waarde die zelf al "(voorlopig)" zegt, krijgt geen tweede toevoeging.
  if (m.nieuwe_waarde && /\(voorlopig\)\s*$/i.test(m.nieuwe_waarde)) return "";
  const verwacht = m.bronsoort === "secundair" || m.bronsoort === "raming";
  if (verwacht && m.fase === "a") return t.verwachtNogNiet;
  if (verwacht) return t.verwacht;
  return m.fase === "a" ? t.nogNietDefinitief : "";
}

/** Kernwaarde zonder tussenhaakjes of opsommingen, zodat de zin kort en volledig blijft. */
const kortWaarde = (w) => String(w).split(/;| \(/)[0].trim();

/** Toelichting zoals de bezoeker haar ziet: de uitgewerkte tekst van de regel (zie scripts/peil-mutatie-tekst.mjs, toelichtingVoor). */
export const toelichtingTekst = (m) => (typeof m.toelichting === "string" ? m.toelichting : m.tekst ?? "");

/** Eén volledige korte zin voor de compacte regel van "Wat er aankomt". Nooit afgekapt met een weglatingsteken, altijd met een punt. */
export function aankomstZin(m, t) {
  const toev = wordtToevoeging(m, t);
  if (m.nieuwe_waarde) {
    const nieuw = kortWaarde(m.nieuwe_waarde);
    const nu = m.nu ? kortWaarde(m.nu) : null;
    const volledig = nu ? `${t.nu} ${nu}. ${t.wordt} ${nieuw}${toev ? ` ${toev}` : ""}.` : `${t.wordt} ${nieuw}${toev ? ` ${toev}` : ""}.`;
    if (volledig.length <= 150) return volledig;
    const kort = `${t.wordt} ${nieuw}${toev ? ` ${toev}` : ""}.`;
    if (kort.length <= 150) return kort;
  }
  const zin = eersteZin(ramingLabel(toelichtingTekst(m), t.ramingUitleg).replace(/\s*\([^)]*raming[^)]*\)\s*$/i, ""), 160);
  if (zin && !zin.endsWith("…")) return metPunt(zin);
  const nu = m.nu ? kortWaarde(m.nu) : null;
  if (nu && m.ingangsdatum) return `${t.nu} ${nu}. ${t.wordt} ${t.wordtOnbekend}.`;
  return `${t.wordt} ${t.wordtOnbekend}.`;
}

/** Het label bij de bron van een regel, uit de export (bron_label). Alleen deze sleutels bestaan. */
export const BRONLABELS = ["nieuwsbron", "nieuwsbericht", "wetsvoorstel", "begrotingsstuk"];
