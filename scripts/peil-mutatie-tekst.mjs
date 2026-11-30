// Opschonen en indelen van de omschrijvingen uit het mutatierapport (data/mutaties.json van Peil).
// De tekst van een mutatieregel is geschreven voor de bewaking, niet voor een bezoeker. Dit bestand haalt alles weg wat
// alleen intern iets betekent, ontdubbelt per parameter en scheidt regels die zelf zeggen dat er niets verandert.
import { haalProcesnotitiesWeg, normaliseerKenmerk } from "./peil-bron.mjs";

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
  // "Toelichting bij de correctie: ..." is een redactionele notitie van de bewaking over een eerdere regel, geen mededeling aan de bezoeker.
  const origineel = String(invoer ?? "").replace(/\s*Toelichting bij de correctie:[\s\S]*$/i, "").trim();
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
  uit = ramingOpruimen(uit);
  return uit && !/[.!?]$|\(raming\)$/i.test(uit) ? `${uit}.` : uit;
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

/**
 * Een open haakje of aanhalingsteken wordt gesloten of afgekapt op een woordgrens, zonder losse leestekens. Een apostrof
 * midden in een woord ("l'énergie", "d'accès") telt niet als aanhalingsteken. Lege haakjes verdwijnen.
 */
export function netjesAfsluiten(invoer) {
  let t = String(invoer ?? "").trim().replace(/\s*\(\s*\)/g, "");
  const opens = (t.match(/\(/g) ?? []).length - (t.match(/\)/g) ?? []).length;
  if (opens > 0) {
    const i = t.lastIndexOf("(");
    const binnen = t.slice(i + 1).trim();
    t = binnen.length >= 4 ? `${t}${")".repeat(opens)}` : t.slice(0, i);
  }
  // Openend: aan het begin, na een spatie of haakje, direct gevolgd door een teken. Sluitend: direct na een teken, voor een spatie, leesteken of het einde.
  const openRe = /(^|[\s(])(['‘"“])(?=[^\s'’"”])/g;
  const sluitRe = /(?<=[^\s'‘"“(])(['’"”])(?=$|[\s).,;:?!])/g;
  const open = [...t.matchAll(openRe)];
  const dicht = [...t.matchAll(sluitRe)];
  if (open.length > dicht.length) {
    const laatste = open[open.length - 1];
    const pos = laatste.index + laatste[1].length;
    const q = laatste[2];
    if (t.length - pos - 1 >= 4) t = `${t.replace(/[\s,;:…(-]+$/, "")}${q === "‘" ? "’" : q === "“" ? "”" : q}`;
    else t = t.slice(0, pos);
  }
  return t.replace(/[\s,;:…(-]+$/, "").replace(/\s{2,}/g, " ").trim();
}

/** Technische kenmerken (LEGIARTI-nummers, kenmerken van een regeling) horen niet in zichtbare tekst. */
export function zonderKenmerken(invoer) {
  let t = String(invoer ?? "");
  if (/LEGIARTI|LEGITEXT|JORFTEXT|JORFSCTA|LEGISCTA/.test(t)) {
    t = t.replace(/\b(?:LEGIARTI|LEGITEXT|JORFTEXT|JORFSCTA|LEGISCTA)\d+\b/g, "\u00a7");
    t = t.replace(/\(\u00a7\s*,\s*/g, "(").replace(/,\s*\u00a7(?=\s*[,;)])/g, "").replace(/\u00a7\s*,\s*/g, "").replace(/\u00a7/g, "");
    t = t.replace(/\(\s*\)/g, "").replace(/\(\s*([,;])/g, "(").replace(/\s+([,;.:)])/g, "$1").replace(/\s{2,}/g, " ");
  }
  // "kenmerk 4527716-1104927-WJZ" van een ministeriële regeling.
  t = t.replace(/,?\s*kenmerk\s+[A-Z0-9][A-Z0-9-]{6,}\b/g, "").replace(/\b\d{5,}-\d{5,}-[A-Z]{2,}\b/g, "");
  return t;
}

const NIET_VASTSTELLEND = /niet (?:de )?(?:vaststellend\w*|wettekst)|nog niet (?:vastgesteld|aangenomen)|voorstel, nog niet aangenomen/i;
/** Bronnaam voor een bezoeker: zonder "(niet vaststellend)" en dergelijke (dat zegt het label bij de regel), zonder kenmerken, netjes afgesloten. */
export function schoneBronNaam(invoer) {
  let t = zonderKenmerken(publiekeTekst(invoer, false));
  t = t.replace(/\s*\(([^()]*)\)/g, (m, binnen) => {
    if (!NIET_VASTSTELLEND.test(binnen)) return m;
    const rest = binnen.split(/\s*[;,]\s*/).filter((d) => d && !NIET_VASTSTELLEND.test(d) && !/^voorstel$/i.test(d));
    return rest.length ? ` (${rest.join(", ")})` : "";
  });
  return netjesAfsluiten(t);
}

const OVERHEID_HOST = /(^|\.)(gouv\.fr|assemblee-nationale\.fr|senat\.fr|cre\.fr|ademe\.fr|insee\.fr|vie-publique\.fr|banque-france\.fr|service-public\.fr|urssaf\.fr|ameli\.fr|europa\.eu|overheid\.nl|rijksoverheid\.nl|officielebekendmakingen\.nl|rijksfinancien\.nl|tweedekamer\.nl|eerstekamer\.nl|belastingdienst\.nl|svb\.nl|uwv\.nl|hetcak\.nl)$/;
/**
 * Label bij de bron van een regel met een secundaire bron:
 * wetsvoorstel (nog niet aangenomen), begrotingsstuk (niet vaststellend), nieuwsbericht (alleen een echt nieuwsbericht van een overheidssite),
 * nieuwsbron (alleen kranten en commerciële sites). Anders geen label.
 */
export function bronLabelVoor(url, naam, bronsoort, tekst = "") {
  if (bronsoort !== "secundair") return null;
  let host = "";
  try { host = new URL(url ?? "").hostname.replace(/^www\./, ""); } catch { return null; }
  const n = String(naam ?? "");
  if (/(^|\.)(assemblee-nationale|senat)\.fr$/.test(host)) return "wetsvoorstel";
  if (/sleuteltabel|begroting|miljoenennota|prinsjesdag/i.test(n) || /(^|\.)rijksfinancien\.nl$/.test(host)) return "begrotingsstuk";
  if (/\bPLF\b|\bPLFSS\b|projet de loi|wetsvoorstel|kamerstuk|tweede kamer|eerste kamer/i.test(n)) return "wetsvoorstel";
  if (/(^|\.)officielebekendmakingen\.nl$/.test(host)) return /sleuteltabel|begroting/i.test(tekst) ? "begrotingsstuk" : "wetsvoorstel";
  if (!OVERHEID_HOST.test(host)) return "nieuwsbron";
  if (/(^|\.)service-public\.(gouv\.)?fr$/.test(host)) return null;
  return /nieuwsbericht|actualit[eé]|persbericht/i.test(n) ? "nieuwsbericht" : null;
}

/** Alles wat een bezoeker niet hoeft te zien of niet kan lezen: NOR-nummers, artikelnummers van een vrijstelling, m2. */
export function publiekeTekst(invoer, procent = true) {
  let t = zonderKenmerken(datumsNaarTekst(invoer));
  t = t
    .replace(/\b([Vv])olgens de registertekst\b/g, "$1olgens Peil")
    .replace(/\bde registertekst\b/g, "Peil")
    .replace(/\bregistertekst\b/gi, "Peil")
    .replace(/;?\s*concreet percentage niet primair bekend/gi, "; percentage nog niet bekend")
    .replace(/\b(de )?belastingjaren (\d{4})\b(?!\s*(?:,|\/|-|en\b|tot\b|t\/m\b))/g, (m, de, j) => `${de ? "het " : ""}belastingjaar ${j}`)
    .replace(/(?<![A-Za-z0-9])m2(?!\d)/g, "m²")
    .replace(/,?\s*\bNOR\s+[A-Z0-9]{8,}\b,?/g, "")
    .replace(/\s*\((?:art\.|artikel)\s*790 G\)/gi, "")
    .replace(/\b790 G-plafond\b/g, "plafond voor geldschenkingen")
    .replace(/\b(?:(?:art\.|artikel)\s*)?790 A bis\b/gi, "de vrijstelling voor giften voor nieuwbouw en energierenovatie")
    .replace(/\s+,/g, ",")
    .replace(/\s{2,}/g, " ");
  if (procent) t = t.replace(/(\d[\d.,/]*)\s?%-(\w)/g, "$1-procents$2").replace(/(\d[\d.,]*)\s?%/g, "$1 procent");
  return t.trim();
}

// ---- Weergave van een mutatieregel: toelichting zonder herhaling, nieuwe waarde zonder dubbele datum ----
const MAAND_RE = MAANDEN_RE();
function MAANDEN_RE() { return MAAND_NL.join("|"); }
const getallenIn = (t) =>
  (String(t ?? "").replace(new RegExp(`\\b\\d{1,2} (?:${MAAND_RE}) \\d{4}\\b`, "gi"), " ").match(/\d[\d.,]*\d|\d/g) ?? [])
    .filter((g) => !/^(?:19|20)\d\d$/.test(g));
const VOORBEHOUD = /\bnog niet (?:gepubliceerd|vastgesteld|aangenomen|nagelezen|gelezen)\b|\bvolgt bij\b|\bhangt af\b|\bformele regeling\b/i;
const hoofdletter = (z) => z.charAt(0).toUpperCase() + z.slice(1);

/**
 * De toelichting bij een regel zoals de bezoeker haar ziet. Met een nieuwe waarde (die "(verwacht)" of "(nog niet definitief)" al zegt)
 * vervalt een toelichting die alleen de getallen van "Nu" en "Wordt" herhaalt; een voorbehoud blijft staan. "Verwacht:" aan het begin
 * vervalt zodra de regel zelf "(verwacht)" draagt. Altijd een punt aan het eind, nooit een leeg "()".
 */
export function toelichtingVoor({ tekst, nieuwe_waarde, nu, bronsoort }) {
  let t = String(tekst ?? "").trim();
  if (!t) return "";
  t = t.replace(/Wetsvoorstel (\d+) \([^)]*\) staat[^.]*\./, "Daarnaast ligt wetsvoorstel $1 voor (nog niet aangenomen).");
  if (nieuwe_waarde) t = t.replace(/\s*De officiële tekst is nog niet nagelezen\.?/, "").trim();
  if (nieuwe_waarde) {
    const bekend = new Set([...getallenIn(nieuwe_waarde), ...getallenIn(nu)]);
    const nieuw = getallenIn(t).filter((g) => !bekend.has(g));
    if (nieuw.length === 0) {
      if (!VOORBEHOUD.test(t) || VOORBEHOUD.test(nieuwe_waarde)) return "";
      const deel = t.split(/;\s+/).filter((d) => VOORBEHOUD.test(d));
      t = deel.join("; ");
    }
    if (bronsoort === "secundair" || bronsoort === "raming") t = t.replace(/^Verwacht(?:, afgeleid)?:\s*/i, "");
  }
  t = hoofdletter(t.replace(/\s*\(\s*\)/g, "").trim());
  return /[.!?]$|\(raming\)$/i.test(t) ? t : `${t}.`;
}

/** "per 1 januari 2027" in de nieuwe waarde valt weg als de ingangsdatum al in de kop van de regel staat. */
export function zonderIngangsdatum(waarde, ingangsdatum) {
  if (!waarde || !ingangsdatum) return waarde;
  const [j, m, d] = ingangsdatum.split("-").map(Number);
  const datum = `${d} ${MAAND_NL[m - 1]} ${j}`;
  const re = new RegExp(`(?<=[^;:\\s])\\s+(?:per|vanaf|met ingang van|op)\\s+${datum}(?!\\s*(?:tot|t/m))`, "gi");
  const clauseStart = new RegExp(`(?<=[;:]\\s)(?:per|vanaf|met ingang van)\\s+${datum}\\s+komt\\b`, "gi");
  return waarde.replace(clauseStart, "er komt").replace(re, "").replace(/\s+([,.;:)])/g, "$1").replace(/\s{2,}/g, " ").trim();
}

/** Zin eindigt op een punt. */
export const eindpunt = (z) => { const t = String(z ?? "").trim(); return t && !/[.!?]$/.test(t) ? `${t}.` : t; };

/** Het deel van een tekst vóór de eerste ";" of (met max) de eerste komma of haak op het hoogste niveau, nooit midden in haakjes of aanhalingstekens. */
function bovenNiveauKnippen(t, max) {
  let diep = 0, inQ = null;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inQ) { if (c === inQ && !/[A-Za-zÀ-ÿ]/.test(t[i + 1] ?? "")) inQ = null; continue; }
    if ((c === "'" || c === '"') && (i === 0 || /[\s(]/.test(t[i - 1]))) { inQ = c; continue; }
    if (c === "(") { if (diep === 0 && max && i >= 10 && t.length > max) return t.slice(0, i); diep++; continue; }
    if (c === ")") { diep = Math.max(0, diep - 1); continue; }
    if (diep === 0 && c === ";") return t.slice(0, i);
    if (diep === 0 && max && t.length > max && c === "," && t[i + 1] === " " && i >= 10) return t.slice(0, i);
  }
  return t;
}

/** Naam van de bron op een zoekkaart: de eerste vindplaats, zonder datums van de bronpagina en kenmerken, nooit afgekapt midden in een woord. */
export function bronNaamZoek(kenmerk) {
  let t = zonderKenmerken(publiekeTekst(normaliseerKenmerk(kenmerk), false)).trim();
  if (!t) return null;
  t = t.replace(/\s*\(\s*bijgewerkt door de bron op [^)]*\)/gi, "").replace(/\s*,?\s*bijgewerkt door de bron op \d{1,2} [a-z]+ \d{4}/gi, "");
  t = bovenNiveauKnippen(t.trim(), 100);
  const naam = schoneBronNaam(t);
  return naam.length >= 3 ? naam : null;
}

/** "(raming)" staat er alleen bij een bedrag; zonder bedrag in de zin valt het woord weg. */
export function ramingOpruimen(tekst) {
  const uit = String(tekst ?? "");
  const onbekend = /nog niet (gepubliceerd|vastgesteld|bekend)|niet gepubliceerd|volgt/i.test(uit);
  if (/\(raming[^)]*\)/i.test(uit) && (onbekend || !/\d[\d.,]*\s*(euro|%|procent)/i.test(uit))) return uit.replace(/\s*\(raming[^)]*\)/gi, "").replace(/\s+([,.;:])/g, "$1").trim();
  return uit;
}

/** Korte waarde voor de zoekkaart: bij een reeks met "vanaf <jaar>" alleen het deel dat vanaf de ingangsdatum geldt, zonder tegenspraak. */
export function zoekWaarde(waarde, ingangsdatum) {
  if (!waarde || !ingangsdatum || !waarde.includes(";")) return waarde;
  const jaar = ingangsdatum.slice(0, 4);
  const deel = waarde.split(/;\s+/).find((d) => new RegExp(`vanaf ${jaar}\\b`).test(d));
  return deel ? deel.replace(new RegExp(`\\s*vanaf ${jaar}\\b`), "").replace(/\s+,/g, ",").trim() : waarde;
}

/**
 * De bronnaam volgt het bronadres: een Staatscourant-adres heet "Staatscourant <jaar>, <nummer>", nooit "Staatsblad" of de naam van de website.
 * Zonder adres of bij een ander adres blijft de naam zoals ze is.
 */
export function bronNaamVolgtAdres(naam, url) {
  let u;
  try { u = new URL(url ?? ""); } catch { return naam ?? null; }
  const n = naam ?? null;
  if (!/(^|\.)officielebekendmakingen\.nl$/.test(u.hostname)) return n;
  const stcrt = /\/stcrt-(\d{4})-(\d+)\.html/i.exec(u.pathname);
  if (stcrt && !/staatscourant/i.test(n ?? "")) return `Staatscourant ${stcrt[1]}, ${stcrt[2]}`;
  const stb = /\/stb-(\d{4})-(\d+)\.html/i.exec(u.pathname);
  if (stb && !/staatsblad\s+\d{4}/i.test(n ?? "")) return `Staatsblad ${stb[1]}, ${stb[2]}`;
  if (/\/(kst|blg)-\d+/i.test(u.pathname) && /staatsblad/i.test(n ?? "")) return "Kamerstuk, Officiële bekendmakingen";
  return n;
}

/** Hostnaam voor een bron die alleen een adres heeft (zonder naam in de mutatieregel). */
export function bronNaamUitAdres(url) {
  let h = "";
  try { h = new URL(url ?? "").hostname.replace(/^www\./, ""); } catch { return null; }
  if (/(^|\.)service-public\.(gouv\.)?fr$/.test(h)) return "Service-public (DILA)";
  if (/(^|\.)legifrance\.gouv\.fr$/.test(h)) return "Journal officiel (Légifrance)";
  if (/(^|\.)bofip\.impots\.gouv\.fr$/.test(h)) return "DGFiP";
  if (/(^|\.)svb\.nl$/.test(h)) return "SVB";
  return null;
}

/**
 * Teksten die een bezoeker niet moet zien of die gelijkgetrokken moeten worden. Eén lijst, toegepast op de hele export;
 * een regel die in Peil zelf beter kan staat in het eindrapport.
 */
const PUBLIEK_VERVANG = [
  [/\s*\(leeftijden in de tekst in woorden\)/gi, ""],
  [/\s*Per 25 oktober 2026 is nog geen regeling gevonden\./g, ""],
  [/Verwacht: verhoogde aandacht, politieke discussie zonder besluit\./g, "Politieke discussie, nog geen voorstel."],
  [/\s*De bron noemt de nieuwe drempels voor het jaar 2026\./g, ""],
  [/wet van financiën (20\d\d)/gi, "loi de finances $1"],
  [/gaat gelden voor PME en TPE/g, "gaat gelden voor PME en micro-entreprises"],
  // Franchise medisch transport: de toelichting gaat over het vergoedingspercentage, niet over de franchise.
  [/Verwacht: per 2027: PLFSS 2027 kondigt verlaging van de vergoeding voor sanitair vervoer aan \(thans 55 procent\); percentage nog niet bekend\./g, "Gaat over het vergoedingspercentage, niet over de franchise: PLFSS 2027 kondigt per 2027 een lagere vergoeding voor sanitair vervoer aan (thans 55 procent); het nieuwe percentage is nog niet bekend."],
];
export const publiekVervang = (t) => PUBLIEK_VERVANG.reduce((x, [re, door]) => x.replace(re, door), String(t));
/** "%" in een parameternaam wordt "procent". */
export const naamZonderProcent = (t) => String(t).replace(/(\d)\s*%/g, "$1 procent").replace(/%/g, "procent");

const WOORD = (w) => w.toLowerCase().replace(/^[^a-z0-9à-ÿ]+|[^a-z0-9à-ÿ]+$/g, "");
/** Zinnen van een toelichting die (bijna) volledig herhalen wat de kop, "Nu" of "Wordt" al zeggen, vallen weg. */
export function zonderHerhaling(toelichting, ...bekend) {
  const basis = new Set(bekend.join(" ").split(/\s+/).map(WOORD).filter(Boolean));
  const zinnen = String(toelichting ?? "").split(/(?<=[.!?])\s+(?=[A-ZÉ])/);
  const over = zinnen.filter((z) => {
    const w = z.split(/\s+/).map(WOORD).filter((x) => x.length > 3 || /\d/.test(x));
    if (w.length < 4) return true;
    return w.filter((x) => basis.has(x)).length / w.length < 0.8;
  });
  return over.join(" ");
}
