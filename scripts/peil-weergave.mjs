// Gedeelde tekstlogica voor de openbare Peil-pagina's: gebruikt door de pagina (src/components, src/lib/peil-open.ts),
// door de export (scripts/peil-export.mjs) en door de tests (scripts/peil-audit.test.mjs). Zo toetst de test precies de tekst die de bezoeker ziet.

const MAANDEN = "januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december";

/** Vaste spaties in datums, bedragen en artikelnummers, zodat ze niet over twee regels breken. */
export function nietBreken(t) {
  return String(t)
    .replace(new RegExp(`\\b(\\d{1,2}) (${MAANDEN}) (\\d{4})`, "gi"), "$1 $2 $3")
    .replace(/(\d[\d.,]*) (euro|procent|%|jaar|maanden|uur)(?!\w)/gi, "$1 $2")
    .replace(/\b(\d{2,4}) ([A-Z])\b/g, "$1 $2")
    .replace(/\b(art\.|artikel|n°|nr\.|Stcrt\.) (\d)/gi, "$1 $2")
    .replace(/\b(Staatscourant|Staatsblad) (\d{4}), (\d)/g, "$1 $2, $3")
    .replace(/((?:n°|nr\.|Stcrt\.) \d{2,4})-(\d)/gi, "$1-\u2060$2");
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

const OFFICIEEL_HOST = /(^|\.)(officielebekendmakingen\.nl|legifrance\.gouv\.fr)$/;
const hostVan = (u) => { try { return new URL(u ?? "").hostname.replace(/^www\./, ""); } catch { return ""; } };

/**
 * De status van een regel, één functie voor /peil/wijzigingen én de zoekfunctie (de export schrijft haar in beide bestanden).
 * Alleen deze statussen bestaan; statussen die een zin zijn beginnen met een hoofdletter en eindigen op een punt.
 */
export const STATUS_OFFICIEEL = "Vastgesteld in de officiële tekst; controle door Peil loopt.";
export const STATUS_WETTELIJK = "Wettelijk vastgesteld volgens de toelichting; de officiële tekst is nog niet nagelezen door Peil.";
export function statusVan(m, ongewijzigd = false) {
  if (ongewijzigd) {
    if (m.volgens_register) return "Volgens Peil ongewijzigd, bron nog niet gelezen.";
    return (m.controles ?? []).some((c) => c.uitkomst === "bevestigd") ? "Bevestigd ongewijzigd" : "Volgens Peil ongewijzigd.";
  }
  if (m.fase === "b") return "Vastgesteld";
  if (m.fase === "c") return "In gebruik";
  if (m.bronsoort === "primair" && m.nieuwe_waarde && OFFICIEEL_HOST.test(hostVan(m.bron_url))) return STATUS_OFFICIEEL;
  if (m.bronsoort === "secundair" && /(loi de finances|wet van financiën) 20(?:1\d|2[0-5])\b/i.test(m.tekst ?? "")) return STATUS_WETTELIJK;
  return "Aangekondigd";
}
/** Een status die geen badgewoord is maar een zin. */
export const isZinStatus = (st) => /[.;]/.test(String(st));

/** Toevoeging achter de nieuwe waarde: "(verwacht)" bij een secundaire bron of raming; niets naast "(voorlopig)" of naast een status die zelf een zin is. */
export function wordtToevoeging(m, t) {
  if (m.nieuwe_waarde && /\(voorlopig\)\s*$/i.test(m.nieuwe_waarde)) return "";
  if (isZinStatus(statusVan(m))) return "";
  const verwacht = m.bronsoort === "secundair" || m.bronsoort === "raming";
  return verwacht ? t.verwacht : "";
}

/** Een parameter die een datum is (geen bedrag): daar volgt een datum, geen bedrag. */
export const isDatumParameter = (id) => /(^|[._])datum([._]|$)/.test(String(id ?? ""));
export const onbekendWoord = (m, t) => (isDatumParameter(m.parameter) ? t.wordtOnbekendDatum : t.wordtOnbekend);

/** Kernwaarde zonder tussenhaakjes of opsommingen, zodat de zin kort en volledig blijft. */
const kortWaarde = (w) => String(w).split(/;| \(/)[0].trim();

/** Toelichting zoals de bezoeker haar ziet: de uitgewerkte tekst van de regel (zie scripts/peil-mutatie-tekst.mjs, toelichtingVoor). */
export const toelichtingTekst = (m) => (typeof m.toelichting === "string" ? m.toelichting : m.tekst ?? "");

/** Eén volledige korte zin voor de compacte regel van "Wat er aankomt". Nooit afgekapt met een weglatingsteken, altijd met een punt. */
export function aankomstZin(m, t) {
  const toev = wordtToevoeging(m, t);
  if (m.datum_staat_vast) {
    const zin = eersteZin(ramingLabel(toelichtingTekst(m), t.ramingUitleg), 160);
    return zin && !zin.endsWith("…") ? metPunt(zin) : `${t.nu} ${kortWaarde(m.nu ?? "")}.`;
  }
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
  if (nu && m.ingangsdatum) return `${t.nu} ${nu}. ${t.wordt} ${onbekendWoord(m, t)}.`;
  return `${t.wordt} ${onbekendWoord(m, t)}.`;
}

/** Het label bij de bron van een regel, uit de export (bron_label). Alleen deze sleutels bestaan. */
export const BRONLABELS = ["nieuwsbron", "nieuwsbericht", "wetsvoorstel", "begrotingsstuk"];
