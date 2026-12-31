#!/usr/bin/env node
// Maakt public/manifest/peil-zoek.json uit het privé-register van Peil.
// Gebruik: node scripts/peil-export.mjs /pad/naar/register.json
// Alleen parameters met status "vastgesteld", met een vaste lijst openbare velden.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { trefwoordenVoor } from "./peil-trefwoorden.mjs";
import { bronVelden, normaliseerKenmerk } from "./peil-bron.mjs";
import { aantalControleurs, VEREIST_AANTAL_CONTROLEURS } from "./peil-controleurs.mjs";
import { bronwachtInfo, nachtelijkGeslaagd, zonderOnzichtbaar } from "./peil-bronwacht.mjs";
import { eersteZin, isDatumParameter, statusVan as regelStatus } from "./peil-weergave.mjs";
import { controleerLandgrens } from "./peil-landgrens.mjs";
import { korteBron, soortVan, toontAlleenBron, zonderInterneCodes, zonderWerknotitie } from "./peil-soort.mjs";
import { bronNaamUitAdres, bronNaamVolgtAdres, naamZonderProcent, publiekVervang, zonderHerhaling, bronLabelVoor, zoekWaarde, bronNaamZoek, datumsNaarTekst, eindpunt, ontdubbelPerParameter, publiekeTekst, ramingOpruimen, schoneBronNaam, schoonOmschrijving, toelichtingVoor, zegtOnveranderd, zonderIngangsdatum } from "./peil-mutatie-tekst.mjs";

/** JSON voor publiek gebruik: "m2" wordt "m²". */
const json = (o) => zonderOnzichtbaar(publiekVervang(JSON.stringify(o, (k, v) => (typeof v !== "string" ? v : zonderInterneCodes((k === "naam" || k === "naam_nl") ? naamZonderProcent(v) : v, interneNamen))).replace(/(?<![A-Za-z0-9])m2(?!\d)/g, "m²")));
// Namen bij interne codes; gevuld zodra het register is gelezen.
const interneNamen = new Map();
const exportDag = (process.env.PEIL_EXPORT_DATUM ?? new Date().toISOString()).slice(0, 10);
const kenm = (k) => publiekeTekst(datumsNaarTekst(normaliseerKenmerk(k)), false).replace(/ door verificateur en keurder/g, "");
const bron = process.argv[2];
if (!bron) {
  console.error("Gebruik: node scripts/peil-export.mjs /pad/naar/register.json [/pad/naar/tools.json]");
  process.exit(1);
}
const register = JSON.parse(readFileSync(bron, "utf8"));
// Bronwacht van Peil (peil/bronwacht.json, twee mappen boven data/): voor de datum waarop een bronpagina voor het laatst is nagelopen.
const bronwachtVroeg = (() => { try { return JSON.parse(readFileSync(join(dirname(bron), "..", "..", "peil", "bronwacht.json"), "utf8")); } catch { return null; } })();
const toolsBron = process.argv[3] ?? join(dirname(bron), "tools.json");
const toolsBestand = JSON.parse(readFileSync(toolsBron, "utf8"));
// Koppelregel (repo-namen case-insensitief): een tool hoort bij een parameter als (a) minstens één gebruikt_in-regel
// van die repo afwijkend:false heeft met waarde_in_tool niet "niet doorgerekend", (b) dezelfde repo bij die parameter
// geen regel met afwijkend:true heeft en (c) de tool in tools.json een openbaar-veld met naam en url heeft.
// Alleen naam en url gaan mee naar buiten, nooit repo, locatie of waarde_in_tool.
const openbaarPerRepo = new Map();
for (const t of toolsBestand.tools ?? []) {
  if (t.repo && t.openbaar?.naam && t.openbaar?.url) {
    openbaarPerRepo.set(String(t.repo).toLowerCase(), {
      naam: t.openbaar.naam,
      url: t.openbaar.url,
      slug: t.peil_slug ?? null,
      omschrijving: t.openbaar.omschrijving ?? "",
    });
  }
}
// Hoort deze parameter (volgens de koppelregel) bij deze repo (kleine letters)?
function hoortBij(p, repo) {
  const eigen = (p.gebruikt_in ?? []).filter((g) => String(g.repo ?? "").toLowerCase() === repo);
  if (eigen.some((g) => g.afwijkend === true)) return false;
  return eigen.some((g) => g.afwijkend === false && !/niet doorgerekend/i.test(String(g.waarde_in_tool ?? "")));
}
function toolsVoor(p) {
  const gevonden = new Map();
  for (const [repo, openbaar] of openbaarPerRepo) {
    if (!hoortBij(p, repo)) continue;
    gevonden.set(openbaar.naam + "|" + openbaar.url, { naam: openbaar.naam, url: openbaar.url });
  }
  return [...gevonden.values()].sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
}
const stand = register.meta?.peildatum ?? register.meta?.versiedatum;
// Datum van de uitgave van Peil (sinds Peil 1.14.4 los van de peildatum): de kaart zegt bij welke uitgave zij hoort.
const versiedatum = register.meta?.versiedatum ?? stand;

// De eerstvolgende vastgestelde periode na de stand (bijvoorbeeld de woonlandfactor 2027, vastgesteld in
// oktober 2026 en geldig vanaf 1 januari 2027). Die gaat mee, zodat de kaart en de zoekpagina het nieuwe
// bedrag met zijn bron al noemen voordat het ingaat. Alleen periodes met status vastgesteld, nooit ramingen.
function volgendePeriode(p) {
  const v = (p.perioden ?? []).find((x) => x.status === "vastgesteld" && x.geldig_van > stand);
  if (!v) return null;
  return {
    geldig_van: v.geldig_van,
    waarde_weergave: v.waarde_weergave,
    bron_url: v.bron_url ?? null,
    bron_kenmerk: v.bron_kenmerk ? kenm(v.bron_kenmerk) : null,
    verificatiedatum: v.verificatiedatum ?? null,
  };
}

// Tijdelijk niet openbaar tot de lopende keuring klaar is (naam misleidend zonder toelichting).
// Leeg: na de keuring van 19-10-2026 staan twijfelgevallen in Peil zelf op te_verifieren.
const TIJDELIJK_UIT = new Set([]);

// Indeling in categorieën: ÉÉN plek, op het begin van de id (p.<land>.<onderwerp>).
const CATEGORIEEN = {
  "Inkomstenbelasting": ["p.fr.ir", "p.fr.lpf", "p.fr.ps", "p.fr.csg", "p.fr.micro", "p.nl.ib", "p.nl.box2", "p.nl.box3", "p.xb.verdrag", "p.xb.deruyter"],
  "Erven en schenken": ["p.fr.succ", "p.fr.don", "p.fr.erf", "p.fr.av", "p.nl.erf", "p.nl.schenk", "p.fr.regime", "p.xb.huwvermogen", "p.xb.erfvo"],
  "Vastgoed en wonen": ["p.fr.dmto", "p.fr.notaris", "p.fr.pv", "p.fr.ifi", "p.fr.tf", "p.fr.th", "p.fr.lokaal", "p.fr.huur", "p.fr.vefa", "p.fr.bouw", "p.fr.diagnostics", "p.fr.gite", "p.fr.lmp", "p.fr.assur", "p.fr.koopakte", "p.fr.vastgoed", "p.nl.ovb", "p.fr.rga", "p.fr.aanneming"],
  "Zorg, sociaal en administratie": ["p.fr.secu", "p.fr.mutuelle", "p.fr.ash", "p.fr.ajpa", "p.fr.zorg", "p.fr.apa", "p.fr.aspa", "p.fr.retraite", "p.fr.csi", "p.fr.etatcivil", "p.nl.aow", "p.nl.zorg", "p.nl.zorgtoeslag", "p.nl.zvw", "p.nl.wlz", "p.nl.leges", "p.nl.kinderbijslag", "p.fr.famille", "p.xb.cak", "p.xb.ehic", "p.xb.s1", "p.xb.vo883", "p.nl.pensioen", "p.nl.anw", "p.fr.sejour", "p.fr.nationaliteit", "p.nl.nationaliteit", "p.fr.bestuursrecht", "p.fr.post", "p.fr.civiel", "p.xb.civiel", "p.fr.bank", "p.xb.bank", "p.fr.rijbewijs", "p.fr.voertuig", "p.fr.verkeersboete", "p.xb.verkeersboete", "p.nl.brp", "p.nl.digid", "p.fr.kiesrecht", "p.nl.kiesrecht"],
  "Ondernemen": ["p.fr.acre", "p.fr.cfe", "p.fr.cvae", "p.fr.tva", "p.fr.urssaf", "p.fr.sociaal", "p.fr.efact", "p.fr.handel", "p.fr.annonce", "p.fr.greffe", "p.fr.is", "p.fr.kalender", "p.fr.ags", "p.fr.cac", "p.fr.financiering", "p.fr.fonds", "p.fr.formaliteiten", "p.fr.jaarrekening", "p.fr.vennootschap", "p.fr.ontbinding", "p.fr.sancties", "p.fr.insolventie", "p.fr.ei", "p.fr.rbe", "p.fr.artisanaat", "p.fr.enreg", "p.fr.handelshuur", "p.nl.btw", "p.fr.arbeid"],
  "Energie en verbouwen": ["p.fr.elec", "p.fr.energie", "p.fr.dpe", "p.fr.renov", "p.fr.telecom", "p.xb.telecom", "p.fr.markt", "p.fr.conso"],
};
const onderwerpVan = (id) => String(id).split(".").slice(0, 3).join(".");
function zoekCategorie(id) {
  const onderwerp = onderwerpVan(id);
  for (const [naam, lijst] of Object.entries(CATEGORIEEN)) if (lijst.includes(onderwerp)) return naam;
  return null;
}
// Vooraf: alle onbekende prefixen in één melding, niet alleen het eerste (alleen statussen die naar buiten gaan).
{
  const ontbrekend = new Map();
  for (const p of register.parameters) {
    if ((p.status !== "vastgesteld" && p.status !== "raming") || TIJDELIJK_UIT.has(p.id) || zoekCategorie(p.id)) continue;
    const o = onderwerpVan(p.id);
    if (!ontbrekend.has(o)) ontbrekend.set(o, p.id);
  }
  if (ontbrekend.size) {
    console.error(`FOUT: ${ontbrekend.size} prefix(en) vallen in geen categorie. Voeg ze toe aan CATEGORIEEN in scripts/peil-export.mjs:`);
    for (const [o, id] of ontbrekend) console.error(`  ${o}  (bijvoorbeeld ${id})`);
    process.exit(1);
  }
}
function categorieVoor(id) {
  const naam = zoekCategorie(id);
  if (naam) return naam;
  console.error(`FOUT: id "${id}" valt in geen categorie. Voeg "${onderwerpVan(id)}" toe aan CATEGORIEEN in scripts/peil-export.mjs.`);
  process.exit(1);
}

// ---- Status en volgende controle per waarde (voor de lampjes: groen, geel, oranje) ----
// gecontroleerd: vastgesteld bij de officiële bron en geen rekenstap die deze waarde gebruikt is nog in controle.
// rekenwijze nog in controle: de waarde zelf is vastgesteld, maar een rekenstap die haar gebruikt nog niet.
// raming: een schatting (status raming in Peil), alleen met een openbare toelichting en nooit tussen de vastgestelde waarden.
// Waarden met status te_verifieren of vervallen gaan nooit mee naar buiten.
const alleRekenregels = (() => {
  try { return JSON.parse(readFileSync(join(dirname(bron), "rekenregels.json"), "utf8")).rekenregels ?? []; } catch { return []; }
})();
for (const x of [...register.parameters, ...alleRekenregels]) interneNamen.set(x.id, x.naam_nl);
// Een waarde van het ene land in een berekening van het andere stopt de export (scripts/peil-landgrens.mjs).
const landgrens = alleRekenregels.length ? controleerLandgrens(register.parameters.filter((p) => p.status !== "vervallen"), alleRekenregels.filter((r) => r.status !== "vervallen")) : null;
if (landgrens?.fouten.length) {
  console.error(`FOUT: landgrens, ${landgrens.fouten.length} keer een waarde van het verkeerde land:`);
  for (const x of landgrens.fouten) console.error(`  ${x}`);
  process.exit(1);
}
function rekenwijzeOpen(id, regels) {
  return regels.some((r) => (r.gebruikt_parameters ?? []).includes(id) && r.status !== "vastgesteld");
}
function statusVan(p, regels = alleRekenregels) {
  if (p.status === "raming") return "raming";
  return rekenwijzeOpen(p.id, regels) ? "rekenwijze nog in controle" : "gecontroleerd";
}
function controleDatum(p) {
  const v = p.volgende_controle;
  if (!v || !("datum" in v)) {
    console.error(`FOUT: ${p.id} heeft geen volgende_controle. Draai in peil-nl-fr "npm run bouw" en wijs dist-intern/data/register.json aan.`);
    process.exit(1);
  }
  return v.datum ?? null;
}

const parameters = register.parameters
  .filter((p) => p.status === "vastgesteld" && !TIJDELIJK_UIT.has(p.id))
  .map((p) => {
    const u = {
      id: p.id,
      naam: publiekeTekst(p.naam_nl),
      ...(p.naam_fr ? { naam_fr: p.naam_fr } : {}),
      waarde_weergave: publiekeTekst(zonderWerknotitie(p.waarde_weergave)),
      eenheid: p.eenheid ?? null,
      geldig_jaar: p.geldig_jaar ?? null,
      geldig_van: p.geldig_van ?? null,
      geldig_tot: p.geldig_tot ?? null,
      land: p.land,
      bron_url: p.bron_url ?? null,
      bron_kenmerk: p.bron_kenmerk ? kenm(p.bron_kenmerk) : null,
      bron_naam: bronNaamZoek(p.bron_kenmerk),
      verificatiedatum: p.verificatiedatum ?? null,
      // Twee datums per resultaat: de waarde is vastgesteld op verificatiedatum; de bronpagina is voor het laatst nagelopen op bron_nagelopen
      // (de bronwacht; alleen als bekend). Las de bronwacht de pagina nooit, dan staat er een korte reden in bron_niet_gelezen.
      ...(() => { const i = bronwachtInfo(bronwachtVroeg?.bronnen, p.bron_url, p.id); return { bron_nagelopen: i.nagelopen, ...(i.nagelopen ? {} : { bron_niet_gelezen: i.reden }) }; })(),
      ...(volgendePeriode(p) ? { volgende_periode: volgendePeriode(p) } : {}),
      // Aangekondigde wijziging (verhoogde aandacht, bijvoorbeeld een wetsvoorstel in debat).
      // Geen nieuwe waarde: wie de parameter raadpleegt, hoort dat er iets speelt en wat het is.
      ...(aangekondigd(p) ? { aangekondigd: aangekondigd(p) } : {}),
      status: statusVan(p),
      volgende_controle: controleDatum(p),
      trefwoorden: trefwoordenVoor(p.id),
      categorie: categorieVoor(p.id),
      tools: toolsVoor(p),
    };
    return u;
  });

const metTools = parameters.filter((p) => p.tools.length);
const perTool = {};
for (const p of metTools) for (const t of p.tools) perTool[t.naam] = (perTool[t.naam] ?? 0) + 1;
console.log(`${metTools.length} van ${parameters.length} parameters hebben minstens één tool`, perTool);
// Ramingen staan los van de vastgestelde waarden (eigen lijst), zodat een schatting nooit als vastgesteld bedrag wordt getoond.
const ramingen = register.parameters
  .filter((p) => p.status === "raming" && typeof p.toelichting_openbaar === "string" && p.toelichting_openbaar && !TIJDELIJK_UIT.has(p.id))
  .map((p) => ({
    id: p.id,
    naam: publiekeTekst(p.naam_nl),
    ...(p.naam_fr ? { naam_fr: p.naam_fr } : {}),
    waarde_weergave: publiekeTekst(zonderWerknotitie(p.waarde_weergave)),
    toelichting: p.toelichting_openbaar,
    land: p.land,
    categorie: categorieVoor(p.id),
    status: "raming",
    volgende_controle: controleDatum(p),
  }));
const uit = { stand, versiedatum, versie: register.meta?.versie ?? null, aantal: parameters.length, parameters, ramingen };
const doel = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "manifest", "peil-zoek.json");
writeFileSync(doel, json(uit) + "\n");
console.log(`${parameters.length} parameters, stand ${stand}, geschreven naar ${doel}`);

// ---- Tellerblok: public/manifest/peil-stand.json ----
// Alleen tellingen, nooit parameters, gebruikt_in of andere interne gegevens. Voedt
// public/manifest/peil-tellers.html (het tellerblok op de manifestpagina van Infofrankrijk).
const STATUSSEN = ["vastgesteld", "te_verifieren", "raming", "vervallen"];
const tellingen = Object.fromEntries(STATUSSEN.map((s) => [s, 0]));
for (const p of register.parameters) if (p.status in tellingen) tellingen[p.status]++;
const standUit = {
  versie: register.meta?.versie ?? null,
  versiedatum: register.meta?.versiedatum ?? null,
  peildatum: register.meta?.peildatum ?? null,
  totaal: register.parameters.length,
  ...tellingen,
  rekenregels_totaal: alleRekenregels.length,
  rekenregels_vastgesteld: alleRekenregels.filter((r) => r.status === "vastgesteld").length,
};
const standDoel = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "manifest", "peil-stand.json");
writeFileSync(standDoel, json(standUit) + "\n");
console.log(`peil-stand.json: ${standUit.totaal} parameters (${standUit.vastgesteld} vastgesteld, ${standUit.te_verifieren} te verifiëren, ${standUit.raming} raming, ${standUit.vervallen} vervallen), geschreven naar ${standDoel}`);

// ---- Toolkaarten: public/manifest/tools/<peil_slug>.json en index.json ----
const dataMap = dirname(bron);
const leesOptioneel = (naam, fallback) => {
  try { return JSON.parse(readFileSync(join(dataMap, naam), "utf8")); } catch { return fallback; }
};
const rekenregels = leesOptioneel("rekenregels.json", { rekenregels: [] }).rekenregels ?? [];
const ijkmomenten = leesOptioneel("ijkkalender.json", { ijkmomenten: [] }).ijkmomenten ?? [];
// Changelog van Peil: { changelog: [...] } of een kale array; nieuwste eerst. De eerste drie gaan in index.json.
const changelogBron = leesOptioneel("changelog.json", []);
const changelog = Array.isArray(changelogBron) ? changelogBron : Array.isArray(changelogBron?.changelog) ? changelogBron.changelog : [];
const wijzigingen = changelog
  .filter((c) => c && c.datum && c.versie && c.samenvatting)
  .slice(0, 3)
  .map((c) => ({ datum: String(c.datum).slice(0, 10), versie: String(c.versie), samenvatting: String(c.samenvatting) }));
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const vastgesteldePerId = new Map(register.parameters.filter((p) => p.status === "vastgesteld" && !TIJDELIJK_UIT.has(p.id)).map((p) => [p.id, p]));

// Volgende controle komt kant-en-klaar uit Peil (afgeleid in de bouw, vanaf Peil 1.9.1). Alleen datum, soort en reden gaan mee.
// Geen volgende_controle in de invoer betekent dat het verkeerde bestand is aangewezen: gebruik dist-intern/data/register.json van Peil.
function controleVan(x) {
  const v = x.volgende_controle;
  if (!v || typeof v.soort !== "string" || typeof v.reden !== "string" || !("datum" in v)) {
    console.error(`FOUT: ${x.id} heeft geen volgende_controle. Draai in peil-nl-fr "npm run bouw" en wijs dist-intern/data/register.json aan.`);
    process.exit(1);
  }
  return { datum: v.datum ?? null, soort: v.soort, reden: v.reden };
}
// Hoe vaak een bedrag verandert, in gewone taal (een zin die met een hoofdletter begint).
const BIJ_WET = /bij wet\b|wetswijziging/i;
function aangekondigd(p) {
  const a = p.aangekondigde_wijziging;
  if (!a || typeof a.omschrijving !== "string" || !a.omschrijving.trim()) return null;
  // Een aankondiging die zelf zegt dat er niets verandert, is geen aankondiging.
  if (zegtOnveranderd(a.omschrijving)) return null;
  // Een aankondiging met een ingangsdatum die al voorbij is (zonder vastgestelde waarde) is geen toekomstige wijziging.
  if (a.datum && String(a.datum).slice(0, 10) < exportDag) return null;
  return { datum: a.datum ?? null, omschrijving: eindpunt(ramingOpruimen(publiekeTekst(a.omschrijving.trim()))), bron: typeof a.bron === "string" && a.bron.startsWith("https://") ? a.bron : null };
}

function veranderingTekst(p) {
  const f = p.levensduur_a?.aanpassingsfrequentie ?? "onbekend";
  const wet = BIJ_WET.test(p.publicatiemoment ?? "");
  if (f === "zelden" || f === "onregelmatig") return wet ? "Verandert alleen bij een wetswijziging" : f === "zelden" ? "Verandert zelden" : "Verandert onregelmatig";
  return { jaarlijks: "Verandert jaarlijks", halfjaarlijks: "Verandert twee keer per jaar", doorlopend: "Wordt doorlopend bijgewerkt", meerjaarlijks: "Verandert om de paar jaar" }[f] ?? "Nog niet bekend hoe vaak het verandert";
}

// Eerstvolgend controlemoment: Frankrijk half april, Nederland (en CAK) half december, gezien vanaf de dag van de export (nooit een dag die al voorbij is).
function volgendeControle(landen) {
  // Grensoverschrijdende bedragen (XB) bepalen het moment niet zelf; alleen XB: beide momenten gelden.
  const sleutels = new Set([...landen].filter((l) => l === "FR" || l === "NL").map((l) => (l === "FR" ? "fr_april" : "nl_december")));
  if (!sleutels.size) ijkmomenten.forEach((m) => sleutels.add(m.sleutel));
  const ref = new Date(`${exportDag > stand ? exportDag : stand}T00:00:00Z`);
  let beste = null;
  for (const m of ijkmomenten.filter((x) => sleutels.has(x.sleutel))) {
    let jaar = ref.getUTCFullYear();
    let d = new Date(Date.UTC(jaar, m.maand - 1, m.dag));
    if (d <= ref) d = new Date(Date.UTC(jaar + 1, m.maand - 1, m.dag));
    if (!beste || d < beste.d) beste = { d, m };
  }
  if (!beste) return null;
  const j = beste.d.getUTCFullYear();
  const naam = MAANDEN[beste.m.maand - 1];
  return { datum: beste.d.toISOString().slice(0, 10), label: beste.m.dag === 15 ? `half ${naam} ${j}` : `${beste.m.dag} ${naam} ${j}` };
}

function bouwKaart(slug, repos, openbaar) {
  const bedragenRuw = [...vastgesteldePerId.values()].filter((p) => repos.some((r) => hoortBij(p, r)));
  const ids = new Set(bedragenRuw.map((p) => p.id));
  const regels = rekenregels.filter((r) => (r.gebruikt_in ?? []).some((g) => repos.includes(String(g.repo ?? "").toLowerCase())));
  // Rekenstappen in volgorde van afhankelijkheid (eerst de stappen waar andere op bouwen), verder bestandsvolgorde.
  const ordenen = [];
  const gezet = new Set();
  const ids_regels = new Set(regels.map((r) => r.id));
  const zet = (r) => {
    if (gezet.has(r.id)) return;
    gezet.add(r.id);
    for (const dep of r.gebruikt_rekenregels ?? []) {
      const d = regels.find((x) => x.id === dep);
      if (d && ids_regels.has(dep)) zet(d);
    }
    ordenen.push(r);
  };
  regels.forEach(zet);
  const rekenstappen = ordenen.map((r) => {
    // Alleen "gecontroleerd" als de regel vastgesteld is én geen enkele gebruikt_in-regel van deze tool afwijkt; de reden komt nooit in de uitvoer.
    const status = r.status === "vastgesteld" && !(r.gebruikt_in ?? []).some((g) => repos.includes(String(g.repo ?? "").toLowerCase()) && g.afwijkend === true) ? "gecontroleerd" : "nog in controle";
    return {
      id: r.id,
      naam_nl: r.naam_nl,
      omschrijving: r.omschrijving ?? "",
      volgorde: r.volgorde ?? "",
      bron_kenmerk: r.bron_kenmerk ? kenm(r.bron_kenmerk) : null,
      status,
      laatste_controle: r.verificatiedatum ?? null,
      volgende_controle: controleVan(r),
      gebruikte_bedragen: (r.gebruikt_parameters ?? []).filter((id) => ids.has(id)),
      // Toelichting en officiële bron alleen bij een stap die nog in controle is.
      ...(status !== "gecontroleerd" && r.toelichting_openbaar ? { toelichting: r.toelichting_openbaar, bron_url: r.bron_url ?? null } : {}),
    };
  });
  // Waarden die deze tool gebruikt in een rekenstap die nog in controle is.
  const openIds = new Set(rekenstappen.filter((s) => s.status !== "gecontroleerd").flatMap((s) => s.gebruikte_bedragen));
  // Bedragen: eerst die in de eerste rekenstap gebruikt worden, enzovoort; de rest daarna.
  const eersteGebruik = (id) => {
    const i = rekenstappen.findIndex((s) => s.gebruikte_bedragen.includes(id));
    return i === -1 ? 1e6 : i;
  };
  const bedragen = bedragenRuw
    .map((p, i) => ({ p, i }))
    .sort((a, b) => eersteGebruik(a.p.id) - eersteGebruik(b.p.id) || a.i - b.i)
    .map(({ p }) => ({
      id: p.id,
      naam: publiekeTekst(p.naam_nl),
      ...(p.naam_fr ? { naam_fr: p.naam_fr } : {}),
      waarde_weergave: publiekeTekst(zonderWerknotitie(p.waarde_weergave)),
      eenheid: p.eenheid ?? null,
      land: p.land,
      bron_url: p.bron_url ?? null,
      bron_kenmerk: p.bron_kenmerk ? kenm(p.bron_kenmerk) : null,
      // Documentnaam voor de linktekst, de overige vindplaatsen en de datum waarop de bronpagina zelf is bijgewerkt.
      bron_naam: bronNaamZoek(p.bron_kenmerk),
      bron_rest: publiekeTekst(datumsNaarTekst(bronVelden(p.bron_kenmerk).rest), false),
      bron_bijgewerkt: bronVelden(p.bron_kenmerk).bijgewerkt,
      instantie: p.instantie ?? null,
      verificatiedatum: p.verificatiedatum ?? null,
      verandert: veranderingTekst(p),
      ...(aangekondigd(p) ? { aangekondigd: aangekondigd(p) } : {}),
      status: openIds.has(p.id) ? "rekenwijze nog in controle" : "gecontroleerd",
      volgende_controle: controleVan(p),
      ...(volgendePeriode(p) ? { volgende_periode: volgendePeriode(p) } : {}),
    }));
  // Schattingen (status raming) van deze tool: nooit onder de gecontroleerde bedragen, altijd met het label schatting.
  // Alleen de bandbreedte, de toelichting en de herzieningsdatum gaan mee; geen bron, geen klasse, geen interne tekst.
  const schattingen = register.parameters
    // Alleen ramingen met een openbare toelichting (opt-in in Peil); zonder toelichting blijft een raming buiten de kaart.
    .filter((p) => p.status === "raming" && typeof p.toelichting_openbaar === "string" && p.toelichting_openbaar && repos.some((r) => hoortBij(p, r)))
    .map((p) => {
      const w = p.waarde;
      const eur = (n) => Number(n).toLocaleString("nl-NL");
      const bandbreedte = w && typeof w === "object" && "gangbaar_van" in w && "gangbaar_tot" in w
        ? `${eur(w.gangbaar_van)} tot ${eur(w.gangbaar_tot)} euro`
        : p.waarde_weergave;
      return {
        id: p.id,
        naam: publiekeTekst(p.naam_nl),
        ...(p.naam_fr ? { naam_fr: p.naam_fr } : {}),
        bandbreedte,
        toelichting: p.toelichting_openbaar,
        herziening: controleVan(p).datum,
        status: "raming",
        volgende_controle: controleVan(p),
      };
    });
  const datums = bedragen.map((b) => b.verificatiedatum).filter(Boolean).sort();
  const landen = new Set(bedragen.map((b) => b.land));
  return {
    slug,
    naam: openbaar.naam,
    url: openbaar.url,
    omschrijving: openbaar.omschrijving ?? "",
    stand,
    versiedatum,
    aantal_bedragen: bedragen.length,
    laatste_controle: datums.length ? datums[datums.length - 1] : null,
    volgende_controle: volgendeControle(landen),
    bedragen,
    schattingen,
    rekenstappen,
  };
}

// Groeperen per slug (twee repos met dezelfde openbare naam delen één slug).
const perSlug = new Map();
for (const [repo, openbaar] of openbaarPerRepo) {
  if (!openbaar.slug) continue;
  const e = perSlug.get(openbaar.slug) ?? { repos: [], openbaar };
  e.repos.push(repo);
  perSlug.set(openbaar.slug, e);
}
const toolsMap = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "manifest", "tools");
rmSync(toolsMap, { recursive: true, force: true });
mkdirSync(toolsMap, { recursive: true });
const kaarten = [...perSlug].map(([slug, e]) => bouwKaart(slug, e.repos, e.openbaar)).sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
for (const k of kaarten) writeFileSync(join(toolsMap, `${k.slug}.json`), json(k) + "\n");
const index = {
  stand,
  versiedatum,
  versie: register.meta?.versie ?? null,
  aantal: kaarten.length,
  wijzigingen,
  tools: kaarten.map((k) => ({
    slug: k.slug,
    naam: k.naam,
    url: k.url,
    omschrijving: k.omschrijving,
    stand: k.stand,
    aantal_bedragen: k.aantal_bedragen,
    aantal_rekenstappen: k.rekenstappen.length,
    aantal_gecontroleerde_stappen: k.rekenstappen.filter((s) => s.status === "gecontroleerd").length,
    rekenwijze: k.rekenstappen.length === 0 ? "niet in register" : k.rekenstappen.every((s) => s.status === "gecontroleerd") ? "gecontroleerd" : "nog in controle",
    laatste_controle: k.laatste_controle,
    volgende_controle: k.volgende_controle,
    // Per waarde: status en datum van de volgende controle (voor de lampjes).
    waarden: [
      ...k.bedragen.map((b) => ({ id: b.id, naam: b.naam, status: b.status, volgende_controle: b.volgende_controle.datum })),
      ...k.schattingen.map((r) => ({ id: r.id, naam: r.naam, status: "raming", volgende_controle: r.volgende_controle.datum })),
    ],
  })),
};
writeFileSync(join(toolsMap, "index.json"), json(index) + "\n");
for (const k of kaarten) console.log(`${k.slug}: ${k.aantal_bedragen} bedragen, ${k.rekenstappen.length} rekenstappen`);

// ---- Open keuken: mutatierapport, waarschuwer en tellers voor /peil ----
// Alleen openbare velden. Ontbreekt een invoerbestand, dan geen fout maar een bestand met een duidelijke stand
// ("geen_invoer"), zodat de pagina "nog geen gegevens" toont en niet breekt.
// Peil-wortel: bij aanroep met ../dist-intern/data/register.json is dat de map ernaast (../), met data/, peil/ en dist-intern/.
const peilWortel = join(dataMap, "..", "..");
const leesJson = (kandidaten) => {
  for (const pad of kandidaten) {
    try { return JSON.parse(readFileSync(pad, "utf8")); } catch { /* volgende kandidaat */ }
  }
  return null;
};
const manifestMap = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "manifest");
const schrijfManifest = (naam, inhoud) => {
  writeFileSync(join(manifestMap, naam), json(inhoud) + "\n");
  console.log(`${naam} geschreven (stand ${inhoud.stand ?? "onbekend"})`);
};
const MAX_DAGEN_METING = 8;
const isoDatum = (s) => (typeof s === "string" && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null);
const isoTijd = (s) => (typeof s === "string" && !Number.isNaN(Date.parse(s)) ? new Date(s).toISOString() : null);
const MAAND_LANG = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const datumTekst = (iso) => { const [j, m, d] = String(iso).split("-").map(Number); return `${d} ${MAAND_LANG[m - 1]} ${j}`; };
const httpsOfNull = (u) => (typeof u === "string" && u.startsWith("https://") ? u : null);


const ONGEWIJZIGD_SOORTEN = new Set(["bevestigd_ongewijzigd", "ongewijzigd_volgens_registertekst", "verwacht_ongewijzigd"]);
// Een regel met een secundaire bron of raming is een verwachting: de tekst zegt dat altijd, ook als de regel zelf het woord mist.
const kleinBegin = (t) => (/^[A-ZÉ][a-zà-ÿ-]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
const verwachtTekst = (t, bronsoort) => ((bronsoort === "secundair" || bronsoort === "raming") && t && !/verwacht/i.test(t) ? `Verwacht: ${kleinBegin(t)}` : t);
let mutatieWijzigingen = [];
let mutatieOnveranderd = [];
// Mutatierapport (data/mutaties.json). Een correctie vervangt de regel waar zij naar verwijst; bij dezelfde parameter
// en ingangsdatum telt alleen de verste fase (c boven b boven a), want fase a en b beschrijven dan dezelfde wijziging.
{
  const bronMut = leesJson([join(dataMap, "mutaties.json"), join(peilWortel, "data", "mutaties.json")]);
  // Een ramingregel (parameter "<id>_raming") vervalt zodra de parameter zelf een vastgestelde volgende periode heeft:
  // de pagina toont dan de vastgestelde waarde, uit dezelfde bron als de zoekfunctie.
  const metVastePeriode = new Set(register.parameters.filter((p) => volgendePeriode(p)).map((p) => p.id));
  const regels = Array.isArray(bronMut?.mutaties) ? bronMut.mutaties.filter((m) => !(String(m.parameter).endsWith("_raming") && metVastePeriode.has(String(m.parameter).replace(/_raming$/, "")))) : null;
  if (!regels) {
    schrijfManifest("peil-mutaties.json", { stand: "geen_invoer", bijgewerkt: null, aantal: 0, per_fase: { a: 0, b: 0, c: 0 }, wijzigingen: [] });
  } else {
    const namen = new Map(register.parameters.map((p) => [p.id, p.naam_nl]));
    const huidig = new Map(register.parameters.map((p) => [p.id, zonderWerknotitie(p.waarde_weergave)]));
    const vervangen = new Set(regels.map((m) => m.corrigeert).filter(Boolean));
    const FASE = { a: 1, b: 2, c: 3 };
    const verste = new Map();
    for (const m of regels) {
      if (vervangen.has(m.id) || !FASE[m.fase] || m.soort === "ingetrokken") continue;
      const sleutel = `${m.parameter}|${m.ingangsdatum ?? ""}`;
      const huidig = verste.get(sleutel);
      if (!huidig || FASE[m.fase] > FASE[huidig.fase] || (FASE[m.fase] === FASE[huidig.fase] && m.id > huidig.id)) verste.set(sleutel, m);
    }
    const publiek = (v) => (v == null ? null : publiekeTekst(v));
    const alle = [...verste.values()].map((m) => {
      const tekst = verwachtTekst(schoonOmschrijving(m.omschrijving), m.bronsoort).replace(/^(Verwacht(?:, afgeleid)?: )([A-ZÉ][a-zà-ÿ-])/, (x, a, b) => a + b.toLowerCase());
      const nu = publiek(huidig.get(m.parameter) ?? m.vorige_waarde_weergave ?? null);
      const nieuwe = zonderIngangsdatum(publiek(m.nieuwe_waarde_weergave ?? null), isoDatum(m.ingangsdatum));
      const par = register.parameters.find((x) => x.id === m.parameter);
      // Zonder bronadres in de regel: het adres van de parameter zelf, met een naam die bij dat adres past.
      const zonderAdres = !httpsOfNull(m.bron_url) && httpsOfNull(par?.bron_url);
      const bronUrl = zonderAdres ? par.bron_url : httpsOfNull(m.bron_url);
      const bronNaam = zonderAdres
        ? (bronNaamUitAdres(par.bron_url) ?? bronNaamZoek(par.bron_kenmerk))
        : bronNaamVolgtAdres(m.bron_naam ? schoneBronNaam(m.bron_naam) : null, bronUrl);
      const datumVast = isDatumParameter(m.parameter) && !nieuwe && m.ingangsdatum && typeof nu === "string" && nu.includes(datumTekst(m.ingangsdatum));
      return {
        id: m.id,
        parameter: m.parameter,
        naam: publiekeTekst(namen.get(m.parameter) ?? m.parameter),
        fase: m.fase,
        ingangsdatum: isoDatum(m.ingangsdatum),
        // Alleen tekst voor een bezoeker: procesnotities, technische termen en Franse koppen zijn eruit gehaald.
        tekst,
        // Toelichting zoals de bezoeker haar ziet: zonder herhaling van "Nu" en "Wordt", zonder "Verwacht:" naast "(verwacht)", altijd met een punt.
        toelichting: zonderHerhaling(toelichtingVoor({ tekst, nieuwe_waarde: nieuwe, nu, bronsoort: m.bronsoort }), namen.get(m.parameter) ?? "", nieuwe ?? "", nu ?? ""),
        // Huidige waarde in Peil (voor "Nu:"); de vorige waarde uit de mutatieregel blijft de terugval.
        nu,
        vorige_waarde: publiek(m.vorige_waarde_weergave ?? null),
        nieuwe_waarde: nieuwe,
        bron_naam: bronNaam,
        bron_url: bronUrl,
        bronsoort: m.bronsoort ?? null,
        bron_label: bronLabelVoor(bronUrl, bronNaam, m.bronsoort, tekst),
        ...(datumVast ? { datum_staat_vast: true } : {}),
        vastgelegd_op: isoDatum(m.vastgelegd_op),
        // Controles: alleen datum en uitkomst, geen citaten of namen van controleurs.
        controles: (m.verificaties ?? []).map((v) => ({ datum: isoDatum(v.datum), uitkomst: String(v.uitkomst ?? "") })),
        // Aantal verschillende model-id's dat de wijziging bevestigde (geen namen); een akkoord van de opdrachtgever telt niet.
        controleurs: aantalControleurs(m.verificaties),
        akkoord: Boolean(m.akkoord_opdrachtgever),
        ...(m.corrigeert ? { corrigeert: m.corrigeert } : {}),
        // De soort uit Peil (bevestigd_ongewijzigd) gaat voor; de tekstherkenning is alleen de terugval voor regels zonder soort en zonder correctie.
        // Een fase c (door Peil ingevoerd) is nooit "ongewijzigd": de huidige waarde is dan juist gelijk aan de nieuwe.
        // Ook "ongewijzigd volgens de registertekst" en "verwacht ongewijzigd" horen bij Ongewijzigd (zonder dat de bron is gelezen of als verwachting).
        ...(m.soort === "ongewijzigd_volgens_registertekst" ? { volgens_register: true, bron_niet_gelezen: bronwachtInfo(bronwachtVroeg?.bronnen, bronUrl, m.parameter).reden } : {}),
        verwacht: m.bronsoort === "secundair" || m.bronsoort === "raming",
        _onveranderd: ONGEWIJZIGD_SOORTEN.has(m.soort) || (!m.soort && !m.corrigeert && m.fase !== "c" && zegtOnveranderd(m.omschrijving, m.nieuwe_waarde_weergave, huidig.get(m.parameter))),
      };
    });
    // Eén bron voor "wat komt eraan": een vastgestelde volgende periode in het register (bijvoorbeeld uit de Staatscourant) die geen
    // mutatieregel heeft, krijgt hier een regel. Zo tonen de zoekfunctie en /peil/wijzigingen dezelfde status, waarde en datum.
    for (const p of register.parameters) {
      const vp = volgendePeriode(p);
      if (!vp || alle.some((w) => w.parameter === p.id && w.ingangsdatum === isoDatum(vp.geldig_van))) continue;
      const bn = bronNaamVolgtAdres(bronNaamZoek(vp.bron_kenmerk), httpsOfNull(vp.bron_url));
      const korteBron = /^Staatscourant \d{4}, \d+/.exec(vp.bron_kenmerk ?? "")?.[0] ?? bn;
      const nieuweWaarde = publiek(vp.waarde_weergave);
      const nuWaarde = publiek(zonderWerknotitie(p.waarde_weergave));
      alle.push({
        id: `reg.${p.id}.${vp.geldig_van}`, parameter: p.id, naam: publiekeTekst(p.naam_nl), fase: "a", ingangsdatum: isoDatum(vp.geldig_van),
        tekst: `Vastgesteld volgens ${korteBron}.`, toelichting: "", nu: nuWaarde, vorige_waarde: nuWaarde, nieuwe_waarde: nieuweWaarde,
        bron_naam: korteBron, bron_url: httpsOfNull(vp.bron_url), bronsoort: "primair", bron_label: null,
        vastgelegd_op: isoDatum(vp.verificatiedatum), controles: [], akkoord: false, verwacht: false, _onveranderd: false,
      });
    }
    // Per parameter ontdubbelen (een regel zonder datum valt weg naast een regel met datum), daarna de regels die zelf
    // zeggen dat er niets verandert apart zetten als "bevestigd ongewijzigd".
    const gesorteerd = ontdubbelPerParameter(alle)
      .sort((a, b) => (a.ingangsdatum ?? "9999").localeCompare(b.ingangsdatum ?? "9999") || a.id.localeCompare(b.id));
    const zonderIntern = (w) => { const c = { ...w }; delete c._onveranderd; c.status = regelStatus(c, w._onveranderd); return c; };
    const wijzigingen = gesorteerd.filter((w) => !w._onveranderd).map(zonderIntern);
    const bevestigd_ongewijzigd = gesorteerd.filter((w) => w._onveranderd).map(zonderIntern);
    const per_fase = { a: 0, b: 0, c: 0 };
    for (const w of wijzigingen) per_fase[w.fase]++;
    // De kop telt per getoonde badge, niet per interne fase.
    const per_status = {};
    for (const w of wijzigingen) per_status[w.status] = (per_status[w.status] ?? 0) + 1;
    mutatieWijzigingen = wijzigingen;
    mutatieOnveranderd = bevestigd_ongewijzigd;
    schrijfManifest("peil-mutaties.json", { stand: "ok", bijgewerkt: isoDatum(bronMut.meta?.bijgewerkt), aantal: wijzigingen.length, per_fase, per_status, aantal_bevestigd_ongewijzigd: bevestigd_ongewijzigd.length, wijzigingen, bevestigd_ongewijzigd });
  }
}

// Aangekondigde wijziging op de zoekkaart: de waarde komt uit de mutatielijst (fase b of c, "vastgesteld") en de datum uit
// de ingangsdatum. Zonder vastgestelde waarde blijft het bij "verandert per <datum>, bedrag volgt". Alleen parameters die al
// in peil-zoek.json staan; een regel die zegt dat er niets verandert telt niet mee.
{
  const perParameter = new Map();
  for (const w of mutatieWijzigingen) {
    if (!w.ingangsdatum || w.ingangsdatum <= stand) continue;
    const huidig = perParameter.get(w.parameter);
    const rang = (x) => (x.fase === "c" ? 3 : x.fase === "b" ? 2 : 1);
    if (!huidig || rang(w) > rang(huidig) || (rang(w) === rang(huidig) && w.ingangsdatum < huidig.ingangsdatum)) perParameter.set(w.parameter, w);
  }
  let aangevuld = 0;
  // Ongewijzigd: dezelfde status als op /peil/wijzigingen ("Ongewijzigd", "Blijft: <huidige waarde>").
  for (const w of mutatieOnveranderd) {
    const p = uit.parameters.find((x) => x.id === w.parameter);
    if (p && !perParameter.has(p.id)) { p.aangekondigd = { datum: w.ingangsdatum, omschrijving: w.tekst || "Blijft ongewijzigd.", bron: w.bron_url, waarde: null, ongewijzigd: true, status: w.status }; aangevuld++; }
  }
  for (const p of uit.parameters) {
    const w = perParameter.get(p.id);
    if (!w) continue;
    const waarde = zoekWaarde(w.nieuwe_waarde ?? null, w.ingangsdatum);
    const extra = { definitief: w.fase === "b" || w.fase === "c", verwacht: w.bronsoort === "secundair" || w.bronsoort === "raming" };
    const bestaand = p.aangekondigd ?? null;
    if (bestaand) {
      bestaand.status = w.status;
      if (waarde && !bestaand.waarde) {
        bestaand.waarde = waarde; Object.assign(bestaand, extra); if (!bestaand.datum) bestaand.datum = w.ingangsdatum; aangevuld++;
        // Geen oude omschrijving (met "(raming)") naast de nieuwe waarde: de omschrijving van de regel zelf gaat voor.
        if (w.tekst && /\(raming\)/i.test(bestaand.omschrijving ?? "")) bestaand.omschrijving = w.tekst;
      }
      else if (!("waarde" in bestaand)) bestaand.waarde = null;
      if (!bestaand.bron && w.bron_url) bestaand.bron = w.bron_url;
      if (w.datum_staat_vast) bestaand.datum_staat_vast = true;
    } else {
      p.aangekondigd = { datum: w.ingangsdatum, omschrijving: w.tekst, bron: w.bron_url, waarde, ongewijzigd: false, status: w.status, ...(waarde ? extra : {}), ...(w.datum_staat_vast ? { datum_staat_vast: true } : {}) };
      aangevuld++;
    }
  }
  // Een verwachte waarde draagt het label "verwacht" al zelf: "(raming)" in de omschrijving naast die waarde vervalt.
  for (const p of uit.parameters) {
    const a = p.aangekondigd;
    if (a?.waarde && a.verwacht && /\(raming\)/i.test(a.omschrijving ?? "")) a.omschrijving = a.omschrijving.replace(/\s*\(raming\)/gi, "").trim();
  }
  for (const p of uit.parameters) if (p.aangekondigd) { if (!p.aangekondigd.status) p.aangekondigd.status = "Aangekondigd"; if (!("waarde" in p.aangekondigd)) p.aangekondigd.waarde = null; if (!("ongewijzigd" in p.aangekondigd)) p.aangekondigd.ongewijzigd = false; }
  writeFileSync(doel, json(uit) + "\n");
  console.log(`peil-zoek.json: aangekondigd aangevuld bij ${aangevuld} parameters`);
}

// De waarschuwer: aantal berichten dat een bedrag raakt in de afgelopen 7 dagen.
// Echt formaat van peil/waarschuwer.json (Peil 1.18.7): samenvatting_openbaar = { periode, tot, dagen_gelezen,
// berichten_gelezen, kandidaten, raken_een_bedrag, tekst } en meta.run. Eerste keus dat bestand; terugval op de kandidaten
// in peil/bewaking.json (zolang waarschuwer.json ontbreekt); anders "geen_invoer".
{
  const getal = (v) => (Number.isInteger(v) && v >= 0 ? v : null);
  const w = leesJson([join(peilWortel, "peil", "waarschuwer.json")]);
  const b = leesJson([join(peilWortel, "peil", "bewaking.json")]);
  let uit = { stand: "geen_invoer", bron: null, periode_dagen: 7, aantal_raakt_bedrag: null, berichten_gelezen: null, bijgewerkt: null };
  const so = w?.samenvatting_openbaar;
  if (so && getal(so.raken_een_bedrag) !== null) {
    uit = {
      stand: "ok",
      bron: "waarschuwer",
      periode_dagen: 7,
      aantal_raakt_bedrag: so.raken_een_bedrag,
      berichten_gelezen: getal(so.berichten_gelezen),
      dagen_gelezen: getal(so.dagen_gelezen),
      bronnen: (w.vandaag?.bronnen ?? []).filter((x) => x && typeof x.naam === "string").map((x) => ({ naam: x.naam.replace(/\s*\([^)]*\)/g, "").trim(), gelukt: x.gelukt === true })),
      tot: isoDatum(so.tot),
      bijgewerkt: isoTijd(w.meta?.run),
    };
  } else if (b && Array.isArray(b.kandidaten)) {
    uit = { stand: "ok", bron: "bewaking", periode_dagen: 7, aantal_raakt_bedrag: b.kandidaten.length, berichten_gelezen: null, bijgewerkt: isoTijd(b.meta?.run) };
  }
  schrijfManifest("peil-waarschuwer.json", uit);
}

// Tellers en open keuken (peil-open.json). Tijdgebonden getallen (mediaan, meer dan 90 dagen) rekent de pagina zelf uit
// de verificatiedatums, zodat ze niet verouderen tussen twee exporten.
{
  const vast = register.parameters.filter((p) => p.status === "vastgesteld" && !TIJDELIJK_UIT.has(p.id));
  const landen = { FR: 0, NL: 0, XB: 0 };
  for (const p of vast) if (p.land in landen) landen[p.land]++;
  const verificaties = {};
  for (const p of vast) { const d = isoDatum(p.verificatiedatum); if (d) verificaties[d] = (verificaties[d] ?? 0) + 1; }
  const state = leesJson([join(peilWortel, "peil", "state.json")]);
  // "Waar een tool afwijkt": alleen met een meetdatum en alleen als die meting jonger is dan 8 dagen. Peil's eigen openbare
  // uitvoer laat dit getal weg; hier telt alleen wat de wekelijkse meting (peil/afwijking.json) heeft vastgesteld. Oudere of
  // ontbrekende metingen geven null: de kaart toont dan "wordt opnieuw gemeten".
  const afw = leesJson([join(peilWortel, "peil", "afwijking.json")]);
  const meetdatum = isoDatum(afw?.meta?.gemeten_op);
  const meetLeeftijd = meetdatum ? Math.floor((Date.parse(exportDag + "T00:00:00Z") - Date.parse(meetdatum + "T00:00:00Z")) / 86400000) : null;
  const meetVers = meetLeeftijd !== null && meetLeeftijd >= 0 && meetLeeftijd < MAX_DAGEN_METING;
  const afwijkend = meetVers
    ? vast.filter((p) => (p.gebruikt_in ?? []).some((g) => g.afwijkend === true && isoDatum(g.gemeten_op) === meetdatum)).length
    : null;
  const bw = leesJson([join(peilWortel, "peil", "bronwacht.json")]);
  const bk = leesJson([join(peilWortel, "peil", "bewaking.json")]);
  const tijden = [["bronwacht", isoTijd(bw?.meta?.run)], ["bewaking", isoTijd(bk?.meta?.run)]].filter(([, t]) => t).sort((x, y) => y[1].localeCompare(x[1]));

  // Afwijkingen tussen tools, uit de wekelijkse meting: aantoonbaar afwijkend, niet te meten en opgelost staan apart.
  const naamPerRepo = new Map((toolsBestand.tools ?? []).map((t) => [String(t.repo).toLowerCase(), t.openbaar?.naam ?? t.naam]));
  const metingen = Array.isArray(afw?.metingen) ? afw.metingen : [];
  const afwijkingen = meetVers
    ? {
        gemeten_op: meetdatum,
        aantoonbaar: metingen.filter((m) => m.uitkomst === "afwijkend").length,
        niet_te_meten: metingen.filter((m) => m.uitkomst === "niet_te_bepalen").length,
        opgelost: metingen.filter((m) => m.uitkomst === "niet_afwijkend").length,
        lijst: metingen
          .filter((m) => m.uitkomst === "afwijkend")
          .map((m) => {
            const p = vast.find((x) => x.id === m.id);
            const tools = [...new Set((p?.gebruikt_in ?? []).filter((g) => g.afwijkend === true).map((g) => naamPerRepo.get(String(g.repo ?? "").toLowerCase())).filter(Boolean))].sort((a, b) => a.localeCompare(b, "nl"));
            return { naam: p?.naam_nl ?? m.id, tools };
          })
          .sort((a, b) => a.naam.localeCompare(b.naam, "nl")),
      }
    : null;

  // Signalen uit state.json (aantallen per soort, nooit de inhoud).
  const perSoort = {};
  for (const w of state?.waarschuwingen ?? []) perSoort[w.soort] = (perSoort[w.soort] ?? 0) + 1;
  const signalen = state ? { verouderd: perSoort.verouderd ?? 0, veranderd: perSoort.veranderd ?? 0, gaat_veranderen: perSoort.gaat_veranderen ?? 0, niet_bewaakt: perSoort.niet_bewaakt ?? 0 } : null;

  // Bewaking: samenvatting van de laatste run en de feiten voor de statuschip ("gelukt" of niet).
  const bs = bk?.meta?.samenvatting;
  // Wat er naar de beheerder gaat: precies de kandidaten (nieuwsberichten) en waakpunten (bewaakte wijzigingen) met voorstel "opdrachtgever" in bewaking.json,
  // zonder parameters waarvan de laatste regel inmiddels "ongewijzigd" is.
  const ongewijzigdeParams = new Set(mutatieOnveranderd.map((w) => w.parameter));
  const naamVan = (id) => publiekeTekst(register.parameters.find((p) => p.id === id)?.naam_nl ?? id);
  const naarBeheerder = [
    ...(bk?.kandidaten ?? []).filter((x) => x.voorstel === "opdrachtgever").map((x) => ({ naam: naamVan(x.parameter), parameter: x.parameter, herkomst: "nieuws" })),
    ...(bk?.waakpunten ?? []).filter((x) => x.voorstel === "opdrachtgever").map((x) => ({ naam: naamVan(x.parameter), parameter: x.parameter, herkomst: "wijziging" })),
  ].filter((x) => !ongewijzigdeParams.has(x.parameter))
    .filter((x, i, a) => a.findIndex((y) => y.parameter === x.parameter && y.herkomst === x.herkomst) === i);
  const waakNamen = naarBeheerder;
  const bewakingSamenvatting = bs
    ? {
        run: isoTijd(bk.meta.run),
        kandidaten: getalOfNull(bs.kandidaten),
        waakpunten: getalOfNull(bs.waakpunten),
        naar_opdrachtgever: getalOfNull(bs.naar_opdrachtgever),
        voorstel_a: getalOfNull(bs.voorstel_a),
        voorstel_b: getalOfNull(bs.voorstel_b),
        geen: getalOfNull(bs.geen),
        regels_toegevoegd: getalOfNull(bs.regels_toegevoegd),
        aantal_kandidaten: (bk?.kandidaten ?? []).length,
        aantal_waakpunten: (bk?.waakpunten ?? []).length,
        naar_beheerder: naarBeheerder.length,
        ter_beoordeling: waakNamen.map(({ naam, herkomst }) => ({ naam, herkomst })),
      }
    : null;
  const bwState = state?.meta?.bronwacht ?? null;
  const bewakingStatus = {
    bronwacht_run: isoTijd(bw?.meta?.run) ?? isoTijd(bwState?.laatste_run),
    bewaking_run: isoTijd(bk?.meta?.run),
    bewaking_fouten: Array.isArray(bk?.meta?.fouten) ? bk.meta.fouten.length : getalOfNull(bk?.meta?.fouten),
    niet_opgehaald: bs ? getalOfNull(bs.niet_opgehaald) : null,
    niet_beoordeeld: bs ? getalOfNull(bs.niet_beoordeeld) : null,
    legifrance: typeof bwState?.legifrance === "string" ? bwState.legifrance : null,
  };

  // Bronnen waar de waarden vandaan komen: per site, de acht grootste, de rest samen.
  const SITES = [
    [/^bofip\.impots\.gouv\.fr$/, "BOFiP"], [/^(www\.)?legifrance\.gouv\.fr$/, "Légifrance"], [/^entreprendre\.service-public\.(gouv\.)?fr$/, "Entreprendre (service-public)"],
    [/(^|\.)service-public\.(gouv\.)?fr$/, "Service-public"], [/(^|\.)impots\.gouv\.fr$/, "impots.gouv.fr"], [/^wetten\.overheid\.nl$/, "wetten.overheid.nl"],
    [/(^|\.)belastingdienst\.nl$/, "Belastingdienst"], [/(^|\.)nederlandwereldwijd\.nl$/, "NederlandWereldwijd"], [/^zoek\.officielebekendmakingen\.nl$/, "Officiële bekendmakingen"],
    [/(^|\.)svb\.nl$/, "SVB"], [/(^|\.)rijksoverheid\.nl$/, "Rijksoverheid"], [/(^|\.)hetcak\.nl$/, "CAK"], [/(^|\.)ameli\.fr$/, "ameli"], [/(^|\.)urssaf\.fr$/, "Urssaf"],
  ];
  const perBron = new Map();
  for (const p of vast) {
    let naam = "Overige bronnen";
    try {
      const h = new URL(p.bron_url).hostname;
      naam = SITES.find(([re]) => re.test(h))?.[1] ?? h.replace(/^www\./, "");
    } catch { /* geen bron_url */ }
    perBron.set(naam, (perBron.get(naam) ?? 0) + 1);
  }
  const bronnenSorted = [...perBron].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "nl"));
  const bronnen = bronnenSorted.slice(0, 8).map(([naam, aantal]) => ({ naam, aantal }));
  const bronnenOverig = bronnenSorted.slice(8).reduce((n, [, a]) => n + a, 0);

  // Tools: die met een toolkaart, plus tools die via de signaalroute automatisch worden bijgewerkt.
  const adapters = (leesJson([join(dataMap, "signaal.json"), join(peilWortel, "data", "signaal.json")]) ?? {}).adapters ?? {};
  const routeTools = state?.meta?.signaalroute?.tools ?? {};
  const toolRepoNaam = new Map((toolsBestand.tools ?? []).map((t) => [String(t.repo).toLowerCase(), t]));
  const automatisch = new Set(Object.keys(adapters).map((r) => r.toLowerCase()));
  const toolsOverzicht = kaarten.map((k) => {
    const repos = perSlug.get(k.slug)?.repos ?? [];
    return { naam: k.naam, aantal: k.aantal_bedragen, slug: k.slug, automatisch: repos.some((r) => automatisch.has(r)) };
  });
  const signaalroute = [...automatisch].map((repo) => {
    const t = toolRepoNaam.get(repo);
    const r = routeTools[repo] ?? routeTools[t?.repo] ?? null;
    return {
      naam: t?.openbaar?.naam ?? t?.naam ?? repo,
      aantal: vast.filter((p) => hoortBij(p, repo)).length,
      peil_versie: r?.peil_versie ?? null,
      gelukt: r ? r.gelukt === true : null,
      datum: isoDatum(r?.datum),
      heeft_toolkaart: toolsOverzicht.some((x) => x.naam === (t?.openbaar?.naam ?? t?.naam)),
    };
  });

  schrijfManifest("peil-open.json", {
    stand: "ok",
    versie: register.meta?.versie ?? null,
    versiedatum: register.meta?.versiedatum ?? null,
    peildatum: register.meta?.peildatum ?? null,
    tellers: {
      bedragen: vast.length,
      per_land: landen,
      gecontroleerd: vast.filter((p) => statusVan(p) === "gecontroleerd").length,
      tools: kaarten.length,
      // Alle waarden in het register (ook raming, te verifiëren en vervallen), per land en per status.
      register_totaal: register.parameters.length,
      register_per_land: Object.fromEntries(["FR", "NL", "XB"].map((l) => [l, register.parameters.filter((p) => p.land === l).length])),
      register_per_status: Object.fromEntries(STATUSSEN.map((st) => [st, register.parameters.filter((p) => p.status === st).length])),
    },
    verificaties,
    open: {
      te_verifieren: register.parameters.filter((p) => p.status === "te_verifieren").length,
      tool_wijkt_af: afwijkend,
      tool_wijkt_af_gemeten_op: meetVers ? meetdatum : null,
      bron_state: state ? "state.json" : "register",
    },
    afwijkingen,
    signalen,
    bronnen: { lijst: bronnen, overig: bronnenOverig },
    tools: { lijst: toolsOverzicht, signaalroute },
    bewaking: { laatste_run: tijden[0]?.[1] ?? null, bron: tijden[0]?.[0] ?? null, samenvatting: bewakingSamenvatting, status: bewakingStatus },
  });
}
// ---- Wervingspagina: public/manifest/peil-werving.json (alleen tellingen en vier wijzigingskaarten voor /peil) ----
// Elk getal op /peil komt hieruit; de pagina bevat zelf geen cijfers. Ontbreekt een invoerbestand, dan is het betreffende
// onderdeel null en toont de pagina dat onderdeel niet (geen verzonnen getal, geen fout).
// De vier wijzigingskaarten volgen één vaste regel (besluit opdrachtgever 1-12-2026):
//  1. Alleen regels uit de mutatielijst zonder correctie erboven (de lijst is al ontdubbeld), met een primaire bron en een
//     ingangsdatum op of na de peildatum.
//  2. Eerst de regels in fase b of c, op ingangsdatum (vroegste eerst), tot vier.
//  3. Blijven er plaatsen over, dan worden die aangevuld met de regels uit WERVING_FASE_A_TOEGESTAAN (fase a met primaire bron,
//     door de opdrachtgever aangewezen). Status per kaart volgt de echte fase.
const WERVING_FASE_A_TOEGESTAAN = new Map([
  // Redactionele titel: de parameter heet "Vergoeding kinesitherapie en medicatie", de wijziging gaat alleen over geneesmiddelen met een matig of zwak effect.
  ["m.2026.0176", { naam: "Eigen bijdrage voor geneesmiddelen met een matig of zwak effect" }],
  // Régime simplifié btw vervalt per 1-1-2027 (loi 2025-127 art. 38 VI, primair; onderzoek afgerond 1-12-2026). De tekst is te lang voor was en wordt: alleen de uitleg, en de status volgt de officiële tekst.
  ["m.2026.0178", { alleenUitleg: true, status: "vastgesteld" }],
]);
const WERVING_MAX_KAARTEN = 4;
// Geen kaart op /peil: de waarde blijft gelijk (8,5 procent), alleen het wetsartikel verandert. De plaats wordt niet aangevuld (besluit opdrachtgever 19-12-2026).
const WERVING_ZONDER_KAART = new Set(["m.2026.0186"]);
const MARKTKLASSEN = new Set(["marktindex", "indicatief", "contractueel"]);
const werving = {};
{
  const getal = (v) => (Number.isInteger(v) && v >= 0 ? v : null);
  const bw = leesJson([join(peilWortel, "peil", "bronwacht.json")]);
  const bws = bw?.samenvatting ?? null;
  const legIndex = leesJson([join(peilWortel, "docs", "bronnen", "legifrance", "index.json")]);
  const domeinenBron = leesJson([join(dataMap, "assurance", "domeinen.json"), join(peilWortel, "data", "assurance", "domeinen.json")]);
  const mutatiesRuw = leesJson([join(dataMap, "mutaties.json"), join(peilWortel, "data", "mutaties.json")]);

  const vastP = register.parameters.filter((p) => p.status === "vastgesteld");
  const vastR = alleRekenregels.filter((r) => r.status === "vastgesteld");
  const procent = (deel, geheel) => (geheel > 0 ? Math.round((deel / geheel) * 100) : null);
  const telMeter = (lijst, vastgesteld) => {
    const noemer = lijst.filter((x) => x.status !== "vervallen").length;
    return {
      totaal: lijst.length,
      noemer,
      vastgesteld,
      aangekondigd: lijst.filter((x) => x.status === "raming").length,
      in_controle: lijst.filter((x) => x.status === "te_verifieren").length,
      // In controle gesplitst: geen overheidsbedrag (marktprijs: klasse marktindex, indicatief of contractueel) tegenover bron wordt gezocht (de rest, ook overheid_vastgesteld).
      bron_gezocht: lijst.filter((x) => x.status === "te_verifieren" && !MARKTKLASSEN.has(x.variabiliteitsklasse)).length,
      marktprijs: lijst.filter((x) => x.status === "te_verifieren" && MARKTKLASSEN.has(x.variabiliteitsklasse)).length,
      percentage: procent(vastgesteld, noemer),
    };
  };
  // Officiële bron met controledatum: een https-adres (of bronkenmerk) én een verificatiedatum.
  const metBron = (x) => Boolean(isoDatum(x.verificatiedatum) && ((typeof x.bron_url === "string" && x.bron_url.startsWith("https://")) || x.bron_kenmerk));
  const vastMetBron = vastP.filter(metBron).length + vastR.filter(metBron).length;

  // Domeinen: elke regelingcode hoort bij precies één domein (data/assurance/domeinen.json); land volgt uit de waarden zelf.
  let domeinen = null;
  if (Array.isArray(domeinenBron?.domeinen)) {
    const kaart = new Map();
    for (const d of domeinenBron.domeinen) for (const c of d.regelingcodes ?? []) kaart.set(c, d.id);
    domeinen = domeinenBron.domeinen.map((d) => {
      const p = register.parameters.filter((x) => x.status !== "vervallen" && kaart.get(x.regeling?.code) === d.id);
      const r = alleRekenregels.filter((x) => x.status !== "vervallen" && kaart.get(x.regeling?.code) === d.id);
      const landen = [...new Set([...p, ...r].map((x) => x.land))].filter((l) => ["FR", "NL", "XB"].includes(l)).sort((a, b) => ["FR", "NL", "XB"].indexOf(a) - ["FR", "NL", "XB"].indexOf(b));
      return { id: d.id, naam: publiekeTekst(d.naam), landen, parameters: p.length, grondslagen: r.length };
    });
  }

  // Tools: het aantal aangesloten repo's komt uit het register zelf; de namen komen uit de toolkaarten.
  const aangesloten = Array.isArray(register.meta?.aangesloten_repos) ? register.meta.aangesloten_repos.length : null;

  // Controleurs per nieuwe waarde: de regel zelf (vast getal, niet afgeleid uit bestaande mutatieregels), zie scripts/peil-controleurs.mjs.
  const controleurs = VEREIST_AANTAL_CONTROLEURS;

  // Wijzigingskaarten.
  const FASE_RANG = { c: 0, b: 1 };
  const kandidaten = (mutatieWijzigingen ?? []).filter((w) => w.ingangsdatum && w.ingangsdatum >= stand && w.bronsoort === "primair" && !w.verwacht);
  const opDatum = (a, b) => a.ingangsdatum.localeCompare(b.ingangsdatum) || a.id.localeCompare(b.id);
  // Fase c (door Peil zelf ingevoerd) eerst, de meest recente bovenaan; daarna fase b op ingangsdatum. Blijft er plaats over, dan fase a: valt er een kaart af, dan de oudste fase a.
  const vastgelegdAflopend = (a, b) => String(b.vastgelegd_op ?? "").localeCompare(String(a.vastgelegd_op ?? "")) || b.id.localeCompare(a.id);
  const faseC = kandidaten.filter((w) => w.fase === "c").sort(vastgelegdAflopend);
  const faseB = kandidaten.filter((w) => w.fase === "b").sort(opDatum);
  const gekozen = [...faseC, ...faseB].slice(0, WERVING_MAX_KAARTEN);
  const vast = gekozen.filter((w) => !WERVING_ZONDER_KAART.has(w.id));
  const aanvulling = kandidaten.filter((w) => w.fase === "a" && WERVING_FASE_A_TOEGESTAAN.has(w.id)).sort(vastgelegdAflopend).slice(0, WERVING_MAX_KAARTEN - gekozen.length);
  // Twee controleurs bij een fase c: de bijbehorende fase b (zelfde parameter en ingangsdatum, niet vervangen) én de fase c rusten elk op twee verschillende model-id's.
  const vervangenRuw = new Set((mutatiesRuw?.mutaties ?? []).map((m) => m.corrigeert).filter(Boolean));
  const bTweeControleurs = (w) => (mutatiesRuw?.mutaties ?? []).some((m) => m.fase === "b" && m.parameter === w.parameter && m.ingangsdatum === w.ingangsdatum && !vervangenRuw.has(m.id) && m.soort !== "ingetrokken" && aantalControleurs(m.verificaties) >= VEREIST_AANTAL_CONTROLEURS);
  const zonderJaar = (t) => (t == null ? null : String(t).replace(/\s*\((?:19|20)\d{2}\)\s*$/, "").trim());
  const kortWaarde = (oud, nieuw) => {
    let o = zonderJaar(oud), n = zonderJaar(nieuw);
    if (o && n && o.includes(";") && !n.includes(";")) o = o.split(";")[0].trim();
    else if (o && n && o.includes(";") && n.includes(";")) { o = o.split(";")[0].trim(); n = n.split(";")[0].trim(); }
    return { oud: o, nieuw: n };
  };
  // Alleen voor de aangewezen fase a-regel over geneesmiddelen: de bandbreedtes staan letterlijk in de tekst van de regel.
  const bandbreedtes = (tekst) => {
    const m = /matig effect gaat de bandbreedte van (\d+ tot \d+) naar (\d+ tot \d+) procent, bij een zwak effect van (\d+ tot \d+) naar (\d+ tot \d+) procent/.exec(String(tekst));
    return m ? { oud: `matig effect ${m[1]} procent, zwak effect ${m[3]} procent`, nieuw: `matig effect ${m[2]} procent, zwak effect ${m[4]} procent` } : null;
  };
  const kortBron = (w) => {
    const besluit = /\b(?:Décret|Arrêté|Loi|Ordonnance)\s+n°\s*[\w-]+\s+van\s+\d{1,2}\s+\p{L}+\s+\d{4}/iu.exec(w.tekst ?? "");
    if (besluit) return besluit[0].charAt(0).toUpperCase() + besluit[0].slice(1);
    return String(w.bron_naam ?? "").replace(/\s+portant\b.*$/, "").replace(/\s*\(.*$/, "").trim() || null;
  };
  const kaarten4 = [...faseC.filter((w) => vast.includes(w)), ...[...vast.filter((w) => w.fase !== "c"), ...aanvulling].sort(opDatum)].map((w) => {
    const extra = WERVING_FASE_A_TOEGESTAAN.get(w.id);
    const band = w.fase === "a" ? bandbreedtes(w.tekst) : null;
    const waarden = band ?? kortWaarde(w.vorige_waarde ?? w.nu, w.nieuwe_waarde);
    // Tel per verschillend model-id, niet per rol of per verificatie; een akkoord van de opdrachtgever telt niet (peil-controleurs.mjs).
    const status = w.fase === "c" ? (w.controleurs >= VEREIST_AANTAL_CONTROLEURS && bTweeControleurs(w) ? "doorgevoerd_twee" : "doorgevoerd") : w.fase === "b" ? (w.controleurs >= VEREIST_AANTAL_CONTROLEURS ? "twee_controleurs" : w.controleurs === 1 && w.akkoord ? "een_controle_akkoord" : "vastgesteld") : (extra?.status ?? "gepubliceerd");
    const heeftWaarden = Boolean(waarden.oud && waarden.nieuw) && !extra?.alleenUitleg;
    return {
      id: w.id,
      parameter: w.parameter,
      land: String(w.parameter).split(".")[1]?.toUpperCase() ?? null,
      ingangsdatum: w.ingangsdatum,
      vastgelegd_op: w.vastgelegd_op,
      naam: band && extra?.naam ? extra.naam : w.naam,
      oud: heeftWaarden ? waarden.oud : null,
      nieuw: heeftWaarden ? waarden.nieuw : null,
      uitleg: heeftWaarden ? null : eersteZin(w.toelichting || w.tekst || "", 200).replace(/^Verwacht(?:, afgeleid)?:\s*(\p{L})/u, (x, a) => a.toUpperCase()),
      status,
      bron_naam: kortBron(w),
      bron_url: w.bron_url ?? null,
    };
  });

  Object.assign(werving, {
    stand: "ok",
    versie: register.meta?.versie ?? null,
    peildatum: register.meta?.peildatum ?? null,
    laatste_bronwacht: isoDatum(bw?.meta?.run),
    // "Elke nacht nagelopen" mag alleen als de laatste drie geplande bronwachtruns achter elkaar geslaagd zijn (handmatige runs tellen niet)
    // en de laatste hooguit 2 dagen voor de exportdag ligt (scripts/peil-bronwacht.mjs, reeks door Peil bijgehouden in peil/bronwacht.json).
    bronwacht_nachtelijk: nachtelijkGeslaagd(bw?.meta?.reeks, exportDag),
    // Vervallen waarden zijn historie en tellen niet mee in de noemer. Aangekondigd = status raming, in controle = status te_verifieren.
    parameters: telMeter(register.parameters, vastP.length),
    grondslagen: telMeter(alleRekenregels, vastR.length),
    totaal: telMeter(register.parameters, 0).noemer + telMeter(alleRekenregels, 0).noemer,
    vastgesteld: vastP.length + vastR.length,
    vastgesteld_met_bron: vastMetBron,
    bron_percentage: procent(vastMetBron, vastP.length + vastR.length),
    bronpaginas: bws ? getal(bws.pagina_s) : null,
    wetsartikelen: bws ? getal(bws.legiarti_ankers) : null,
    wetteksten: legIndex?.teksten && typeof legIndex.teksten === "object" ? Object.values(legIndex.teksten).filter((t) => t?.status === "opgehaald").length : null,
    controleurs,
    tools: { aantal: aangesloten, voorbeelden: kaarten.map((k) => ({ slug: k.slug, naam: k.naam })) },
    wijzigingen_gevolgd: mutatieWijzigingen ? mutatieWijzigingen.length : null,
    domeinen,
    wijzigingen: kaarten4,
  });
  schrijfManifest("peil-werving.json", werving);

  // ---- Pagina /peil: public/manifest/peil-pagina.json (zoeken, bladeren per domein, wijzigingen en tools) ----
  // Alleen openbare velden, kort gehouden omdat de browser dit bestand ophaalt. De pagina zelf bevat geen cijfers.
  const domeinVan = new Map();
  if (Array.isArray(domeinenBron?.domeinen)) for (const d of domeinenBron.domeinen) for (const c of d.regelingcodes ?? []) domeinVan.set(c, d.id);
  const codeVan = new Map(register.parameters.map((p) => [p.id, p.regeling?.code]));
  const inRegister = new Map(register.parameters.map((p) => [p.id, p]));
  // Eén bedrag uit een weergave: het eerste stuk (tot een puntkomma of "plus"), daarin het laatste (oud) of eerste (nieuw) getal met een eenheid.
  // Staat er geen eenheid bij, dan telt alleen een weergave die zelf één getal is. Lukt dat niet, dan komt de regel niet op de pagina.
  const enkelGetal = (t, kant) => {
    const stuk = String(t ?? "").split(/;|, plus\b/)[0].trim();
    if (/^\d+(?:[.,]\d+)*$/.test(stuk)) return stuk;
    const g = [...stuk.matchAll(/(\d+(?:\.\d{3})*(?:,\d+)?) (?:euro|procent)\b/g)].map((m) => m[1]);
    const n = g.map((x) => Number(x.replaceAll(".", "").replace(",", ".")));
    // Nieuw: precies één bedrag. Oud: meer dan één mag alleen als ze dicht bij elkaar liggen (twee halfjaren van hetzelfde bedrag), dan telt het laatste.
    if (kant === "nieuw") return g.length === 1 ? g[0] : null;
    return g.length && Math.max(...n) <= Math.min(...n) * 1.25 ? g.at(-1) : null;
  };
  const tel = (naam) => kaarten.find((k) => k.naam === naam);
  schrijfManifest("peil-pagina.json", {
    stand: "ok",
    versie: register.meta?.versie ?? null,
    parameters: parameters.map((p) => ({
      id: p.id, domein: domeinVan.get(codeVan.get(p.id)) ?? null, land: p.land, soort: soortVan(inRegister.get(p.id)), naam: p.naam, waarde: toontAlleenBron(p.id, p.waarde_weergave) ? "" : p.waarde_weergave,
      bron: (p.bron_naam ?? p.bron_kenmerk ?? "").replace(/: '.*$/, "") || null, url: p.bron_url, vastgesteld: p.verificatiedatum, nagelopen: p.bron_nagelopen ?? null,
      controle: p.volgende_controle ?? null, woorden: [p.naam_fr, p.trefwoorden].filter(Boolean).join(" "),
    })),
    // Berekeningsgrondslagen: alleen de naam en de wettelijke bron, de rekenwijze blijft intern.
    grondslagen: alleRekenregels.filter((r) => r.status === "vastgesteld").map((r) => ({
      id: r.id, domein: domeinVan.get(r.regeling?.code) ?? null, land: r.land, naam: publiekeTekst(r.naam_nl), bron: korteBron(kenm(r.bron_kenmerk)) || null,
      url: httpsOfNull(r.bron_url), vastgesteld: r.verificatiedatum ?? null, woorden: r.naam_fr ?? "",
    })),
    landgrens: landgrens ? { berekeningen: landgrens.berekeningen, per_land: landgrens.per_land, waarden: landgrens.waarden, kruispunten: landgrens.kruispunten } : null,
    wijzigingen: (mutatieWijzigingen ?? [])
      .filter((w) => (w.fase === "b" || w.fase === "c") && w.bronsoort === "primair" && !w.verwacht && w.ingangsdatum)
      .map((w) => ({ id: w.id, parameter: w.parameter, ingangsdatum: w.ingangsdatum, oud: enkelGetal(w.vorige_waarde ?? w.nu, "oud"), nieuw: enkelGetal(w.nieuwe_waarde, "nieuw") }))
      .filter((w) => w.oud && w.nieuw && w.oud !== w.nieuw),
    tools: Object.entries(perTool).map(([naam, aantal]) => ({ naam, aantal, slug: tel(naam)?.slug ?? null })).sort((a, b) => b.aantal - a.aantal || a.naam.localeCompare(b.naam, "nl")),
  });
}
function getalOfNull(v) { return Number.isInteger(v) && v >= 0 ? v : null; }
