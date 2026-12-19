// De landgrens: een Nederlandse waarde komt nooit in een Franse berekening en andersom (besluit opdrachtgever 19-12-2026).
// Elke waarde en elke berekeningsgrondslag in Peil hoort bij precies één land: FR, NL of XB (recht tussen beide landen: belastingverdrag,
// CAK-bijdrage, Europese verordeningen). Een grondslag van het ene land mag alleen gebruiken wat bij datzelfde land hoort.
// Laat de wet zelf een berekening de grens overgaan, dan staat dat kruispunt hieronder met de reden. Elk ander kruispunt stopt de export.
export const KRUISPUNTEN = [
  { van: "r.fr.pv.heffing", naar: "p.xb.deruyter.prelevement_solidarite", reden: "Wie in een andere EU-staat verzekerd is, betaalt over de Franse meerwaarde alleen de prélèvement de solidarité." },
  { van: "r.fr.ps.verhuur_lmnp", naar: "p.xb.deruyter.prelevement_solidarite", reden: "Zelfde regel bij gemeubileerde verhuur." },
  { van: "r.fr.ps.vermogensinkomen", naar: "p.xb.deruyter.prelevement_solidarite", reden: "Zelfde regel bij vermogensinkomen." },
  { van: "r.fr.ps.verhuur_lmnp", naar: "r.xb.vo883.bevoegd_land_zorg", reden: "De Europese verordening bepaalt welk land de zorgkosten draagt." },
  { van: "r.fr.ps.vermogensinkomen", naar: "r.xb.vo883.bevoegd_land_zorg", reden: "De Europese verordening bepaalt welk land de zorgkosten draagt." },
  { van: "r.fr.csg.heffing_pensioen", naar: "r.xb.vo883.bevoegd_land_zorg", reden: "De Europese verordening bepaalt of Frankrijk CSG over het pensioen mag heffen." },
  { van: "r.fr.ir.abattement_pensioen", naar: "p.xb.cak.nominale_zvw_bijdrage_jaar", reden: "De betaalde CAK-bijdrage gaat van het pensioen af." },
  { van: "r.fr.ir.abattement_pensioen", naar: "r.xb.cak.verdragsbijdrage", reden: "De betaalde CAK-bijdrage gaat van het pensioen af." },
  { van: "r.fr.ir.revenu_fiscal_reference", naar: "r.xb.verdrag.taux_effectif", reden: "Nederlands inkomen telt volgens het belastingverdrag mee voor het tarief." },
  { van: "r.nl.zorgtoeslag.bedrag", naar: "p.xb.cak.woonlandfactor_fr", reden: "De zorgtoeslag van een verdragsgerechtigde wordt met de woonlandfactor vermenigvuldigd." },
  { van: "r.nl.erf.voorkoming_dubbele_belasting", naar: "r.fr.succ.territorialiteit", reden: "Nederland verrekent de erfbelasting die Frankrijk heft." },
];

const land = (id) => String(id).split(".")[1]?.toUpperCase();
const ANDER = { FR: "NL", NL: "FR" };
const HOST = { FR: /(^|\.)(overheid\.nl|belastingdienst\.nl|rijksoverheid\.nl|svb\.nl|hetcak\.nl|officielebekendmakingen\.nl)$/i, NL: /(^|\.)(gouv\.fr|service-public\.fr|urssaf\.fr|ameli\.fr|caf\.fr|insee\.fr)$/i };
const host = (u) => { try { return new URL(u).hostname; } catch { return ""; } };

/** @returns {{ fouten: string[], berekeningen: number, waarden: number, kruispunten: number }} */
export function controleerLandgrens(parameters, rekenregels, kruispunten = KRUISPUNTEN) {
  const fouten = [];
  const alles = new Map([...parameters, ...rekenregels].map((x) => [x.id, x]));
  for (const x of alles.values()) {
    if (!["FR", "NL", "XB"].includes(x.land) || land(x.id) !== x.land) fouten.push(`${x.id}: land ${x.land} past niet bij het id`);
    if (HOST[x.land]?.test(host(x.bron_url))) fouten.push(`${x.id}: land ${x.land} met een officiële bron van het andere land (${host(x.bron_url)})`);
  }
  const gebruikt = new Set();
  for (const r of rekenregels) {
    for (const id of [...(r.gebruikt_parameters ?? []), ...(r.gebruikt_rekenregels ?? [])]) {
      const x = alles.get(id);
      if (!x) { fouten.push(`${r.id}: gebruikt ${id}, maar dat bestaat niet`); continue; }
      if (r.land === "XB" || x.land === r.land) continue;
      const k = kruispunten.findIndex((y) => y.van === r.id && y.naar === id);
      if (k >= 0 && kruispunten[k].reden) { gebruikt.add(k); continue; }
      fouten.push(x.land === ANDER[r.land] ? `${r.id} (${r.land}) rekent met ${id} (${x.land})` : `${r.id} (${r.land}) gebruikt ${id} uit het recht tussen beide landen zonder vastgelegde reden`);
    }
  }
  // Noemt de tekst van een grondslag iets van het andere land dat niet als gebruikt is opgegeven, dan is dat ook een fout.
  for (const r of rekenregels) {
    const opgegeven = new Set([...(r.gebruikt_parameters ?? []), ...(r.gebruikt_rekenregels ?? [])]);
    const tekst = JSON.stringify([r.omschrijving, r.volgorde, r.uitzonderingen]);
    for (const id of new Set(tekst.match(/\b[pr]\.(?:fr|nl)\.[a-z0-9_.]*[a-z0-9_]/g) ?? [])) {
      if (ANDER[r.land] === land(id) && !opgegeven.has(id)) fouten.push(`${r.id} (${r.land}) noemt ${id} zonder opgave`);
    }
  }
  kruispunten.forEach((k, i) => { if (!gebruikt.has(i)) fouten.push(`kruispunt ${k.van} naar ${k.naar} bestaat niet meer, haal het van de lijst`); });
  return { fouten, berekeningen: rekenregels.length, per_land: { FR: rekenregels.filter((r) => r.land === "FR").length, NL: rekenregels.filter((r) => r.land === "NL").length }, waarden: parameters.length, kruispunten: kruispunten.length };
}
