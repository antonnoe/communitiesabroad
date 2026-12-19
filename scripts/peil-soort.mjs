// De soort van een waarde op /peil: T (tarieven en bedragen), R (regels en termijnen) of G (marktprijzen en gegevensbronnen, geen wetgeving).
// scripts/peil-soort.json is per waarde nagelopen (19-12-2026). Een nieuwe waarde die daar nog niet in staat, krijgt de vuistregel op eenheid.
import { readFileSync } from "node:fs";
const VAST = JSON.parse(readFileSync(new URL("./peil-soort.json", import.meta.url), "utf8"));
export function soortVan(p, vast = VAST) {
  if (vast[p.id]) return vast[p.id];
  if (p.variabiliteitsklasse && p.variabiliteitsklasse !== "overheid_vastgesteld") return "G";
  return /EUR|euro|procent|fractie|factor/.test(p.eenheid ?? "") && !/maand|jaren|dagen|aantal/.test(p.eenheid ?? "") ? "T" : "R";
}

/** Korte wetsverwijzing van een berekeningsgrondslag, zonder kenmerken van versies en bestanden. */
export function korteBron(tekst) {
  // Alles tussen haakjes is toelichting of een bestandskenmerk, behalve (EU) en (EG) in de naam van een verordening.
  let t = String(tekst ?? "").split(";")[0];
  for (let i = 0; i < 3; i += 1) t = t.replace(/\s*\((?!EU\)|EG\))[^()]*\)/g, "");
  const kort = t.split(/\s*\((?!EU\)|EG\))|: (?:\p{L}+ )?'|, (?:geldende |in de )?versie|, gelezen|, stand |, geconsolideerde /u)[0].replace(/\s+,/g, ",").replace(/\s{2,}/g, " ").replace(/^[\s,.]+|[\s,.]+$/g, "");
  if (kort.length <= 100) return kort;
  const knip = Math.max(kort.lastIndexOf(", ", 100), kort.lastIndexOf(" (", 100), kort.lastIndexOf(" en ", 100));
  return knip > 20 ? kort.slice(0, knip) : kort.slice(0, kort.lastIndexOf(" ", 100));
}

// ---- Werknotities uit openbare teksten (19-12-2026) ----
// Peil bewaart bij sommige waarden een opmerking voor intern gebruik. Die hoort niet op een openbare pagina.
const NET = [
  [/; bandbreedte ([\d,.]+ tot [\d,.]+) volgens de keurder/g, "; bandbreedte $1"],
  [/, Uw volgt uit Ug en het kozijn \(zie de opmerking\)/g, ", die volgt uit het glas en het kozijn"],
  [/ De maandwaarden en het aandeel van mei tot en met september staan in de waarde\./g, ""],
  [/ Zone H2d is nog niet vastgesteld \(december in de tabel vermoedelijk een drukfout\);/g, " Zone H2d is nog in controle;"],
  [/daarna de afbouw van p\.fr\.gite\.degressieve_reeks/g, "daarna loopt de vrijstelling in stappen af"],
  [/De einddatum van de proef is te verifiëren\./g, "De einddatum van de proef is nog in controle."],
  [/ \(de grens tussen de schijven staat apart en is nog te verifiëren\)/g, " (de grens tussen de schijven is nog in controle)"],
  [/; het tarief is gemeentelijk en staat niet in dit register/g, "; het tarief bepaalt de gemeente"],
  [/; Peil legt de bron en de opbouw vast, geen tarief per gemeente/g, ""],
];
const WERKNOTITIE = /keurder|auditor|dit register|zie de opmerking|drukfout|te verifiëren|\b403\b|niet zelf gelezen|zoekladder|\biframe\b|\b[prd]\.(?:fr|nl|xb)\.[a-z]/i;
export const heeftWerknotitie = (t) => WERKNOTITIE.test(String(t ?? ""));
export const zonderWerknotitie = (t) => NET.reduce((s, [a, b]) => s.replace(a, b), String(t ?? ""));

// Waarden die zonder rekenmodel of programma niets zeggen: op /peil alleen de naam en de bron.
const ALLEEN_BRON = /^p\.fr\.(?:dpe\.(?:dh19_per_zone|nref19_per_zone|ue_plancher_terre_plein|b_reductiecoefficient|umur0_pierre|apports_internes|fractie_gratis_winsten|intermittentie|rendementen_installatie|ketel_fioul_standaard|verlichting|ventilatie_hulpenergie)|markt\.(?:apicarto_cadastre|apicarto_gpu|geopf_geocodage|georisques_api)|rga\.simulator_links)$/;
export const toontAlleenBron = (id, waarde) => ALLEEN_BRON.test(id) || heeftWerknotitie(waarde);

// Interne codes in lopende tekst: tussen haakjes vervallen ze, anders komt de naam ervoor in de plaats. Een veld dat alleen een code is (id) blijft.
const CODE = String.raw`\b[pr]\.(?:fr|nl|xb)\.[a-z0-9_]+(?:\.[a-z0-9_]+)*`;
const ALLEEN_CODE = new RegExp(`^${CODE}$`), TUSSEN_HAAKJES = new RegExp(String.raw`\s*\((?:zie )?${CODE}\)`, "g"), LOS = new RegExp(CODE, "g");
export function zonderInterneCodes(t, namen) {
  if (ALLEEN_CODE.test(t) || /^https?:/.test(t)) return t;
  return t.replace(/\s*\((?:BWBR|LEGIARTI|JORFTEXT)[\w-]*\)/g, "").replace(/\((?:BWBR|LEGIARTI|JORFTEXT)[\w-]*, /g, "(")
    .replace(TUSSEN_HAAKJES, "").replace(LOS, (id) => (namen.has(id) ? `“${namen.get(id)}”` : "een andere regel"));
}
