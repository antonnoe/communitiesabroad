// Opschonen en indelen van de omschrijvingen uit het mutatierapport (data/mutaties.json van Peil).
// De tekst van een mutatieregel is geschreven voor de bewaking, niet voor een bezoeker. Dit bestand haalt alles weg wat
// alleen intern iets betekent, ontdubbelt per parameter en scheidt regels die zelf zeggen dat er niets verandert.
import { haalProcesnotitiesWeg } from "./peil-bron.mjs";

// Technische termen: een zin of zinsdeel dat ze draagt is voor een bezoeker onbegrijpelijk of intern.
const TECHNISCH = /waarde_json|\bnull\b|\bfase\s+[abc]\b|\bm\.20\d{2}\.\d{3,4}\b|verificatie|akkoord|ijkmoment|titel van het artikel gelezen|secundaire bron/i;

const FR_WOORD = /\b(quelle|quel|quels|quelles|pour|à|compter|les|des|une|du|aux|sur|dans|avec|est|sont|le|la|du|au|par)\b/gi;
const NL_WOORD = /\b(het|een|van|voor|naar|wordt|worden|is|en|met|tot|per|niet|ook|dat|die|bij|als)\b/gi;

function isFransKop(zin) {
  const z = zin.trim();
  if (/\?\s*\.?$/.test(z) && /\b(quelle|quel|comment|pourquoi|que|qu')\b/i.test(z)) return true;
  const fr = (z.match(FR_WOORD) ?? []).length;
  const nl = (z.match(NL_WOORD) ?? []).length;
  return fr >= 2 && nl === 0;
}

// Haakjes met een technische term erin vervallen; "(raming)" blijft staan (de pagina vertaalt dat label zelf).
function haalHaakjesWeg(t) {
  let vorig;
  do {
    vorig = t;
    t = t.replace(/\s*\(([^()]*)\)/g, (m, binnen) => (TECHNISCH.test(binnen) ? "" : m));
  } while (t !== vorig);
  return t;
}

function splitsZinnen(t) {
  // Een zin eindigt op punt, vraagteken of uitroepteken gevolgd door een hoofdletter; afkortingen als "art. 4" en "n° 3210" houden stand.
  return t.split(/(?<=[.?!])\s+(?=[A-ZÉÈÀ"“])/).map((z) => z.trim()).filter(Boolean);
}

// De bron heet voor een bezoeker "Sleuteltabel 2027, rekenhulp bij het Belastingplan", zonder Kamerstuk- en bijlagenummers.
export const SLEUTELTABEL_NAAM = "Sleuteltabel 2027, rekenhulp bij het Belastingplan";
const SLEUTELTABEL_BRON = /(?:Fiscale )?sleuteltabel 2027(?: Prinsjesdag)?(?:\s*\(Kamerstuk[^()]*\))?/gi;
export function schoonOmschrijving(invoer) {
  const origineel = String(invoer ?? "").trim();
  if (!origineel) return "";
  const eindigtOpRaming = /\(raming\)\s*\.?\s*$/i.test(origineel);
  let t = haalProcesnotitiesWeg(origineel);
  t = t.replace(SLEUTELTABEL_BRON, SLEUTELTABEL_NAAM);
  t = haalHaakjesWeg(t);
  const zinnen = splitsZinnen(t);
  const over = [];
  zinnen.forEach((zin, i) => {
    if (i === 0 && isFransKop(zin)) return;
    if (!TECHNISCH.test(zin)) { over.push(zin); return; }
    // Binnen de zin: alleen de zinsdelen met een technische term vervallen, de rest van de zin blijft.
    const delen = zin.replace(/[.]+$/, "").split(/;\s+|,\s+(?:dus|zodat|want|omdat)\s+/);
    const goed = delen.filter((d) => !TECHNISCH.test(d)).map((d) => d.trim()).filter(Boolean);
    if (goed.length) over.push(goed.join("; ").replace(/[\s,;:]+$/, "") + ".");
  });
  let uit = publiekeTekst(over.join(" ")).replace(/\s+([,.;:])/g, "$1").replace(/\s{2,}/g, " ").trim();
  uit = uit.replace(/\.\./g, ".").replace(/^[\s,;:.]+/, "");
  if (eindigtOpRaming && uit && !/\(raming\)\s*\.?\s*$/i.test(uit)) uit = `${uit.replace(/\.$/, "")} (raming)`;
  return uit;
}

// Een regel die zelf zegt dat er niets verandert, is geen wijziging maar een bevestiging. Ook als de regel naast "de bedragen
// wijzigen niet" nog iets over voorwaarden of een label zegt: voor de bezoeker verandert het bedrag niet.
const NEGATIE = /\b(blijft|blijven|veranderen niet|verandert niet|verandert niets|wijzigen niet|wijzigt niet|wijzigt niets|hetzelfde tarief|hetzelfde bedrag|ongewijzigd)\b/i;
// Echte bedragswijziging: "naar <getal>", "verhoogt", "verlaagt", "afschaffing", "wordt <getal>".
const VERANDERING = /\bnaar\s+[\d]|\b(verhoogt|verlaagt|afschaffing|wordt\s+\d)/i;
export function zegtOnveranderd(tekst, nieuweWaarde = null, huidigeWaarde = null) {
  const t = String(tekst ?? "");
  if (nieuweWaarde && huidigeWaarde && String(nieuweWaarde).trim() === String(huidigeWaarde).trim()) return true;
  if (!NEGATIE.test(t)) return false;
  if (nieuweWaarde) return false;
  return !VERANDERING.test(t);
}

// Ontdubbelen per parameter: een regel zonder ingangsdatum valt weg als dezelfde parameter een regel met datum heeft.
export function ontdubbelPerParameter(lijst) {
  const metDatum = new Set(lijst.filter((m) => m.ingangsdatum).map((m) => m.parameter));
  return lijst.filter((m) => m.ingangsdatum || !metDatum.has(m.parameter));
}

// ---- Openbare tekst: datums als woorden, vakjargon eruit, haakjes gesloten ----
const MAAND_NL = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
/** "26-08-2026" en "2026-08-26" worden "26 augustus 2026", zodat een datum niet op het streepje kan afbreken. */
export function datumsNaarTekst(t) {
  return String(t ?? "")
    .replace(/\b(\d{1,2})[-/](\d{1,2})[-/]((?:19|20)\d{2})\b/g, (m, d, mm, j) => (+mm >= 1 && +mm <= 12 ? `${+d} ${MAAND_NL[+mm - 1]} ${j}` : m))
    .replace(/\b(20\d{2})-(\d{2})-(\d{2})\b/g, (m, j, mm, d) => (+mm >= 1 && +mm <= 12 ? `${+d} ${MAAND_NL[+mm - 1]} ${j}` : m));
}

/** Een open haakje of aanhalingsteken wordt gesloten of afgekapt op een woordgrens, zonder losse leestekens. */
export function netjesAfsluiten(invoer) {
  let t = String(invoer ?? "").trim();
  const opens = (t.match(/\(/g) ?? []).length - (t.match(/\)/g) ?? []).length;
  if (opens > 0) {
    const i = t.lastIndexOf("(");
    const binnen = t.slice(i + 1).trim();
    t = binnen.length >= 4 ? `${t}${")".repeat(opens)}` : t.slice(0, i);
  }
  const aanhaal = (t.match(/['‘"“]/g) ?? []).length;
  if (aanhaal % 2 === 1) {
    const i = Math.max(t.lastIndexOf("'"), t.lastIndexOf("‘"), t.lastIndexOf('"'), t.lastIndexOf("“"));
    t = t.slice(0, i);
  }
  return t.replace(/[\s,;:…'‘"“(-]+$/, "").replace(/\s{2,}/g, " ").trim();
}

/** Alles wat een bezoeker niet hoeft te zien of niet kan lezen: NOR-nummers, artikelnummers van een vrijstelling, m2. */
export function publiekeTekst(invoer) {
  let t = datumsNaarTekst(invoer);
  t = t
    .replace(/,?\s*\bNOR\s+[A-Z0-9]{8,}\b,?/g, "")
    .replace(/\s*\((?:art\.|artikel)\s*790 G\)/gi, "")
    .replace(/\b790 G-plafond\b/g, "plafond voor geldschenkingen")
    .replace(/\b(?:(?:art\.|artikel)\s*)?790 A bis\b/gi, "de vrijstelling voor giften voor nieuwbouw en energierenovatie")
    .replace(/\bm2\b/g, "m²")
    .replace(/\s+,/g, ",")
    .replace(/\s{2,}/g, " ");
  return t.trim();
}
