import fs from "fs";
import path from "path";

// Data voor de open keuken van /peil. Alles komt uit public/manifest/, gemaakt door scripts/peil-export.mjs.
// Ontbreekt een bestand of is het stuk, dan krijgt de pagina een lege stand en breekt niets.

const map = path.join(process.cwd(), "public", "manifest");

function lees<T>(naam: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(map, naam), "utf8")) as T;
  } catch {
    return null;
  }
}

export interface PeilOpen {
  stand: string;
  versie: string | null;
  versiedatum: string | null;
  peildatum: string | null;
  tellers: {
    bedragen: number;
    per_land: { FR: number; NL: number; XB: number };
    gecontroleerd: number;
    tools: number;
    register_totaal?: number;
    register_per_land?: { FR: number; NL: number; XB: number };
    register_per_status?: { vastgesteld: number; te_verifieren: number; raming: number; vervallen: number };
  };
  verificaties: Record<string, number>;
  open: { te_verifieren: number; tool_wijkt_af: number | null; tool_wijkt_af_gemeten_op?: string | null; bron_state: string };
  afwijkingen?: {
    gemeten_op: string;
    aantoonbaar: number;
    niet_te_meten: number;
    opgelost: number;
    lijst: { naam: string; tools: string[] }[];
  } | null;
  signalen?: { verouderd: number; veranderd: number; gaat_veranderen: number; niet_bewaakt: number } | null;
  bronnen?: { lijst: { naam: string; aantal: number }[]; overig: number };
  tools?: {
    lijst: { naam: string; aantal: number; slug: string; automatisch: boolean }[];
    signaalroute: { naam: string; aantal: number; peil_versie: string | null; gelukt: boolean | null; datum: string | null; heeft_toolkaart: boolean }[];
  };
  bewaking: {
    laatste_run: string | null;
    bron: string | null;
    samenvatting?: {
      run: string | null;
      kandidaten?: number | null;
      waakpunten: number | null;
      naar_opdrachtgever: number | null;
      voorstel_a: number | null;
      voorstel_b: number | null;
      geen: number | null;
      regels_toegevoegd: number | null;
      aantal_kandidaten?: number | null;
      aantal_waakpunten?: number | null;
      naar_beheerder?: number | null;
      ter_beoordeling: { naam: string; herkomst: "nieuws" | "wijziging" }[];
    } | null;
    status?: BewakingFeiten;
  };
}

export interface BewakingFeiten {
  bronwacht_run: string | null;
  bewaking_run: string | null;
  bewaking_fouten: number | null;
  niet_opgehaald: number | null;
  niet_beoordeeld: number | null;
  legifrance: string | null;
}

export type BewakingNiveau = "groen" | "oranje" | "rood";

const UUR = 3600000;

/**
 * Statuschip: groen alleen als de laatste bronwacht-run én de laatste bewakingsrun recent en zonder fouten zijn gelukt.
 * Oranje: de runs zijn er, maar een deel is mislukt of een run is ouder dan 30 uur. Rood: een run ontbreekt of is ouder dan 48 uur,
 * of er is niets beoordeeld. De reden is een sleutel uit content/peil.md (kop.reden...).
 */
export function bewakingNiveau(f: BewakingFeiten | undefined, nu: Date = new Date()): { niveau: BewakingNiveau; reden: string | null } {
  if (!f || !f.bronwacht_run || !f.bewaking_run) return { niveau: "rood", reden: "redenGeenGegevens" };
  const leeftijd = (iso: string) => (nu.getTime() - new Date(iso).getTime()) / UUR;
  const bw = leeftijd(f.bronwacht_run);
  const bk = leeftijd(f.bewaking_run);
  if (Number.isNaN(bw) || Number.isNaN(bk)) return { niveau: "rood", reden: "redenGeenGegevens" };
  if (bw > 48) return { niveau: "rood", reden: "redenBronwachtOud" };
  if (bk > 48) return { niveau: "rood", reden: "redenBewakingOud" };
  if ((f.bewaking_fouten ?? 0) > 0 && (f.niet_beoordeeld ?? 0) > 0) return { niveau: "rood", reden: "redenFouten" };
  if (bw > 30) return { niveau: "oranje", reden: "redenBronwachtOud" };
  if (bk > 30) return { niveau: "oranje", reden: "redenBewakingOud" };
  if ((f.bewaking_fouten ?? 0) > 0) return { niveau: "oranje", reden: "redenFouten" };
  if ((f.niet_opgehaald ?? 0) > 0) return { niveau: "oranje", reden: "redenNietOpgehaald" };
  if ((f.niet_beoordeeld ?? 0) > 0) return { niveau: "oranje", reden: "redenNietBeoordeeld" };
  if (f.legifrance !== null && f.legifrance !== "uitgevoerd") return { niveau: "oranje", reden: "redenLegifrance" };
  return { niveau: "groen", reden: null };
}

export interface MutatieControle {
  datum: string | null;
  uitkomst: string;
}

export interface Mutatie {
  id: string;
  parameter: string;
  naam: string;
  fase: "a" | "b" | "c";
  ingangsdatum: string | null;
  tekst: string;
  nu?: string | null;
  vorige_waarde: string | null;
  nieuwe_waarde: string | null;
  bron_naam: string | null;
  bron_url: string | null;
  bronsoort: string | null;
  vastgelegd_op: string | null;
  controles: MutatieControle[];
  akkoord: boolean;
  corrigeert?: string;
  verwacht?: boolean;
  volgens_register?: boolean;
}

export interface PeilMutaties {
  stand: string;
  bijgewerkt: string | null;
  aantal: number;
  per_fase: { a: number; b: number; c: number };
  aantal_bevestigd_ongewijzigd?: number;
  wijzigingen: Mutatie[];
  bevestigd_ongewijzigd?: Mutatie[];
}

export interface PeilWaarschuwer {
  stand: string;
  bron: "waarschuwer" | "bewaking" | null;
  periode_dagen: number;
  aantal_raakt_bedrag: number | null;
  berichten_gelezen?: number | null;
  dagen_gelezen?: number | null;
  bronnen?: { naam: string; gelukt: boolean }[];
  bijgewerkt: string | null;
}

export const getPeilOpen = () => lees<PeilOpen>("peil-open.json");
export const getPeilMutaties = () => lees<PeilMutaties>("peil-mutaties.json");
export const getPeilWaarschuwer = () => lees<PeilWaarschuwer>("peil-waarschuwer.json");

const TZ = "Europe/Amsterdam";

/** Vandaag als YYYY-MM-DD in de tijdzone van de lezer van de site. */
export function vandaagIso(nu: Date = new Date()): string {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(nu);
  return d;
}

function dagnummer(iso: string): number {
  const [j, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(j, m - 1, d) / 86400000);
}

export function dagenTussen(van: string, tot: string): number {
  return dagnummer(tot) - dagnummer(van);
}

/** Mediaan en aantal ouder dan 90 dagen, uit de controledatums van alle bedragen. */
export function controleLeeftijd(verificaties: Record<string, number>, vandaag: string): { mediaan: number | null; ouderDan90: number; totaal: number } {
  const dagen: number[] = [];
  for (const [datum, n] of Object.entries(verificaties)) {
    const leeftijd = Math.max(0, dagenTussen(datum, vandaag));
    for (let i = 0; i < n; i++) dagen.push(leeftijd);
  }
  if (!dagen.length) return { mediaan: null, ouderDan90: 0, totaal: 0 };
  dagen.sort((a, b) => a - b);
  const mid = Math.floor(dagen.length / 2);
  const mediaan = dagen.length % 2 ? dagen[mid] : Math.round((dagen[mid - 1] + dagen[mid]) / 2);
  return { mediaan, ouderDan90: dagen.filter((x) => x > 90).length, totaal: dagen.length };
}

/** Tijd (uu:mm) en datum van een ISO-tijdstip in de tijdzone van de site. */
export function tijdstip(iso: string | null): { datum: string; tijd: string } | null {
  if (!iso) return null;
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return null;
  return {
    datum: vandaagIso(t),
    tijd: new Intl.DateTimeFormat("nl-NL", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(t),
  };
}

const FASE_VOLGORDE = { c: 0, b: 1, a: 2 } as const;

/** De eerstvolgende wijzigingen: ingangsdatum vandaag of later, op datum, binnen een datum de verste fase eerst. */
export function eerstvolgende(m: Mutatie[], vandaag: string, max: number): Mutatie[] {
  return m
    .filter((x) => x.ingangsdatum !== null && x.ingangsdatum >= vandaag)
    .sort((a, b) => a.ingangsdatum!.localeCompare(b.ingangsdatum!) || FASE_VOLGORDE[a.fase] - FASE_VOLGORDE[b.fase] || a.id.localeCompare(b.id))
    .slice(0, max);
}

/** Aantal wijzigingen per ingangsdatum, voor de eerstvolgende datums. */
export function perIngangsdatum(m: Mutatie[], vandaag: string, max: number): { datum: string; aantal: number }[] {
  const telling = new Map<string, number>();
  for (const x of m) if (x.ingangsdatum && x.ingangsdatum >= vandaag) telling.set(x.ingangsdatum, (telling.get(x.ingangsdatum) ?? 0) + 1);
  return [...telling].sort((a, b) => a[0].localeCompare(b[0])).slice(0, max).map(([datum, aantal]) => ({ datum, aantal }));
}


/**
 * "(raming)" in een toelichting. De uitleg staat er alleen als de regel echt een geraamd bedrag noemt (een getal met euro of
 * procent) en nergens zegt dat het bedrag nog niet bekend is; anders valt het woord weg. Staat "nog niet vastgesteld" al in de
 * tekst, dan komt de uitleg niet nog een keer.
 */
export function ramingLabel(tekst: string, uitleg: string): string {
  const heeftRaming = /\(raming\)/i.test(tekst);
  let t = tekst.replace(/\s*\(raming\)\s*/gi, " ").replace(/\s{2,}/g, " ").trim();
  if (!heeftRaming) return t;
  const noemtBedrag = /\d[\d.,]*\s*(euro|%|procent)/i.test(t);
  const onbekend = /nog niet (gepubliceerd|vastgesteld|bekend)|blijft|blijven|verlengt|niet gepubliceerd|volgt/i.test(t);
  if (noemtBedrag && !onbekend) t = `${t.replace(/[.;,]$/, "")} (${uitleg})`;
  return t;
}

const MAANDEN = "januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december";
/** Vaste spaties in datums, bedragen en artikelnummers, zodat ze niet over twee regels breken. */
export function nietBreken(t: string): string {
  return t
    .replace(new RegExp(`\\b(\\d{1,2}) (${MAANDEN}) (\\d{4})`, "gi"), "$1\u00a0$2\u00a0$3")
    .replace(/(\d[\d.,]*) (euro|procent|%|jaar|maanden|uur)(?!\w)/gi, "$1\u00a0$2")
    .replace(/\b(\d{2,4}) ([A-Z])\b/g, "$1\u00a0$2")
    .replace(/\b(art\.|artikel|n°|nr\.|Stcrt\.) (\d)/gi, "$1\u00a0$2");
}

const OVERHEID = /(^|\.)(gouv\.fr|service-public\.fr|overheid\.nl|rijksoverheid\.nl|officielebekendmakingen\.nl|europa\.eu|legifrance\.gouv\.fr|belastingdienst\.nl|svb\.nl|uwv\.nl|hetcak\.nl|urssaf\.fr|ameli\.fr)$/;
/** Label bij een secundaire bron: "nieuwsbron" buiten overheidsdomeinen, "nieuwsbericht overheid" op een overheidssite, nooit bij Service-public. */
export function bronLabel(url: string | null, bronsoort: string | null): "nieuwsbron" | "nieuwsbericht" | null {
  if (bronsoort !== "secundair") return null;
  let host = "";
  try { host = new URL(url ?? "").hostname.replace(/^www\./, ""); } catch { return "nieuwsbron"; }
  if (/(^|\.)service-public\.(gouv\.)?fr$/.test(host)) return null;
  return OVERHEID.test(host) ? "nieuwsbericht" : "nieuwsbron";
}
