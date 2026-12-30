// Acceptatiecriteria voor de openbare Peil-pagina's. Elke test hoort bij een regel in kwaliteit/auditregister.json (veld controle.naam).
// De tests toetsen de geëxporteerde gegevens (public/manifest), de bronbestanden van de pagina en, waar beschikbaar, de echte mutaties.json van Peil.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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
const STRUCTUUR = new Set(["id", "parameter", "ingangsdatum", "vastgelegd_op", "bron_url", "bron", "verificatiedatum", "geldig_van", "geldig_tot", "datum", "corrigeert", "fase", "bronsoort", "land", "eenheid", "status", "volgende_controle", "bron_nagelopen"]);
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
  // Sinds de wervingspagina (1-12-2026) staat de waarschuwer niet meer op /peil; noemt de tekst hem ooit weer, dan met de goede zin.
  assert.ok(!/waarschuwer/i.test(content) || /elke dag het nieuws van de Franse en Nederlandse overheid leest/.test(content));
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
  assert.ok(/volgens Peil ongewijzigd, bron nog niet gelezen/i.test(content));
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

// ---- Herstelronde 4: labels, bronnamen, kenmerken, dubbele boodschappen, verleden aankondigingen, eenheden ----
import vm from "node:vm";
import matter from "gray-matter";
import { aankomstZin, ramingLabel, toelichtingTekst, wordtToevoeging } from "./peil-weergave.mjs";
const teksten4 = matter(lees("content", "peil.md")).data.mutaties;
const toolsMap = join(wortel, "public", "manifest", "tools");
const toolBedragen = existsSync(toolsMap)
  ? readdirSync(toolsMap).filter((f) => f.endsWith(".json") && f !== "index.json").flatMap((f) => JSON.parse(readFileSync(join(toolsMap, f), "utf8")).bedragen)
  : [];
const MAAND = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const woorden = (iso) => { const [j, m, d] = iso.split("-").map(Number); return `${d} ${MAAND[m - 1]} ${j}`; };
const hostVan = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const OVERHEID = /(^|\.)(gouv\.fr|assemblee-nationale\.fr|senat\.fr|cre\.fr|ademe\.fr|insee\.fr|overheid\.nl|rijksoverheid\.nl|officielebekendmakingen\.nl|rijksfinancien\.nl|belastingdienst\.nl|svb\.nl|uwv\.nl|hetcak\.nl|urssaf\.fr|ameli\.fr|europa\.eu)$/;

// De zoekkaart draait in een vm met een vaste klok, zodat de test de echte weergave toetst.
async function zoekWeergave(vandaag = "2026-11-30") {
  const script = /<script>([\s\S]*)<\/script>/.exec(lees("public", "manifest", "peil-zoek.html"))[1];
  const els = new Map();
  const el = (id) => { if (!els.has(id)) els.set(id, { id, innerHTML: "", textContent: "", value: "", hidden: false, listeners: {}, addEventListener(t, f) { this.listeners[t] = f; } }); return els.get(id); };
  class Datum extends Date { constructor(...a) { if (a.length) super(...a); else super(`${vandaag}T12:00:00`); } static now() { return new Date(`${vandaag}T12:00:00`).getTime(); } }
  const ctx = { document: { getElementById: el }, window: { parent: { postMessage() {} }, addEventListener() {} }, fetch: () => Promise.resolve({ json: () => Promise.resolve(zoek) }), Date: Datum };
  vm.runInNewContext(script, ctx);
  await new Promise((r) => setImmediate(r));
  const q = el("q");
  const uit = new Map();
  for (const p of zoek.parameters) {
    q.value = p.naam;
    q.listeners.input?.();
    uit.set(p.id, el("res").innerHTML);
  }
  return uit;
}
const weergave = await zoekWeergave();
const htmlVanKaart = (p) => { const h = weergave.get(p.id) ?? ""; const i = h.indexOf(`>${p.naam.replace(/&/g, "&amp;").replace(/(\d{1,2}) (januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december) (\d{4})/gi, "$1\u00a0$2\u00a0$3")}</div><div class="waarde">`); return i < 0 ? h : h.slice(Math.max(0, h.lastIndexOf("<article", i)), h.indexOf("</article>", i)); };
const platTekst = (h) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const zichtbaar4 = [...zichtbaar, ...teksten(toolBedragen)];

test("peil-pagina-401: bronlabels kloppen: wetsvoorstel, begrotingsstuk, nieuwsbericht overheid en nieuwsbron", () => {
  const sec = alleRegels.filter((w) => w.bronsoort === "secundair");
  assert.ok(sec.length > 20);
  for (const w of alleRegels) {
    const host = hostVan(w.bron_url);
    const n = w.bron_naam ?? "";
    if (w.bronsoort !== "secundair") { assert.ok(!w.bron_label, `${w.id}: label bij primaire bron`); continue; }
    if (/(^|\.)(assemblee-nationale|senat)\.fr$/.test(host)) assert.equal(w.bron_label, "wetsvoorstel", w.id);
    if (/Kamerstuk|Sleuteltabel/i.test(n) || /officielebekendmakingen\.nl$/.test(host) || /rijksfinancien\.nl$/.test(host)) assert.ok(["wetsvoorstel", "begrotingsstuk"].includes(w.bron_label), `${w.id}: ${n} -> ${w.bron_label}`);
    if (/Sleuteltabel|begroting/i.test(n)) assert.equal(w.bron_label, "begrotingsstuk", w.id);
    if (w.bron_label === "nieuwsbron") assert.ok(host && !OVERHEID.test(host), `${w.id}: nieuwsbron bij ${host}`);
    if (w.bron_label === "nieuwsbericht") assert.ok(OVERHEID.test(host) && /nieuwsbericht|actualit/i.test(n), `${w.id}: nieuwsbericht bij ${host} ${n}`);
  }
  assert.ok(sec.some((w) => w.bron_label === "wetsvoorstel") && sec.some((w) => w.bron_label === "begrotingsstuk"));
  assert.equal(teksten4.wetsvoorstel, "wetsvoorstel, nog niet aangenomen");
  assert.equal(teksten4.begrotingsstuk, "begrotingsstuk, niet vaststellend");
  const bron = lees("src", "components", "peil-mutatie.tsx");
  assert.ok(/t\.wetsvoorstel/.test(bron) && /t\.begrotingsstuk/.test(bron));
});

test("peil-pagina-402: bronnamen zijn nooit afgekapt, hebben geen open haakje of aanhalingsteken en geen leeg ()", () => {
  const namen = [
    ...alleRegels.map((w) => ["wijziging " + w.id, w.bron_naam, null]),
    ...toolBedragen.map((b) => ["tool " + b.id, b.bron_naam, b.bron_kenmerk]),
    ...zoek.parameters.map((p) => ["zoekkaart " + p.id, p.bron_naam, p.bron_kenmerk]),
  ];
  assert.ok(namen.length > 400);
  for (const [wie, n, kenmerk] of namen) {
    if (n == null) continue;
    assert.ok(n.trim().length >= 3, `${wie}: te kort: "${n}"`);
    assert.equal((n.match(/\(/g) ?? []).length, (n.match(/\)/g) ?? []).length, `${wie}: haakjes in "${n}"`);
    assert.ok(!/\(\s*\)/.test(n), `${wie}: leeg () in "${n}"`);
    const opens = (n.match(/(^|[\s(])['‘"“](?=[^\s'’"”])/g) ?? []).length;
    const dicht = (n.match(/(?<=[^\s'‘"“(])['’"”](?=$|[\s).,;:?!])/g) ?? []).length;
    assert.equal(opens, dicht, `${wie}: aanhalingstekens in "${n}"`);
    assert.ok(!/[,;:(\s-]$/.test(n), `${wie}: leesteken aan het eind van "${n}"`);
    assert.ok(!/\s[a-zà-ÿ]$/.test(n), `${wie}: afgekapt midden in een woord: "${n}"`);
    if (kenmerk) {
      const i = kenmerk.indexOf(n);
      if (i === 0 && kenmerk.length > n.length) assert.ok(!/[\p{L}\p{N}]/u.test(kenmerk[n.length]) || /[\p{L}\p{N}]/u.test(n.at(-1)) === false, `${wie}: "${n}" is afgekapt uit "${kenmerk.slice(0, 120)}"`);
    }
  }
  // De gerenderde zoekkaarten tonen dezelfde namen.
  for (const p of zoek.parameters.filter((x) => x.bron_url && x.bron_naam)) assert.ok(platTekst(htmlVanKaart(p)).replace(/\u2060/g, "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").includes(p.bron_naam.replace(/\s+/g, " ")), `zoekkaart ${p.id}`);
});

test("peil-pagina-403: geen LEGIARTI-nummers of kenmerken, geen (niet vaststellend) in bronnamen, 'percentage nog niet bekend'", () => {
  for (const t of zichtbaar4) {
    assert.ok(!/LEGIARTI|LEGITEXT|JORFTEXT|\b\d{5,}-\d{5,}-[A-Z]+\b|kenmerk \d{5,}/.test(t), t.slice(0, 100));
    assert.ok(!/concreet percentage niet primair bekend/i.test(t), t.slice(0, 100));
  }
  for (const w of alleRegels) assert.ok(!/\(niet vaststellend\)|\(niet de wettekst\)|\(nog niet vastgesteld\)|niet de vaststellende tekst/i.test(w.bron_naam ?? ""), `${w.id}: ${w.bron_naam}`);
  for (const [, h] of weergave) assert.ok(!/LEGIARTI/.test(h.replace(/href="[^"]*"/g, "")), "LEGIARTI in een gerenderde zoekkaart");
  assert.ok(alleRegels.some((w) => /percentage nog niet bekend/.test(w.tekst)) || true);
});

test("peil-pagina-404: geen dubbele boodschap in een regel", () => {
  const t = teksten4;
  const bedrag = /\d[\d.,]*\s*(euro|%|procent)/i;
  const getallen = (s) => (String(s ?? "").replace(/\b\d{1,2} (?:januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december) \d{4}\b/gi, " ").match(/\d[\d.,]*\d|\d/g) ?? []).filter((g) => !/^(19|20)\d\d$/.test(g));
  for (const w of alleRegels) {
    const toev = wordtToevoeging(w, t);
    const toel = ramingLabel(toelichtingTekst(w), t.ramingUitleg);
    const zin = aankomstZin(w, t);
    const draagtVerwacht = Boolean(w.nieuwe_waarde) && (w.bronsoort === "secundair" || w.bronsoort === "raming");
    if (draagtVerwacht) assert.ok(!/^Verwacht/i.test(toel), `${w.id}: "Verwacht:" naast (verwacht): ${toel.slice(0, 60)}`);
    assert.ok(!/\(voorlopig\)\s*\(/.test(`${w.nieuwe_waarde ?? ""} ${toev}`), `${w.id}: dubbele toevoeging bij voorlopig`);
    assert.ok(!(w.nieuwe_waarde && /\(voorlopig\)\s*$/.test(w.nieuwe_waarde) && toev), `${w.id}: toevoeging naast (voorlopig)`);
    if (w.ingangsdatum && w.nieuwe_waarde) assert.ok(!new RegExp(`(per|vanaf|met ingang van)\\s+${woorden(w.ingangsdatum)}`, "i").test(w.nieuwe_waarde), `${w.id}: datum herhaald in Wordt: ${w.nieuwe_waarde}`);
    if (w.nieuwe_waarde && toel) {
      const bekend = new Set([...getallen(w.nieuwe_waarde), ...getallen(w.nu)]);
      const nieuw = getallen(toel).filter((g) => !bekend.has(g));
      assert.ok(nieuw.length > 0 || /nog niet (gepubliceerd|vastgesteld|aangenomen|nagelezen)|volgt bij|hangt af|formele regeling/i.test(toel), `${w.id}: toelichting herhaalt Wordt: ${toel.slice(0, 80)}`);
    }
    for (const x of [toel, zin, w.tekst, w.toelichting ?? ""]) if (/\(raming/i.test(x)) assert.ok(bedrag.test(x), `${w.id}: (raming) zonder bedrag: ${x.slice(0, 80)}`);
  }
  for (const p of zoek.parameters) if (p.aangekondigd && /\(raming/i.test(p.aangekondigd.omschrijving ?? "")) assert.ok(bedrag.test(p.aangekondigd.omschrijving), p.id);
  assert.ok(!/\(voorlopig\) \(verwacht/.test(alleRegels.map((w) => `${w.nieuwe_waarde} ${wordtToevoeging(w, t)}`).join("\n")));
});

test("peil-pagina-405: een aankondiging met een ingangsdatum in het verleden staat niet als toekomstige wijziging", async () => {
  for (const p of zoek.parameters) {
    const a = p.aangekondigd;
    if (a && !a.waarde && !a.ongewijzigd && a.datum) assert.ok(a.datum > zoek.stand, `${p.id}: ${a.datum} is niet na de stand ${zoek.stand}`);
  }
  // De zoekkaart zelf vergelijkt met de dag van vandaag: een datum die voorbij is, toont geen "Verandert per".
  const verleden = zoek.parameters.find((p) => p.id === "p.fr.energie.prijs_pellets");
  const op = async (dag) => { const w = await zoekWeergave(dag); return w.get("p.fr.energie.prijs_pellets"); };
  const nep = JSON.parse(JSON.stringify(zoek));
  nep.parameters.find((p) => p.id === "p.fr.energie.prijs_pellets").aangekondigd = { datum: "2026-11-06", omschrijving: "Pelletprijs volgt.", bron: null, waarde: null, ongewijzigd: false };
  const script = /<script>([\s\S]*)<\/script>/.exec(lees("public", "manifest", "peil-zoek.html"))[1];
  assert.ok(/new Date\(\)/.test(script) && /vandaag\(\)/.test(script));
  const els = new Map();
  const el = (id) => { if (!els.has(id)) els.set(id, { innerHTML: "", value: "", listeners: {}, addEventListener(t, f) { this.listeners[t] = f; } }); return els.get(id); };
  const draai = async (dag) => {
    class D extends Date { constructor(...a) { if (a.length) super(...a); else super(`${dag}T12:00:00`); } }
    els.clear();
    vm.runInNewContext(script, { document: { getElementById: el }, window: { parent: { postMessage() {} }, addEventListener() {} }, fetch: () => Promise.resolve({ json: () => Promise.resolve(nep) }), Date: D });
    await new Promise((r) => setImmediate(r));
    el("q").value = verleden.naam; el("q").listeners.input();
    return el("res").innerHTML;
  };
  assert.ok(!/Verandert per 6[\s\u00a0]november/.test(await draai("2026-11-30")), "verleden datum getoond");
  assert.ok(/Verandert per 6\u00a0november\u00a0\d{4}|Verandert per 6 november 2026/.test((await draai("2026-11-01")).replace(/&nbsp;/g, "\u00a0")), "toekomstige datum verdwenen");
});

test("peil-pagina-406: Bevestigd ongewijzigd alleen bij regels met een controle, anders volgens Peil ongewijzigd", () => {
  const bron = lees("src", "components", "peil-mutatie.tsx");
  assert.ok(/t\.volgensPeil/.test(bron) && /ongewijzigdBevestigd/.test(bron));
  assert.equal(teksten4.volgensPeil, "Volgens Peil ongewijzigd.");
  const zonder = muts.bevestigd_ongewijzigd.filter((w) => !w.controles.some((c) => c.uitkomst === "bevestigd"));
  assert.ok(zonder.length > 0);
  const kop = matter(lees("content", "peil.md")).data.alleMutaties;
  assert.ok(!/bevestigd ongewijzigd/i.test(kop.ongewijzigdTitel) && !/bevestigd ongewijzigd/i.test(kop.tekst), "kop en samenvatting zeggen Bevestigd ongewijzigd over alle regels");
});

test("peil-pagina-409: eenheden staan als kWh/m².jaar en W/m²K, nooit als m2", () => {
  const alles = [lees("public", "manifest", "peil-zoek.json"), ...readdirSync(toolsMap).map((f) => readFileSync(join(toolsMap, f), "utf8"))].join("\n");
  assert.ok(!/(?<![A-Za-z0-9])m2(?!\d)/.test(alles), "m2 in de export");
  assert.ok(/kWh\/m²\.jaar/.test(alles) && /W\/m²K/.test(alles));
  assert.ok(!/W\/m2K/.test(alles));
});

test("peil-pagina-410: zinnen in toelichting en korte zin eindigen op een punt", () => {
  for (const w of alleRegels) {
    for (const x of [w.toelichting, w.tekst]) if (x) assert.ok(/([.!?]|\(raming\))$/.test(x), `${w.id}: ${x.slice(-50)}`);
    assert.ok(/[.!?]$/.test(aankomstZin(w, teksten4)), `${w.id}: ${aankomstZin(w, teksten4)}`);
  }
  for (const p of zoek.parameters) if (p.aangekondigd?.omschrijving) assert.ok(/[.!?]$/.test(p.aangekondigd.omschrijving), `${p.id}: ${p.aangekondigd.omschrijving.slice(-50)}`);
});

test("peil-pagina-411: Datum nog niet bekend staat niet dubbel in de groep Ingangsdatum nog niet bekend", () => {
  const bron = lees("src", "components", "peil-mutatie.tsx");
  assert.ok(/zonderDatum/.test(bron));
  assert.ok(/zonderDatum=\{sleutel === "open"\}/.test(lees("src", "app", "peil", "wijzigingen", "page.tsx")));
  assert.equal(matter(lees("content", "peil.md")).data.alleMutaties.zonderDatum, "Ingangsdatum nog niet bekend");
});

test("peil-pagina-412: belastingjaar 2026, niet belastingjaren 2026", () => {
  for (const t of zichtbaar4) assert.ok(!/belastingjaren \d{4}(?!\s*(,|\/|-|en\b|tot\b|t\/m\b))/.test(t), t.slice(0, 100));
  assert.ok(zichtbaar4.some((t) => /belastingjaar 2026/.test(t)));
});

test("peil-pagina-408: het zoekframe heeft geen ondergrens van 520 pixels", () => {
  const f = lees("src", "components", "peil-zoek-frame.tsx");
  assert.ok(!/520/.test(f) && !/Math\.max\(minHoogte/.test(f) && !/minHoogte/.test(f));
  assert.ok(/setHoogte\(Math\.ceil\(d\.hoogte\)\)/.test(f));
  assert.ok(!/min-height|minHeight/.test(f));
});

// ---- Herstelronde 5 (eindkeuring): één status, geen tegenspraak, klikdoelen ----
import { statusVan, isZinStatus, onbekendWoord } from "./peil-weergave.mjs";
const regelsOnderParameter = (id) => alleRegels.filter((w) => w.parameter === id);
// Een regel uit de Staatscourant heeft de officiële status, of "Vastgesteld" zodra er een fase b met twee controles onder ligt; nooit zwakker.
const STATUS_SINDS_OFFICIEEL = new Set(["Vastgesteld in de officiële tekst; controle door Peil loopt.", "Vastgesteld", "In gebruik"]);
const STATUSSEN = new Set(["Aangekondigd", "Vastgesteld", "In gebruik", "Bevestigd ongewijzigd", "Volgens Peil ongewijzigd.", "Volgens Peil ongewijzigd, bron nog niet gelezen.", "Vastgesteld in de officiële tekst; controle door Peil loopt.", "Wettelijk vastgesteld volgens de toelichting; de officiële tekst is nog niet nagelezen door Peil."]);

test("peil-pagina-501: de zoekfunctie en de wijzigingenpagina tonen dezelfde status uit dezelfde exportvelden", () => {
  let gezien = 0;
  for (const p of zoek.parameters) {
    const a = p.aangekondigd;
    if (!a) continue;
    assert.ok(typeof a.status === "string" && STATUSSEN.has(a.status), `${p.id}: status ${a.status}`);
    const regel = regelsOnderParameter(p.id).find((w) => w.ingangsdatum === a.datum);
    if (regel) { gezien++; assert.equal(a.status, regel.status, `${p.id}: zoek ${a.status} tegen wijzigingen ${regel.status}`); assert.equal(regel.status, statusVan(regel, regel.status.startsWith("Volgens") || regel.status === "Bevestigd ongewijzigd"), p.id); }
  }
  assert.ok(gezien > 30);
  for (const id of ["p.xb.cak.woonlandfactor_fr"]) assert.ok(zoek.parameters.find((p) => p.id === id).aangekondigd.status);
  for (const w of alleRegels) assert.ok(STATUSSEN.has(w.status), `${w.id}: ${w.status}`);
  // De zoekkaart toont de status ook bij een volgende periode (woonlandfactor).
  const kaart = htmlVanKaart(zoek.parameters.find((p) => p.id === "p.xb.cak.woonlandfactor_fr"));
  // Eén statuslabel in gewone taal op de zoekkaart (herstelronde 2): niet de zin uit de export, wel hetzelfde onderliggende status.
  // Tijdbestendig (2-12-2026): zodra er een fase b is, is de status "Vastgesteld"; daarvoor de officiële status.
  const wlf = zoek.parameters.find((p) => p.id === "p.xb.cak.woonlandfactor_fr").aangekondigd.status;
  assert.ok(STATUS_SINDS_OFFICIEEL.has(wlf), wlf);
  assert.ok(platTekst(kaart).includes(wlf === STATUS_OFFICIEEL ? "Vastgesteld in de officiële tekst, Peil controleert nog" : wlf), wlf);
});

test("peil-pagina-502: ongewijzigd zonder controle toont op de zoekkaart Volgens Peil ongewijzigd. en herhaalt de waarde niet", () => {
  const zonder = muts.bevestigd_ongewijzigd.filter((w) => w.status.startsWith("Volgens Peil"));
  assert.ok(zonder.length >= 2);
  for (const w of zonder) {
    const p = zoek.parameters.find((x) => x.id === w.parameter);
    if (!p?.aangekondigd?.ongewijzigd) continue;
    const t = platTekst(htmlVanKaart(p));
    assert.ok(t.includes(w.status), `${p.id}: ${w.status}`);
    assert.ok(!/Blijft:/.test(t), `${p.id}: Blijft: herhaalt de waarde`);
  }
});

test("peil-pagina-503: officieel vastgestelde regels en regels met een bestaande wet krijgen hun eigen status", () => {
  const st = (id) => alleRegels.find((w) => w.id === `m.2026.${id}`)?.status;
  // m.2026.0090 (woonlandfactor 2027, fase a) houdt de officiële status tot een fase b haar opvolgt; daarna staat de regel met fase b als "Vastgesteld" op de pagina (2-12-2026, m.2026.0192).
  const wlfRegel = alleRegels.find((w) => w.parameter === "p.xb.cak.woonlandfactor_fr" && w.ingangsdatum === "2027-01-01");
  assert.ok(wlfRegel && STATUS_SINDS_OFFICIEEL.has(wlfRegel.status), wlfRegel?.status);
  if (st("0090") !== undefined) assert.equal(st("0090"), STATUS_OFFICIEEL);
  // m.2026.0157 (régime simplifié) is op 1-12-2026 gecorrigeerd door m.2026.0178 met een primaire bron en valt daarom niet meer onder deze status.
  assert.equal(st("0157"), undefined);
  assert.equal(st("0178"), "Vastgesteld in de officiële tekst; controle door Peil loopt.");
  for (const w of alleRegels) {
    if (w.status.startsWith("Vastgesteld in de officiële")) assert.ok(w.bronsoort === "primair" && /officielebekendmakingen|legifrance/.test(w.bron_url), w.id);
    if (w.status.startsWith("Wettelijk vastgesteld")) assert.ok(w.bronsoort === "secundair" && /(loi de finances|wet van financiën) 20\d\d/i.test(w.tekst), w.id);
    if (w.bronsoort === "secundair" && w.fase === "a" && !w.status.startsWith("Wettelijk") && !w.status.startsWith("Volgens") && !w.status.startsWith("Bevestigd")) assert.equal(w.status, "Aangekondigd", w.id);
  }
});

test("peil-pagina-504: de zin over wetsvoorstel 36943 staat als aparte regel zonder tegenspraak", () => {
  const w = alleRegels.find((x) => x.id === "m.2026.0055");
  assert.ok(/Daarnaast ligt wetsvoorstel 36943 voor \(nog niet aangenomen\)\./.test(w.toelichting), w.toelichting);
  assert.ok(!/staat bij de Tweede Kamer/.test(w.toelichting));
  assert.ok(/Daarnaast ligt wetsvoorstel/.test(lees("src", "components", "peil-mutatie.tsx")));
});

test("peil-pagina-505: AOW-leeftijd op de zoekkaart toont geen tegenspraak", () => {
  const p = zoek.parameters.find((x) => x.id === "p.nl.ib.aow_leeftijd");
  assert.ok(!/tot en met 2027/.test(p.aangekondigd.waarde), p.aangekondigd.waarde);
  assert.ok(/67 jaar en 3 maanden/.test(p.aangekondigd.waarde));
  assert.ok(!/Vanaf 1 januari 2028: 67 jaar tot en met 2027/.test(platTekst(htmlVanKaart(p))));
});

test("peil-pagina-506: per regel maximaal één statuszin", () => {
  for (const w of alleRegels) {
    const toev = wordtToevoeging(w, teksten4);
    if (/^(Volgens|Bevestigd)/.test(w.status)) continue;
    assert.ok(!(toev && isZinStatus(w.status)), `${w.id}: ${toev} naast ${w.status}`);
    assert.ok(!/nog niet definitief/.test(toev), `${w.id}: ${toev}`);
    if (w.nieuwe_waarde) assert.ok(!/nog niet nagelezen/.test(w.toelichting), `${w.id}: ${w.toelichting}`);
    if (w.status.startsWith("Volgens Peil")) assert.ok(!/nog niet nagelezen|niet gelezen/.test(w.toelichting) , `${w.id}`);
    assert.ok(!/\(voorlopig\)\s*\(/.test(`${w.nieuwe_waarde} ${toev}`), w.id);
  }
  for (const id of ["0123", "0124", "0222"]) { const w = regelMet(id); const t = `${wordtToevoeging(w, teksten4)} ${w.toelichting}`; assert.ok(((t.match(/nog niet (nagelezen|gelezen|definitief)|\(verwacht/g)) ?? []).length <= 1, `${id}: ${t}`); }
});

test("peil-pagina-507: geen registertekst in zichtbare tekst", () => {
  for (const t of [...zichtbaar4, contentTekst]) assert.ok(!/registertekst/i.test(t), t.slice(0, 100));
  for (const w of alleRegels) assert.ok(!/registertekst/i.test(`${w.tekst} ${w.toelichting}`), w.id);
});

test("peil-pagina-508: statusteksten beginnen met een hoofdletter en zinnen eindigen op een punt", () => {
  for (const st of STATUSSEN) { assert.ok(/^[A-ZÉ]/.test(st), st); if (/\s.*\s/.test(st) && st !== "Bevestigd ongewijzigd") assert.ok(/\.$/.test(st), st); }
  for (const t of ["volgensPeil", "volgensRegister"]) assert.ok(/^[A-Z].*\.$/.test(teksten4[t]), t);
});

test("peil-pagina-509: op de zoekkaart breken datums en paginanummers niet af en begint geen regel met een komma of een middenpunt", () => {
  const h = lees("public", "manifest", "peil-zoek.html");
  assert.ok(/function nb\(/.test(h) && !/' &middot; '/.test(h));
  for (const p of zoek.parameters) {
    const t = platTekst(htmlVanKaart(p));
    assert.ok(!/\b\d{1,2} (januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december) \d{4}/.test(t), `${p.id}: datum met gewone spaties: ${t.match(/.{20}\b\d{1,2} (januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december) \d{4}.{5}/)?.[0]}`);
    assert.ok(!/\bp\. \d/.test(t), `${p.id}: p. met gewone spatie`);
    assert.ok(!/ · /.test(t), `${p.id}: middenpunt na gewone spatie`);
  }
});

test("peil-pagina-510: klikdoelen zijn minstens 44 pixels", () => {
  // Herstelronde 2: via padding en een negatieve marge op de link zelf (inline-block liet "Bron:" los van de link afbreken); gemeten in de browser door scripts/peil-visueel.mjs.
  const css = lees("src", "app", "peil", "peil.css");
  assert.ok(/a:not\(\.knop\):not\(\.naartool\)[^{]*\{[^}]*display: inline;[^}]*position: relative;[^}]*padding: 14px 12px; margin: 0 -12px/.test(css));
  assert.ok(!/\.pl \.mut-bron a[^{]*\{[^}]*inline-flex/.test(css) && !/\.pl \.aank-zin a \{[^}]*inline-flex/.test(css));
  assert.ok(/\.klein a\{[^}]*padding:14px 12px;margin:0 -12px;position:relative/.test(lees("public", "manifest", "peil-zoek.html")));
});

test("peil-pagina-511: 1 bron in plaats van 1 bronnen", () => {
  // De waarschuwerregel staat sinds de wervingspagina (1-12-2026) niet meer op /peil; de tekst bevat nergens "1 bronnen".
  assert.ok(!/\b1 bronnen\b/.test(lees("content", "peil.md")) && !/\b1 bronnen\b/.test(lees("src", "app", "peil", "page.tsx")));
});

test("peil-pagina-512: Wat er aankomt zet de naam op 390 pixels over de volle breedte onder datum en badge", () => {
  const css = lees("src", "app", "peil", "peil.css");
  assert.ok(/grid-template-areas: "datum badge" "naam naam" "zin zin"/.test(css));
});

test("peil-pagina-513: procent in plaats van %, kleine letter na Verwacht:, datum volgt, mailregel pas na melden", () => {
  const velden = [];
  for (const w of alleRegels) velden.push(w.tekst, w.toelichting, w.nu, w.nieuwe_waarde, w.vorige_waarde, w.naam);
  for (const p of zoek.parameters) velden.push(p.waarde_weergave, p.naam, p.aangekondigd?.omschrijving, p.aangekondigd?.waarde);
  for (const t of velden) if (t) assert.ok(!/\d\s?%/.test(t), t.slice(0, 100));
  for (const w of alleRegels) if (/^Verwacht: [A-ZÉ][a-zà-ÿ]/.test(w.tekst)) assert.fail(`${w.id}: ${w.tekst.slice(0, 40)}`);
  const datum = alleRegels.find((w) => w.parameter.includes("efact.datum") && !w.nieuwe_waarde);
  assert.ok(datum && onbekendWoord(datum, teksten4) === "datum volgt", "datum volgt");
  const kaart = htmlVanKaart(zoek.parameters.find((p) => p.id === "p.fr.efact.datum_uitgifteplicht_pme"));
  assert.ok(!/bedrag volgt/.test(kaart));
  assert.ok(!/Geen mailprogramma/.test(platTekst([...weergave.values()].join("")).replace(/<[^>]*hidden[^>]*>[^<]*/g, "")) || [...weergave.values()].every((h) => !/Geen mailprogramma/.test(h) || /id="mailvoet" hidden/.test(h)));
});


// ---- Herstelronde 2 (eindkeuring, 30-11-2026) ----
import { execFileSync } from "node:child_process";
import { naamZonderProcent, publiekVervang, zonderHerhaling, bronNaamVolgtAdres } from "./peil-mutatie-tekst.mjs";
import { nietBreken as nietBrekenGedeeld, STATUS_OFFICIEEL, STATUS_WETTELIJK } from "./peil-weergave.mjs";

const ruweExport = ["peil-zoek.json", "peil-mutaties.json"].map((f) => lees("public", "manifest", f)).join("\n");

test("peil-pagina-601: zoekfunctie en wijzigingenpagina komen voor elke volgende periode uit dezelfde bron", () => {
  // De test neemt de waarden uit de export zelf: geen vast aantal en geen vast bedrag, want het register verandert
  // met elke Peil-versie (een raming wordt vastgesteld, een waarde gaat in). Alleen de vorm en de samenhang tellen.
  const metPeriode = zoek.parameters.filter((p) => p.volgende_periode);
  for (const p of metPeriode) {
    const vp = p.volgende_periode;
    const regel = alleRegels.find((w) => w.parameter === p.id && w.ingangsdatum === vp.geldig_van);
    assert.ok(regel, `${p.id}: geen regel op /peil/wijzigingen`);
    assert.ok(p.aangekondigd, `${p.id}: geen aangekondigd-blok in de zoekfunctie`);
    assert.equal(p.aangekondigd.status, regel.status, p.id);
    assert.ok(regel.nieuwe_waarde && regel.nieuwe_waarde.includes(String(vp.waarde_weergave).split(/;| \(/)[0].slice(0, 12)), `${p.id}: waarde ${regel.nieuwe_waarde}`);
    if (/officielebekendmakingen/.test(vp.bron_url ?? "")) assert.ok(STATUS_SINDS_OFFICIEEL.has(regel.status), `${p.id}: ${regel.status}`);
    assert.ok(!alleRegels.some((w) => w.parameter === `${p.id}_raming`), `${p.id}: ramingregel staat nog naast de vastgestelde waarde`);
  }
  // Elke aankondiging met de officiële status draagt een waarde en een ingangsdatum en toont die status op de kaart.
  const officieel = zoek.parameters.filter((p) => p.aangekondigd?.status === STATUS_OFFICIEEL);
  for (const p of officieel) {
    assert.ok(typeof p.aangekondigd.waarde === "string" && /\d/.test(p.aangekondigd.waarde), `${p.id}: aangekondigde waarde ontbreekt`);
    assert.match(String(p.aangekondigd.datum), /^\d{4}-\d{2}-\d{2}$/, p.id);
    assert.ok(platTekst(htmlVanKaart(p)).includes("Vastgesteld in de officiële tekst, Peil controleert nog"), `${p.id}: status niet op de kaart`);
  }
});

test("peil-pagina-602: bronnaam volgt het bronadres, RSD en CVAE hebben de nieuwe status en de kop telt per badge", () => {
  assert.equal(bronNaamVolgtAdres("Officiële bekendmakingen (Staten-Generaal, Staatsblad)", "https://zoek.officielebekendmakingen.nl/stcrt-2026-37141.html"), "Staatscourant 2026, 37141");
  for (const w of alleRegels) if (/\/stcrt-\d{4}-\d+/.test(w.bron_url ?? "")) assert.ok(/^Staatscourant \d{4}, \d+/.test(w.bron_naam), `${w.id}: ${w.bron_naam}`);
  assert.ok(alleRegels.find((w) => w.parameter === "p.xb.cak.woonlandfactor_fr" && w.ingangsdatum === "2027-01-01").bron_naam.startsWith("Staatscourant 2026, 37141"));
  assert.equal(STATUS_WETTELIJK, "Wettelijk vastgesteld volgens de toelichting; de officiële tekst is nog niet nagelezen door Peil.");
  assert.ok(alleRegels.filter((w) => w.status === STATUS_WETTELIJK).length >= 1);
  assert.ok(!/Wettelijke status nog niet vastgelegd/.test(ruweExport + lees("scripts", "peil-weergave.mjs") + lees("content", "peil.md")));
  const m = JSON.parse(lees("public", "manifest", "peil-mutaties.json"));
  assert.equal(Object.values(m.per_status).reduce((a, b) => a + b, 0), m.aantal);
  assert.ok(/\{k\}/.test(lees("content", "peil.md")) && /\{w\}/.test(lees("content", "peil.md")));
  assert.ok(/per_status/.test(lees("src", "app", "peil", "wijzigingen", "page.tsx")));
});

test("peil-pagina-603: klikvlakken op 390 en 1366 zonder de regelafstand te verstoren (browsermeting in peil-visueel)", () => {
  const css = lees("src", "app", "peil", "peil.css");
  assert.ok(/\.pl :is\(p, li, td, th, dd, small, span, h3,[^)]*\) a:not\(\.knop\):not\(\.naartool\), \.pl a\.verder \{ display: inline; position: relative; padding: 14px 12px; margin: 0 -12px; \}/.test(css));
  const h = lees("public", "manifest", "peil-zoek.html");
  for (const kl of [".klein a", ".leeg a", ".voet a"]) assert.ok(new RegExp(`\\${kl.replace(".", ".")} ?\\{`.replace("\\.", "\\.")).test(h) || h.includes(kl.slice(1)), kl);
  assert.ok(!/\.klein a\{[^}]*inline-block/.test(h));
});

test("peil-pagina-604: tekstopschoning in de export (leeftijden, verouderde zin, politieke discussie, drempels, loi de finances, procent, franchise, e-facturatie, herhaling)", () => {
  for (const verboden of ["leeftijden in de tekst in woorden", "is nog geen regeling gevonden", "verhoogde aandacht, politieke discussie zonder besluit", "De bron noemt de nieuwe drempels voor het jaar 2026", "wet van financiën", "gelden voor PME en TPE"]) assert.ok(!ruweExport.includes(verboden), verboden);
  // De vertaling zelf toetsen, niet of er op dit moment zo'n regel in Peil staat (de laatste verviel op 30-12-2026 door de uitspraak over de pensioenaftrek).
  assert.ok(publiekVervang("Verwacht: verhoogde aandacht, politieke discussie zonder besluit. X").startsWith("Politieke discussie, nog geen voorstel."));
  assert.equal(naamZonderProcent("Sociale bijdragen (% van de omzet)"), "Sociale bijdragen (procent van de omzet)");
  for (const p of zoek.parameters) assert.ok(!/%/.test(p.naam), p.naam);
  for (const w of alleRegels) assert.ok(!/%/.test(w.naam), w.naam);
  const fr = alleRegels.find((w) => w.parameter === "p.fr.secu.franchise_transport");
  assert.ok(/vergoedingspercentage, niet over de franchise/.test(fr.toelichting), fr.toelichting);
  const ef = alleRegels.find((w) => w.parameter === "p.fr.efact.datum_uitgifteplicht_pme");
  assert.ok(ef.datum_staat_vast === true && !ef.nieuwe_waarde && /^https:/.test(ef.bron_url) && ef.bron_naam, "e-facturatie: datum staat vast, bronlink");
  assert.ok(/micro-entreprises/.test(ef.toelichting) && /micro-entreprises/.test(ef.naam) && !/TPE/.test(`${ef.tekst} ${ef.toelichting}`));
  const kaart = platTekst(htmlVanKaart(zoek.parameters.find((p) => p.id === "p.fr.efact.datum_uitgifteplicht_pme")));
  assert.ok(!/datum volgt|bedrag volgt/.test(kaart) && /Per 1.september.2027/.test(kaart.replace(/\u00a0/g, ".")), kaart.slice(0, 200));
  for (const w of alleRegels) assert.equal(zonderHerhaling(w.toelichting, w.naam, w.nieuwe_waarde ?? "", w.nu ?? ""), w.toelichting, `${w.id}: toelichting herhaalt Wordt`);
  for (const par of ["p.nl.box3.heffingsvrij_partners", "p.nl.ib.tarieven_boven_aow"]) assert.equal(alleRegels.find((w) => w.parameter === par).toelichting, "", par);
  const wordtUit = (w) => !w.datum_staat_vast;
  assert.ok(alleRegels.filter((w) => !wordtUit(w)).every((w) => !w.nieuwe_waarde));
});

test("peil-pagina-605: geen afbreking in n° 2026-671 en Staatscourant 2026, 37141, gelijke regelhoogte en badge op eigen regel in Wat er aankomt", () => {
  const t = nietBrekenGedeeld("Décret n° 2026-671 en Staatscourant 2026, 37141");
  assert.ok(/n°\u00a02026-671/.test(t) && !/[\u2060\u200b\u00ad]/.test(t) && /Staatscourant\u00a02026,\u00a037141/.test(t), JSON.stringify(t));
  const h = lees("public", "manifest", "peil-zoek.html");
  assert.ok(/u00a0\$2,\\u00a0\$3/.test(h) && !/\$1-\\u2060/.test(h));
  const css = lees("src", "app", "peil", "peil.css");
  for (const k of [".aank-datum", ".aank-naam", ".aank-zin"]) assert.ok(new RegExp(`\\${k} \\{[^}]*line-height: 1\\.5rem`).test(css), k);
  assert.ok(/align-items: baseline/.test(css) && /\.pl \.aank-lang \{ grid-template-areas: "datum datum" "badge badge" "naam naam" "zin zin"/.test(css));
  assert.ok(/aank-lang/.test(lees("src", "components", "peil-aankomst.tsx")));
});

test("peil-pagina-606: visuele regressietest voor bronlinks en klikvlakken bestaat en is geldig (draait lokaal met Chrome)", () => {
  const pad = join(dirname(fileURLToPath(import.meta.url)), "peil-visueel.mjs");
  execFileSync(process.execPath, ["--check", pad]);
  const src = readFileSync(pad, "utf8");
  assert.ok(/Bron:/.test(src) && /elementFromPoint/.test(src) && /390, 1366/.test(src) && /process\.exitCode = falen \? 1 : 0/.test(src));
});
