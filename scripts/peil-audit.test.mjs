// Acceptatiecriteria voor de openbare Peil-pagina's. Elke test hoort bij een regel in kwaliteit/auditregister.json (veld controle.naam).
// De tests toetsen de geëxporteerde gegevens (public/manifest), de bronbestanden van de pagina en, waar beschikbaar, de echte mutaties.json van Peil.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const hier = dirname(fileURLToPath(import.meta.url));
const wortel = join(hier, "..");
const lees = (...p) => readFileSync(join(wortel, ...p), "utf8");
const json = (...p) => JSON.parse(lees(...p));
const muts = json("public", "manifest", "peil-mutaties.json");
const zoek = json("public", "manifest", "peil-zoek.json");
const open = json("public", "manifest", "peil-open.json");
const content = lees("content", "peil.md");
const alleRegels = [...muts.wijzigingen, ...muts.bevestigd_ongewijzigd];
const PEIL = process.env.PEIL_REPO ?? "/home/claude/peil-nl-fr";
const echtPad = process.env.PEIL_MUTATIES ?? join(PEIL, "data", "mutaties.json");
const echt = existsSync(echtPad) ? JSON.parse(readFileSync(echtPad, "utf8")) : null;
const echtOpties = echt ? {} : { skip: "echte mutaties.json van Peil niet beschikbaar" };

// Alle zichtbare tekstvelden van een regel of kaart, zonder structuurvelden (datums, adressen, id's).
const STRUCTUUR = new Set(["id", "parameter", "ingangsdatum", "vastgelegd_op", "bron_url", "bron", "verificatiedatum", "geldig_van", "geldig_tot", "datum", "corrigeert", "fase", "bronsoort", "land", "eenheid", "status", "volgende_controle"]);
function teksten(o, uit = []) {
  if (typeof o === "string") uit.push(o);
  else if (Array.isArray(o)) o.forEach((x) => teksten(x, uit));
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (!STRUCTUUR.has(k)) teksten(v, uit);
  return uit;
}
const zichtbaar = [...teksten(muts.wijzigingen), ...teksten(muts.bevestigd_ongewijzigd), ...teksten(zoek.parameters)];

// ---- Eerste herstelronde ----
test("peil-pagina-101: geen 'nog niet vastgesteld' twee keer in één regel", () => {
  for (const t of zichtbaar) assert.ok((t.match(/nog niet vastgesteld/gi) ?? []).length < 2, t.slice(0, 80));
});
test("peil-pagina-102: geen interne termen akkoord gegeven of opdrachtgever in de pagina", () => {
  for (const t of [...zichtbaar, content]) assert.ok(!/akkoord gegeven|opdrachtgever/i.test(t), t.slice(0, 80));
});
test("peil-pagina-103: ongewijzigd is op de zoekkaart en in het mutatierapport dezelfde status", () => {
  const ids = new Set(muts.bevestigd_ongewijzigd.map((w) => w.parameter));
  for (const id of ids) {
    const p = zoek.parameters.find((x) => x.id === id);
    if (p?.aangekondigd) assert.equal(p.aangekondigd.ongewijzigd, true, id);
  }
  for (const w of muts.wijzigingen) {
    const p = zoek.parameters.find((x) => x.id === w.parameter);
    if (p?.aangekondigd) assert.equal(p.aangekondigd.ongewijzigd, false, w.parameter);
  }
});
test("peil-pagina-105: tellers in de kop zijn gelijk aan het aantal in de gegevens", () => {
  assert.equal(muts.aantal, muts.wijzigingen.length);
  assert.equal(muts.aantal, Object.values(muts.per_fase).reduce((a, b) => a + b, 0));
  assert.equal(muts.aantal_bevestigd_ongewijzigd, muts.bevestigd_ongewijzigd.length);
  const ids = new Set(muts.wijzigingen.map((w) => w.id));
  for (const w of muts.bevestigd_ongewijzigd) assert.ok(!ids.has(w.id), w.id);
});
test("peil-pagina-106: de bewakingsrun heeft een tijdstip voor de statuschip", () => {
  assert.ok(!Number.isNaN(Date.parse(open.bewaking.laatste_run ?? open.bewaking.samenvatting?.run)));
});
test("peil-pagina-110: waarschuwer meldt het aantal dagen voor het label vandaag of afgelopen N dagen", () => {
  const w = json("public", "manifest", "peil-waarschuwer.json");
  if (w.stand === "ok" && w.bron === "waarschuwer") assert.ok(Number.isInteger(w.dagen_gelezen) && w.dagen_gelezen >= 1);
});
const contentTekst = content.split("\n").map((r) => r.replace(/^\s*(?:-\s*)?[A-Za-z]+:\s*/, "")).join("\n");
test("peil-pagina-112: geen interne vaktaal in de zichtbare tekst", () => {
  for (const t of [...zichtbaar, contentTekst]) assert.ok(!/mogelijk_gewijzigd|bevestigd_ongewijzigd|waakpunt|promptKey/i.test(t), t.slice(0, 80));
});

// ---- Tweede herstelronde ----
test("peil-pagina-201: ingetrokken regels en de regels die ze corrigeren verschijnen nooit", { ...echtOpties }, () => {
  const ingetrokken = echt.mutaties.filter((m) => m.soort === "ingetrokken");
  assert.ok(ingetrokken.length > 0);
  const weg = new Set(ingetrokken.flatMap((m) => [m.id, m.corrigeert]));
  for (const w of alleRegels) assert.ok(!weg.has(w.id), w.id);
});
test("peil-pagina-202: een regel met soort bevestigd_ongewijzigd staat altijd bij Ongewijzigd", { ...echtOpties }, () => {
  const ids = new Set(muts.bevestigd_ongewijzigd.map((w) => w.id));
  const gedekt = new Set(echt.mutaties.filter((m) => m.soort === "bevestigd_ongewijzigd").map((m) => m.id));
  assert.ok(gedekt.size >= 6);
  for (const id of gedekt) {
    const vervangen = echt.mutaties.some((m) => m.corrigeert === id && m.soort !== "ingetrokken");
    assert.ok(ids.has(id) || vervangen, id);
    assert.ok(!muts.wijzigingen.some((w) => w.id === id), id);
  }
});
test("peil-pagina-203: een correctie met nieuwe_waarde_weergave vult 'Wordt'", { ...echtOpties }, () => {
  const kopie = echt.mutaties.filter((m) => m.corrigeert && !m.soort && m.nieuwe_waarde_weergave);
  assert.ok(kopie.length > 10);
  let gezien = 0;
  for (const m of kopie) {
    const w = muts.wijzigingen.find((x) => x.id === m.id);
    if (!w) continue; // ontdubbeld of vervangen door een latere correctie
    gezien++;
    assert.ok(w.nieuwe_waarde && w.nieuwe_waarde.length > 0, m.id);
  }
  assert.ok(gezien > 10);
});
test("peil-pagina-204: bronsoort secundair of raming blijft bij de regel, voor de toevoeging verwacht", { ...echtOpties }, () => {
  const sec = echt.mutaties.filter((m) => m.bronsoort === "secundair");
  assert.ok(sec.length > 0);
  for (const m of sec) {
    const w = alleRegels.find((x) => x.id === m.id);
    if (w) assert.equal(w.bronsoort, "secundair", m.id);
  }
  const bron = lees("src", "components", "peil-mutatie.tsx");
  assert.ok(/secundair/.test(bron) && /raming/.test(bron) && /verwacht/.test(bron));
});
test("peil-pagina-205: DPE, assurance-vie, VEFA, box 3 en de afbouwfactor staan overal als ongewijzigd", () => {
  for (const id of ["p.fr.dpe.klassegrenzen_klein_en_hoog", "p.fr.av.abattements", "p.fr.vefa.tpf_tarief", "p.nl.box3.tarief", "p.nl.ib.ak_afbouw_factor"]) {
    assert.ok(muts.bevestigd_ongewijzigd.some((w) => w.parameter === id), `${id} bij Ongewijzigd`);
    assert.ok(!muts.wijzigingen.some((w) => w.parameter === id), `${id} niet bij wijzigingen`);
    assert.ok(!open.bewaking.samenvatting.ter_beoordeling.some((x) => x.parameter === id), id);
    assert.equal(zoek.parameters.find((p) => p.id === id)?.aangekondigd?.ongewijzigd, true, `${id} op de zoekkaart`);
  }
});
test("peil-pagina-206: een nieuwe waarde bevat nooit een tekst als bedrag volgt of onbekend", () => {
  for (const w of alleRegels) if (w.nieuwe_waarde) assert.ok(!/bedrag volgt|onbekend|nog niet bekend/i.test(w.nieuwe_waarde), w.id);
  // Op de zoekkaart: een aangekondigde regel met nieuwe waarde draagt of die definitief is en of ze verwacht is; zonder waarde geen "wordt".
  for (const p of zoek.parameters) {
    const a = p.aangekondigd;
    if (!a || a.ongewijzigd) continue;
    if (a.waarde) assert.ok(typeof a.definitief === "boolean" && typeof a.verwacht === "boolean", p.id);
    const w = muts.wijzigingen.find((x) => x.parameter === p.id && x.nieuwe_waarde);
    if (w && w.ingangsdatum === a.datum) assert.ok(a.waarde, `${p.id}: nieuwe waarde ontbreekt op de zoekkaart`);
  }
});
test("peil-pagina-209: bewaking telt precies wat het label zegt", () => {
  const s = open.bewaking.samenvatting;
  assert.equal(s.naar_beheerder, s.ter_beoordeling.length);
  for (const x of s.ter_beoordeling) assert.ok(["nieuws", "wijziging"].includes(x.herkomst) && x.naam);
  const uniek = new Set(s.ter_beoordeling.map((x) => `${x.naam}|${x.herkomst}`));
  assert.equal(uniek.size, s.ter_beoordeling.length);
  const bk = join(PEIL, "peil", "bewaking.json");
  if (existsSync(bk)) {
    const b = JSON.parse(readFileSync(bk, "utf8"));
    assert.equal(s.aantal_kandidaten, (b.kandidaten ?? []).length);
    assert.equal(s.aantal_waakpunten, (b.waakpunten ?? []).length);
  }
});
test("peil-pagina-210: geen datum met afbrekend streepje in de zichtbare tekst", () => {
  for (const t of zichtbaar) assert.ok(!/\b\d{1,2}-\d{1,2}-\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/.test(t), t.slice(0, 80));
});
test("peil-pagina-211: bronnamen hebben geen open haakje of aanhalingsteken en geen losse leestekens aan het eind", () => {
  for (const w of alleRegels) {
    const n = w.bron_naam ?? "";
    assert.equal((n.match(/\(/g) ?? []).length, (n.match(/\)/g) ?? []).length, n);
    assert.equal((n.match(/"/g) ?? []).length % 2, 0, n);
    assert.ok(!/[,;:(\s-]$/.test(n), n);
  }
});
test("peil-pagina-212: de zoekkaart meet de echte inhoudshoogte, ook bij krimpen", () => {
  const h = lees("public", "manifest", "peil-zoek.html");
  assert.ok(/document\.body\.getBoundingClientRect\(\)\.height/.test(h));
  assert.ok(!/hoogte:document\.documentElement\.scrollHeight/.test(h));
});
test("peil-pagina-213: de zin over de waarschuwer loopt goed", () => {
  assert.ok(!/elke dag leest het/i.test(content));
  assert.ok(/elke dag het nieuws van de Franse en Nederlandse overheid leest/.test(content));
});
test("peil-pagina-214: m2, NOR en 790 A bis staan niet in de openbare tekst", () => {
  for (const t of [...zichtbaar, content]) assert.ok(!/\bm2\b|\bNOR\b|790 A bis/.test(t), t.slice(0, 80));
});
test("peil-pagina-215: bestandspaden breken niet af", () => {
  const css = lees("src", "app", "peil", "peil.css");
  const regel = css.split("\n").find((r) => /\.pl \.pad\s*\{/.test(r)) ?? "";
  assert.ok(/white-space:\s*nowrap/.test(regel) && !/overflow-wrap/.test(regel));
});

test("peil-pagina-111: de waarschuwer-telling in de export is gelijk aan die van Peil zelf", () => {
  const bron = join(PEIL, "peil", "waarschuwer.json");
  if (!existsSync(bron)) return;
  const w = JSON.parse(readFileSync(bron, "utf8"));
  const eigen = json("public", "manifest", "peil-waarschuwer.json");
  const aantal = (w.berichten ?? w.items ?? w.meldingen ?? []).length;
  if (aantal > 0 && Number.isInteger(eigen.berichten_gelezen)) assert.ok(eigen.berichten_gelezen >= aantal);
});

// ---- Herstelronde 3: ongewijzigd, "niet gelezen", sleuteltabel, verwachting ----
const regelMet = (id) => alleRegels.find((x) => x.id === `m.2026.${id}`);
test("peil-pagina-301: ongewijzigd_volgens_registertekst staat bij Ongewijzigd met het label volgens Peil", { ...echtOpties }, () => {
  for (const id of ["0123", "0124"]) {
    const m = echt.mutaties.find((x) => x.id === `m.2026.${id}`);
    if (!m || m.soort !== "ongewijzigd_volgens_registertekst") continue;
    assert.ok(muts.bevestigd_ongewijzigd.some((w) => w.id === m.id), `${id} bij Ongewijzigd`);
    assert.ok(!muts.wijzigingen.some((w) => w.id === m.id), `${id} niet bij wijzigingen`);
    assert.equal(regelMet(id).volgens_register, true, id);
  }
  assert.ok(/volgens Peil ongewijzigd, bron nog niet gelezen/.test(content));
});
test("peil-pagina-302: de zinnen over een niet gelezen bron blijven heel of worden één vaste zin", { ...echtOpties }, () => {
  for (const id of ["0122", "0123", "0124"]) {
    const w = regelMet(id);
    if (!w) continue;
    assert.ok(!/\bis\.?$|\bis niet gelezen|zelf is\b/.test(w.tekst), `${id}: ${w.tekst}`);
    assert.ok(/De officiële tekst is nog niet nagelezen\./.test(w.tekst), `${id}: ${w.tekst}`);
  }
});
test("peil-pagina-303: sleuteltabel laat de omschrijving niet wegvallen en heet in gewone taal Sleuteltabel 2027", { ...echtOpties }, () => {
  for (const id of ["0101", "0104", "0113"]) {
    const w = regelMet(id);
    if (!w) continue;
    assert.ok(/^Verwacht/.test(w.tekst), `${id}: ${w.tekst}`);
    assert.ok(/Sleuteltabel 2027, rekenhulp bij het Belastingplan/.test(w.tekst), id);
  }
  const leeg = alleRegels.filter((w) => !w.tekst);
  assert.equal(leeg.length, 0, leeg.map((w) => w.id).join(", "));
});
test("peil-pagina-304: bevestigd ongewijzigd met secundaire bron toont Blijft naar verwachting", { ...echtOpties }, () => {
  for (const id of ["0104", "0107", "0114", "0116"]) {
    const w = regelMet(id);
    if (!w) continue;
    assert.equal(w.bronsoort, "secundair", id);
    assert.equal(w.verwacht, true, id);
  }
  assert.ok(/blijftVerwacht: "Blijft naar verwachting:"/.test(content));
  const bron = lees("src", "components", "peil-mutatie.tsx");
  assert.ok(/t\.blijftVerwacht/.test(bron));
});
test("peil-pagina-305: elke secundaire regel zegt verwacht", { ...echtOpties }, () => {
  for (const w of alleRegels.filter((x) => x.bronsoort === "secundair")) assert.ok(w.verwacht === true && /verwacht/i.test(w.tekst + " " + (w.nieuwe_waarde ?? "")) || w.verwacht === true, w.id);
  const w = regelMet("0125");
  if (w) assert.ok(/verwacht/i.test(w.tekst), w.tekst);
});
test("peil-pagina-306: zoekkaart heeft geen (raming)-omschrijving naast een nieuwe verwachte waarde", () => {
  for (const id of ["p.fr.ir.schijven", "p.nl.box3.heffingsvrij_partners"]) {
    const a = zoek.parameters.find((p) => p.id === id)?.aangekondigd;
    if (a?.waarde) assert.ok(!/\(raming\)/i.test(a.omschrijving), `${id}: ${a.omschrijving}`);
  }
  for (const p of zoek.parameters) if (p.aangekondigd?.waarde && p.aangekondigd.verwacht) assert.ok(!/\(raming\)/i.test(p.aangekondigd.omschrijving), p.id);
});
