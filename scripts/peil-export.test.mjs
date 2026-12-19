// Controleert de gegenereerde public/manifest/peil-zoek.json op uitsluitend openbare velden.
import { test } from "node:test";
import { heeftWerknotitie, toontAlleenBron } from "./peil-soort.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ontdubbelPerParameter, publiekeTekst, schoonOmschrijving, zegtOnveranderd } from "./peil-mutatie-tekst.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { openSinds, staatOpen, vandaagIso } from "../src/lib/controle.mjs";

const pad = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "manifest", "peil-zoek.json");
const tekst = readFileSync(pad, "utf8");
const data = JSON.parse(tekst);

const TOEGESTAAN = new Set([
  "id", "naam", "naam_fr", "waarde_weergave", "eenheid", "geldig_jaar", "geldig_van", "geldig_tot",
  "land", "bron_url", "bron_kenmerk", "verificatiedatum", "volgende_periode", "aangekondigd", "trefwoorden", "categorie", "tools",
  "status", "volgende_controle", "bron_naam", "bron_nagelopen", "bron_niet_gelezen",
]);

test("geen sleutels buiten de vaste lijst openbare velden", () => {
  assert.ok(data.parameters.length > 0);
  for (const p of data.parameters) {
    for (const k of Object.keys(p)) assert.ok(TOEGESTAAN.has(k), `${p.id}: onverwachte sleutel ${k}`);
    assert.ok(Array.isArray(p.tools), `${p.id}: tools ontbreekt`);
  }
});

test("elk tools-item heeft alleen naam en url (https)", () => {
  for (const p of data.parameters) {
    for (const t of p.tools) {
      assert.deepEqual(Object.keys(t).sort(), ["naam", "url"], p.id);
      assert.ok(t.naam && /^https:\/\//.test(t.url), `${p.id}: ${JSON.stringify(t)}`);
    }
  }
});

test("geen interne woorden in de uitvoer", () => {
  // "afwijkend boekjaar" staat letterlijk in de officiële regel over het régime simplifié; het interne veld "afwijkend" mag er niet in.
  assert.ok(!/afwijk/i.test(tekst.replace(/afwijkend boekjaar/gi, "")));
  assert.ok(!/gebruikt_in/i.test(tekst));
});

// ---- Tellerblok: public/manifest/peil-stand.json ----
const standPad = join(dirname(pad), "peil-stand.json");
const standTekst = readFileSync(standPad, "utf8");
const stand = JSON.parse(standTekst);
const STAND_STATUSSEN = ["vastgesteld", "te_verifieren", "raming", "vervallen"];

test("peil-stand.json draagt alleen tellingen, geen parameters of intern materiaal", () => {
  assert.deepEqual(Object.keys(stand).sort(), ["peildatum", "raming", "rekenregels_totaal", "rekenregels_vastgesteld", "te_verifieren", "totaal", "vastgesteld", "versie", "versiedatum", "vervallen"].sort());
  assert.ok(Number.isInteger(stand.rekenregels_vastgesteld) && stand.rekenregels_vastgesteld > 0 && stand.rekenregels_vastgesteld <= stand.rekenregels_totaal);
  for (const s of STAND_STATUSSEN) assert.ok(Number.isInteger(stand[s]) && stand[s] >= 0, s);
  assert.ok(Number.isInteger(stand.totaal) && stand.totaal > 0);
  assert.match(stand.versie, /^\d+\.\d+\.\d+$/);
  assert.match(stand.versiedatum, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(stand.peildatum, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(!/afwijk/i.test(standTekst));
  assert.ok(!/gebruikt_in/i.test(standTekst));
  assert.ok(!/"parameters"\s*:/.test(standTekst));
  assert.ok(!/"id"\s*:/.test(standTekst), "peil-stand.json mag geen losse parameter-id's bevatten");
});

test("peil-stand.json: totaal is de som van de vier statussen", () => {
  const som = STAND_STATUSSEN.reduce((n, s) => n + stand[s], 0);
  assert.equal(stand.totaal, som);
});

test("peil-stand.json: tellingen komen overeen met data/register.json, als die ernaast staat", () => {
  const registerPad = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "peil-nl-fr", "data", "register.json");
  if (!existsSync(registerPad)) return;
  const reg = JSON.parse(readFileSync(registerPad, "utf8"));
  assert.equal(stand.totaal, reg.parameters.length);
  for (const s of STAND_STATUSSEN) {
    assert.equal(stand[s], reg.parameters.filter((p) => p.status === s).length, s);
  }
  assert.equal(stand.versie, reg.meta.versie);
  assert.equal(stand.versiedatum, reg.meta.versiedatum);
  assert.equal(stand.peildatum, reg.meta.peildatum);
});

// ---- Toolkaarten: public/manifest/tools ----
import { readdirSync, existsSync } from "node:fs";

const toolsMap = join(dirname(pad), "tools");
const index = JSON.parse(readFileSync(join(toolsMap, "index.json"), "utf8"));
const kaarten = index.tools.map((t) => ({ t, k: JSON.parse(readFileSync(join(toolsMap, `${t.slug}.json`), "utf8")) }));
const kaartTekst = [...readdirSync(toolsMap)].map((f) => readFileSync(join(toolsMap, f), "utf8")).join("\n");

const KAART_SLEUTELS = ["slug", "naam", "url", "omschrijving", "stand", "versiedatum", "aantal_bedragen", "laatste_controle", "volgende_controle", "bedragen", "schattingen", "rekenstappen"].sort();
const BEDRAG_SLEUTELS = new Set(["id", "naam", "naam_fr", "waarde_weergave", "eenheid", "land", "bron_url", "bron_kenmerk", "bron_naam", "bron_rest", "bron_bijgewerkt", "instantie", "verificatiedatum", "verandert", "volgende_controle", "volgende_periode", "aangekondigd", "status"]);
const STAP_SLEUTELS = ["id", "naam_nl", "omschrijving", "volgorde", "bron_kenmerk", "status", "laatste_controle", "volgende_controle", "gebruikte_bedragen"];
// Alleen bij een stap die nog in controle is komen er een toelichting en een bron bij.
const STAP_SLEUTELS_IN_CONTROLE = new Set([...STAP_SLEUTELS, "toelichting", "bron_url"]);

test("toolkaarten: alleen de vaste openbare velden", () => {
  assert.ok(kaarten.length > 0);
  for (const { k } of kaarten) {
    assert.deepEqual(Object.keys(k).sort(), KAART_SLEUTELS, k.slug);
    for (const b of k.bedragen) for (const key of Object.keys(b)) assert.ok(BEDRAG_SLEUTELS.has(key), `${k.slug}: ${key}`);
    for (const s of k.rekenstappen) {
      assert.ok(["gecontroleerd", "nog in controle"].includes(s.status));
      for (const key of STAP_SLEUTELS) assert.ok(key in s, `${k.slug}: ${s.id} mist ${key}`);
      if (s.status === "gecontroleerd") assert.deepEqual(Object.keys(s).sort(), [...STAP_SLEUTELS].sort(), `${k.slug}: ${s.id}`);
      else for (const key of Object.keys(s)) assert.ok(STAP_SLEUTELS_IN_CONTROLE.has(key), `${k.slug}: ${s.id}: ${key}`);
      if ("toelichting" in s) {
        assert.equal(typeof s.toelichting, "string");
        assert.ok(s.toelichting.length > 0);
        assert.ok(s.bron_url === null || /^https:\/\//.test(s.bron_url), `${k.slug}: ${s.id} bron_url`);
      }
      const ids = new Set(k.bedragen.map((b) => b.id));
      for (const id of s.gebruikte_bedragen) assert.ok(ids.has(id), `${k.slug}: ${s.id} verwijst naar onbekend bedrag ${id}`);
    }
    assert.equal(k.aantal_bedragen, k.bedragen.length);
    assert.ok(/^https:\/\//.test(k.url));
  }
});

test("toolkaarten: elk bedrag en elke rekenstap toont laatste en volgende controle met reden", () => {
  const SOORTEN = ["controle", "bronbewaking", "zo_snel_mogelijk", "vervallen"];
  const controleer = (x, wat) => {
    const v = x.volgende_controle;
    assert.deepEqual(Object.keys(v).sort(), ["datum", "reden", "soort"], wat);
    assert.ok(SOORTEN.includes(v.soort), wat);
    assert.ok(typeof v.reden === "string" && v.reden.length > 0, wat);
    assert.ok(v.datum === null ? ["zo_snel_mogelijk", "vervallen"].includes(v.soort) : /^\d{4}-\d{2}-\d{2}$/.test(v.datum), wat);
  };
  for (const { k } of kaarten) {
    for (const b of k.bedragen) {
      controleer(b, `${k.slug}: ${b.id}`);
      assert.ok(typeof b.verandert === "string" && b.verandert.length > 0, `${k.slug}: ${b.id} verandert`);
      if (b.volgende_controle.datum) assert.ok(b.volgende_controle.datum > b.verificatiedatum, `${k.slug}: ${b.id} datum niet na de laatste controle`);
    }
    for (const s of k.rekenstappen) {
      controleer(s, `${k.slug}: ${s.id}`);
      assert.ok(s.laatste_controle === null || /^\d{4}-\d{2}-\d{2}$/.test(s.laatste_controle), `${k.slug}: ${s.id} laatste_controle`);
    }
  }
});

test("toolkaarten: geen interne velden en geen repo-namen", () => {
  assert.ok(!/"(afwijkend|gebruikt_in|waarde_in_tool|opmerkingen_intern|verificatie_door|locatie|repo)"\s*:/i.test(kaartTekst));
  const repos = new Set(["cafeclaude", "financieel-kompas-ai", "vastgoedtransactie", "plus-value-calculator", "if-mobiel", "energiebesparing-subsidie-en-fiscale-regelingen", "erfrecht-en-testament", "nlfr-ai-agent", "if-tools-api"]);
  const toolsPad = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "peil-nl-fr", "data", "tools.json");
  if (existsSync(toolsPad)) for (const t of JSON.parse(readFileSync(toolsPad, "utf8")).tools) repos.add(String(t.repo).toLowerCase());
  const waarden = [];
  (function loop(x) {
    if (typeof x === "string") waarden.push(x.toLowerCase());
    else if (Array.isArray(x)) x.forEach(loop);
    else if (x && typeof x === "object") Object.values(x).forEach(loop);
  })(kaarten.map(({ k }) => k).concat(index));
  // De slug is openbaar en mag toevallig gelijk zijn aan een repo-naam; het is de vaste permalink.
  const slugs = new Set(index.tools.map((t) => t.slug));
  for (const w of waarden) assert.ok(!repos.has(w) || slugs.has(w), `repo-naam in uitvoer: ${w}`);
  // Bronnen en toolnamen mogen een repo-achtige naam bevatten, maar nooit een vercel-adres van een privé-repo.
  assert.ok(!/antons-cockpit/i.test(kaartTekst));
});

test("toolkaarten: index klopt met de kaarten", () => {
  assert.equal(index.aantal, index.tools.length);
  for (const { t, k } of kaarten) {
    assert.equal(t.naam, k.naam);
    assert.equal(t.aantal_bedragen, k.bedragen.length);
    assert.equal(t.aantal_rekenstappen, k.rekenstappen.length);
    assert.equal(t.aantal_gecontroleerde_stappen, k.rekenstappen.filter((s) => s.status === "gecontroleerd").length);
  }
});

test("toolkaarten: kaartdata klopt met het register (peil-zoek.json en, indien aanwezig, register.json)", () => {
  const perId = new Map(data.parameters.map((p) => [p.id, p]));
  const vastgoed = kaarten.find(({ k }) => k.slug === "vastgoedtransacties-in-frankrijk")?.k;
  assert.ok(vastgoed && vastgoed.bedragen.length > 0);
  for (const b of vastgoed.bedragen) {
    const p = perId.get(b.id);
    assert.ok(p, `${b.id} staat niet in het register`);
    assert.ok(p.tools.some((t) => t.naam === vastgoed.naam), `${b.id} hoort volgens het register niet bij ${vastgoed.naam}`);
    for (const key of ["waarde_weergave", "eenheid", "bron_url", "bron_kenmerk", "verificatiedatum", "land"]) assert.equal(b[key], p[key], `${b.id}.${key}`);
    assert.equal(b.naam, p.naam);
  }
  // Elk register-bedrag dat deze tool gebruikt staat ook op de kaart.
  const opKaart = new Set(vastgoed.bedragen.map((b) => b.id));
  for (const p of data.parameters) if (p.tools.some((t) => t.naam === vastgoed.naam)) assert.ok(opKaart.has(p.id), `${p.id} ontbreekt op de kaart`);

  const registerPad = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "peil-nl-fr", "data", "register.json");
  if (existsSync(registerPad)) {
    const reg = JSON.parse(readFileSync(registerPad, "utf8")).parameters;
    for (const b of vastgoed.bedragen) {
      const r = reg.find((x) => x.id === b.id);
      assert.equal(r.status, "vastgesteld");
      assert.equal(publiekeTekst(r.waarde_weergave), b.waarde_weergave);
    }
  }
});

test("toolkaarten: een verstreken controlemoment verschijnt nooit als toekomst", () => {
  assert.equal(staatOpen("2026-12-15", "2026-12-14"), false);
  assert.equal(staatOpen("2026-12-15", "2026-12-15"), true);
  assert.equal(staatOpen(null, "2026-12-19"), false);
  assert.equal(openSinds(["2027-04-15", "2026-12-15", null, "2026-12-01"], "2026-12-19"), "2026-12-01");
  assert.equal(openSinds(["2027-04-15", null], "2026-12-19"), null);
  assert.equal(vandaagIso(new Date("2026-12-14T23:30:00Z")), "2026-12-15");
  // Beide pagina's tonen elk controlemoment via deze regel.
  const kaart = readFileSync(join(dirname(pad), "..", "..", "src", "app", "manifest", "tool", "[slug]", "page.tsx"), "utf8");
  for (const x of ["b.volgende_controle.datum", "s.volgende_controle.datum", "x.herziening"]) assert.ok(kaart.includes(`controleLabel(${x},`), x);
  for (const p of [["tool", "[slug]"], ["tools"]]) {
    const t = readFileSync(join(dirname(pad), "..", "..", "src", "app", "manifest", ...p, "page.tsx"), "utf8");
    assert.ok(/openSinds\(/.test(t) && !/\{k\.volgende_controle\?\.label/.test(t), p.join("/"));
  }
});

test("toolkaarten: volgende controle ligt na de stand en volgt het land", () => {
  for (const { k } of kaarten) {
    assert.ok(k.volgende_controle && k.volgende_controle.datum > k.stand, k.slug);
    const landen = new Set(k.bedragen.map((b) => b.land));
    if (landen.has("FR") && !landen.has("NL")) assert.match(k.volgende_controle.label, /april/, k.slug);
  }
});

test("een al vastgestelde volgende periode gaat mee: de woonlandfactor 2027 staat op de zoekpagina en op de kaart", () => {
  const zoek = data.parameters.find((p) => p.id === "p.xb.cak.woonlandfactor_fr");
  assert.ok(zoek, "woonlandfactor ontbreekt in peil-zoek.json");
  assert.ok(zoek.volgende_periode, "volgende_periode ontbreekt in peil-zoek.json");
  const kaart = kaarten.map(({ k }) => k).flatMap((k) => k.bedragen).find((b) => b.id === "p.xb.cak.woonlandfactor_fr");
  assert.ok(kaart && kaart.volgende_periode, "volgende_periode ontbreekt op de kaart");
  for (const v of [zoek.volgende_periode, kaart.volgende_periode]) {
    assert.ok(v.geldig_van > data.stand, "de volgende periode begint na de stand");
    assert.deepEqual(Object.keys(v).sort(), ["bron_kenmerk", "bron_url", "geldig_van", "verificatiedatum", "waarde_weergave"]);
    assert.match(v.bron_url, /^https:\/\//);
    assert.ok(v.waarde_weergave && v.waarde_weergave !== zoek.waarde_weergave);
  }
});

test("peil-zoek.json en tools/index.json dragen stand en versie van Peil (de Peil-run vergelijkt die)", () => {
  const index = JSON.parse(readFileSync(join(dirname(pad), "tools", "index.json"), "utf8"));
  for (const d of [data, index]) {
    assert.match(d.stand, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(d.versiedatum, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(d.versiedatum >= d.stand, "de uitgave is nooit ouder dan de stand van de bedragen");
    assert.match(d.versie, /^\d+\.\d+\.\d+$/);
  }
  assert.equal(data.versie, index.versie);
  assert.equal(data.stand, index.stand);
  assert.equal(data.versiedatum, index.versiedatum);
  for (const { k } of kaarten) assert.equal(k.versiedatum, index.versiedatum, k.slug);
});

test("toolkaarten: een rekenstap is alleen gecontroleerd als de regel vastgesteld is en de tool niet afwijkt", () => {
  const dataMap = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "peil-nl-fr", "data");
  if (!existsSync(join(dataMap, "rekenregels.json")) || !existsSync(join(dataMap, "tools.json"))) return;
  const regels = JSON.parse(readFileSync(join(dataMap, "rekenregels.json"), "utf8")).rekenregels;
  const tools = JSON.parse(readFileSync(join(dataMap, "tools.json"), "utf8")).tools;

  for (const { k } of kaarten) {
    const repos = tools.filter((t) => t.peil_slug === k.slug).map((t) => String(t.repo).toLowerCase());
    for (const s of k.rekenstappen) {
      const r = regels.find((x) => x.id === s.id);
      const wijkt = (r.gebruikt_in ?? []).some((g) => repos.includes(String(g.repo).toLowerCase()) && g.afwijkend === true);

      assert.equal(s.status, r.status === "vastgesteld" && !wijkt ? "gecontroleerd" : "nog in controle", `${k.slug}: ${s.id}`);
    }
  }
});

test("toolkaarten: schattingen staan apart, met toelichting, en nooit onder de gecontroleerde bedragen", () => {
  const SLEUTELS = ["bandbreedte", "herziening", "id", "naam", "naam_fr", "toelichting", "status", "volgende_controle"];
  const vastgoed = kaarten.find(({ k }) => k.slug === "vastgoedtransacties-in-frankrijk").k;
  assert.ok(Array.isArray(vastgoed.schattingen));
  const debours = vastgoed.schattingen.find((x) => x.id === "p.fr.notaris.debours_forfait");
  assert.ok(debours, "debours ontbreekt als schatting");
  assert.equal(debours.bandbreedte, "800 tot 1.500 euro");
  assert.ok(debours.toelichting.startsWith("Waarschijnlijke bandbreedte, geen officieel bedrag"));
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(debours.herziening));
  for (const { k } of kaarten) {
    const bedragIds = new Set(k.bedragen.map((b) => b.id));
    for (const x of k.schattingen) {
      for (const key of Object.keys(x)) assert.ok(SLEUTELS.includes(key), `${k.slug}: ${key}`);
      assert.ok(!bedragIds.has(x.id), `${k.slug}: ${x.id} staat ook bij de gecontroleerde bedragen`);
      assert.ok(x.toelichting.length > 0 && x.bandbreedte.length > 0);
    }
  }
});

test("index.json: wijzigingen is een lijst van hoogstens drie items met datum, versie en samenvatting", () => {
  assert.ok(Array.isArray(index.wijzigingen), "wijzigingen ontbreekt");
  assert.ok(index.wijzigingen.length <= 3);
  for (const w of index.wijzigingen) {
    assert.match(w.datum, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(w.versie && w.samenvatting);
  }
});

// ---- Status en volgende controle per waarde (lampjes groen, geel, oranje) ----
const STATUS_WAARDE = ["gecontroleerd", "raming", "rekenwijze nog in controle"];
const datumOfNull = (d) => d === null || /^\d{4}-\d{2}-\d{2}$/.test(d);

test("peil-zoek.json: elke vastgestelde waarde heeft een status (nooit raming) en een datum van de volgende controle", () => {
  for (const p of data.parameters) {
    assert.ok(["gecontroleerd", "rekenwijze nog in controle"].includes(p.status), `${p.id}: ${p.status}`);
    assert.ok("volgende_controle" in p && datumOfNull(p.volgende_controle), `${p.id}: volgende_controle`);
  }
});

test("peil-zoek.json: ramingen staan in een eigen lijst, met toelichting en status raming", () => {
  assert.ok(Array.isArray(data.ramingen));
  const vast = new Set(data.parameters.map((p) => p.id));
  for (const r of data.ramingen) {
    assert.equal(r.status, "raming");
    assert.ok(typeof r.toelichting === "string" && r.toelichting.length > 0, r.id);
    assert.ok(!vast.has(r.id), `${r.id} staat ook bij de vastgestelde waarden`);
    assert.ok(datumOfNull(r.volgende_controle), r.id);
  }
});

test("index.json: per tool de waarden met status en volgende controle, gelijk aan de toolkaart", () => {
  for (const t of index.tools) {
    assert.ok(Array.isArray(t.waarden), t.slug);
    for (const w of t.waarden) {
      assert.deepEqual(Object.keys(w).sort(), ["id", "naam", "status", "volgende_controle"], t.slug);
      assert.ok(STATUS_WAARDE.includes(w.status), `${t.slug}: ${w.id}`);
      assert.ok(datumOfNull(w.volgende_controle), `${t.slug}: ${w.id}`);
    }
    const k = kaarten.find(({ k }) => k.slug === t.slug).k;
    assert.equal(t.waarden.length, k.bedragen.length + k.schattingen.length, t.slug);
    for (const b of k.bedragen) assert.equal(t.waarden.find((w) => w.id === b.id).status, b.status, `${t.slug}: ${b.id}`);
  }
});

// ---- Vindplaats leesbaar: geen Franse datumtekst, documentnaam als linktekst, bronpagina-datum apart ----
import { bronVelden, normaliseerKenmerk } from "./peil-bron.mjs";

test("normaliseerKenmerk: vérifié en modifié worden Nederlandse tekst", () => {
  assert.equal(normaliseerKenmerk("F35794 (vérifié le 19 augustus 2026)"), "F35794 (bijgewerkt door de bron op 19 augustus 2026)");
  assert.equal(normaliseerKenmerk("F1 vérifié 01-06-2026"), "F1 bijgewerkt door de bron op 1 juni 2026");
  assert.equal(normaliseerKenmerk("F2 vérifié le 5 décembre 2025"), "F2 bijgewerkt door de bron op 5 december 2025");
  assert.equal(normaliseerKenmerk("q (modifié le 09-04-2026)"), "q (bijgewerkt door de bron op 9 april 2026)");
});

test("bronVelden: naam zonder datum, rest en bronpagina-datum", () => {
  const v = bronVelden("service-public.gouv.fr F35794 (vérifié le 19 augustus 2026), rubriek 'Enfant'; BOFiP BOI-ENR-DMTG-10-50-20 (versie 24-05-2023); art. 779 I CGI");
  assert.equal(v.naam, "service-public.gouv.fr F35794, rubriek 'Enfant'");
  assert.equal(v.bijgewerkt, "2026-08-19");
  assert.equal(v.rest, "BOFiP BOI-ENR-DMTG-10-50-20 (versie 24-05-2023); art. 779 I CGI");
  assert.equal(bronVelden("").naam, null);
});

test("geen Franse controletekst zichtbaar in peil-zoek.json en de toolkaarten", () => {
  const tekstenAlles = [tekst, ...readdirSync(join(dirname(pad), "tools")).map((f) => readFileSync(join(dirname(pad), "tools", f), "utf8"))].join("\n");
  assert.ok(!/vérifié|modifié|mis à jour/i.test(tekstenAlles));
});

test("aangekondigd: alleen omschrijving, datum, waarde en een https-bron", () => {
  for (const p of data.parameters.filter((x) => x.aangekondigd)) {
    const a = p.aangekondigd;
    const basis = ["bron", "datum", "omschrijving", "ongewijzigd", "status", "waarde", ...(a.datum_staat_vast ? ["datum_staat_vast"] : [])];
    assert.deepEqual(Object.keys(a).sort(), a.waarde ? [...basis, "definitief", "verwacht"].sort() : [...basis].sort(), p.id);
    assert.ok(a.waarde === null || typeof a.waarde === "string", p.id);
    assert.ok(typeof a.omschrijving === "string" && a.omschrijving.length > 0, p.id);
    assert.ok(a.bron === null || a.bron.startsWith("https://"), p.id);
  }
});

// ---- Open keuken: peil-mutaties.json, peil-waarschuwer.json, peil-open.json ----
const leesManifest = (n) => JSON.parse(readFileSync(join(dirname(pad), n), "utf8"));

test("peil-mutaties.json: alleen openbare velden, fasen a, b of c, geen vervangen regels", () => {
  const m = leesManifest("peil-mutaties.json");
  assert.ok(["ok", "geen_invoer"].includes(m.stand));
  assert.equal(m.aantal, m.wijzigingen.length);
  const toegestaan = new Set(["id", "parameter", "naam", "fase", "ingangsdatum", "tekst", "nu", "vorige_waarde", "nieuwe_waarde", "bron_naam", "bron_url", "bronsoort", "vastgelegd_op", "controles", "controleurs", "akkoord", "corrigeert", "verwacht", "volgens_register", "datum_staat_vast", "toelichting", "bron_label", "status"]);
  const vervangen = new Set(m.wijzigingen.map((w) => w.corrigeert).filter(Boolean));
  for (const w of m.wijzigingen) {
    for (const k of Object.keys(w)) assert.ok(toegestaan.has(k), `${w.id}: ${k}`);
    assert.ok(["a", "b", "c"].includes(w.fase), w.id);
    assert.ok(!vervangen.has(w.id), `${w.id} is gecorrigeerd en mag niet meer getoond worden`);
    for (const c of w.controles) assert.deepEqual(Object.keys(c).sort(), ["datum", "uitkomst"]);
    assert.ok(w.bron_url === null || /^https:\/\//.test(w.bron_url), w.id);
  }
});

test("peil-waarschuwer.json en peil-open.json: vaste vorm", () => {
  const w = leesManifest("peil-waarschuwer.json");
  assert.ok(["ok", "geen_invoer"].includes(w.stand));
  assert.ok(w.stand === "geen_invoer" ? w.aantal_raakt_bedrag === null : Number.isInteger(w.aantal_raakt_bedrag));
  const o = leesManifest("peil-open.json");
  assert.ok(Number.isInteger(o.tellers.bedragen) && o.tellers.bedragen > 0);
  assert.equal(o.tellers.per_land.FR + o.tellers.per_land.NL + o.tellers.per_land.XB, o.tellers.bedragen);
  assert.equal(o.tellers.bedragen, data.parameters.length);
  assert.ok(o.tellers.gecontroleerd <= o.tellers.bedragen);
  assert.ok(Number.isInteger(o.open.te_verifieren));
  // Afwijkingen alleen met een meetdatum van minder dan 8 dagen geleden, anders null (de kaart toont "wordt opnieuw gemeten").
  if (o.open.tool_wijkt_af === null) assert.equal(o.open.tool_wijkt_af_gemeten_op, null);
  else {
    assert.ok(Number.isInteger(o.open.tool_wijkt_af) && /^\d{4}-\d{2}-\d{2}$/.test(o.open.tool_wijkt_af_gemeten_op));
    const dagen = (Date.parse(new Date().toISOString().slice(0, 10)) - Date.parse(o.open.tool_wijkt_af_gemeten_op)) / 86400000;
    assert.ok(dagen >= 0 && dagen < 8, "meting ouder dan 8 dagen mag niet getoond worden");
  }
  assert.ok(!/"(opmerkingen_intern|gebruikt_in|locatie|repo)"/.test(JSON.stringify([w, o, leesManifest("peil-mutaties.json")])));
});

test("geen procesnotities van de redactie in de vindplaatsen die een bezoeker ziet", () => {
  const verboden = /DILA|LEGI_\d|\b403\b|proxyfout|onbereikbaar|JO-bestand|wijzigingsbestand|\bniet gelezen\b/i;
  for (const p of data.parameters) assert.ok(!verboden.test(p.bron_kenmerk ?? ""), `${p.id}: ${p.bron_kenmerk}`);
  for (const { k } of kaarten) {
    for (const b of k.bedragen) assert.ok(!verboden.test((b.bron_kenmerk ?? "") + (b.bron_rest ?? "")), `${k.slug}: ${b.id}`);
    for (const s of k.rekenstappen) assert.ok(!verboden.test(s.bron_kenmerk ?? ""), `${k.slug}: ${s.id}`);
  }
});


// ---- Mutatierapport voor bezoekers: geen interne taal, ontdubbeld, ongewijzigd apart ----
const TECHNISCH = /waarde_json|\bnull\b|\bfase\s+[abc]\b|\bm\.20\d{2}\.\d{3,4}\b|verificatie|akkoord|ijkmoment|titel van het artikel gelezen|secundaire bron/i;

test("schoonOmschrijving: echte teksten uit mutaties.json zonder interne taal", () => {
  assert.equal(
    schoonOmschrijving("Quelle revalorisation pour le Smic à compter du 1er décembre ?. Het gepubliceerde décret n° 2026-1082 verhoogt de SMIC per 1 december 2026 in het Franse vasteland tot 12,51 euro per uur; het maand- en jaarbedrag staan niet in de tekst, dus waarde_json blijft null."),
    "Het gepubliceerde décret n° 2026-1082 verhoogt de SMIC per 1 december 2026 in het Franse vasteland tot 12,51 euro per uur; het maand- en jaarbedrag staan niet in de tekst.",
  );
  assert.ok(!/Quelle/.test(schoonOmschrijving("Quelle revalorisation pour le Smic à compter du 1er décembre ?. Iets in het Nederlands.")));
  const aow = schoonOmschrijving("Correctie op m.2026.0037: de reeks liep tot en met 2031. AOW-leeftijd 67 jaar tot en met 2027. Fase b volgt met twee verificaties en akkoord.");
  assert.equal(aow, "AOW-leeftijd 67 jaar tot en met 2027.");
  const pensioen = schoonOmschrijving("PLF 2027 artikel 3 (regering): plafond van 4.439 naar 3.000 euro (titel van het artikel gelezen, tekst en ingangsjaar niet). Senaat wil schrappen.");
  assert.equal(pensioen, "PLF 2027 artikel 3 (regering): plafond van 4.439 naar 3.000 euro. Senaat wil schrappen.");
  assert.equal(schoonOmschrijving("Barème 2026 met 2,1 procent geïndexeerd (PLF 2027 art. 2; cijfers via secundaire bron, nog niet geverifieerd) (raming)"), "Barème 2026 met 2,1 procent geïndexeerd (raming)");
  assert.equal(schoonOmschrijving("Premies volgen in december; de sleuteltabel 2027 gaat uit van 36,23 procent (raming)"), "Premies volgen in december; de Sleuteltabel 2027, rekenhulp bij het Belastingplan gaat uit van 36,23 procent (raming)");
});

test("schoonOmschrijving: toelichting bij een correctie is een redactienotitie en valt weg", () => {
  const uit = schoonOmschrijving("Verwacht: halfjaarlijkse aanpassing per 1 januari 2027; bedrag nog niet gepubliceerd (raming). Toelichting bij de correctie: svb.nl is geen vaststellende tekst, dus de bron blijft secundair en deze regel blijft een verwachting.");
  assert.ok(!/toelichting bij de correctie|blijft een verwachting/i.test(uit), uit);
  assert.match(uit, /halfjaarlijkse aanpassing/);
});

test("zegtOnveranderd: alleen regels die zelf zeggen dat niets verandert", () => {
  assert.equal(zegtOnveranderd("Tarief blijft 36 procent in 2027 (raming)"), true);
  assert.equal(zegtOnveranderd("Grens blijft 78.426 euro"), true);
  assert.equal(zegtOnveranderd("Schijfgrens naar 162.795 euro, tarieven ongewijzigd"), false);
  assert.equal(zegtOnveranderd("Woningtarief van 8 naar 7 procent; 2 procent ongewijzigd"), false);
  assert.equal(zegtOnveranderd("de gunstregeling geldt alleen nog als premies in geld worden betaald; de bedragen wijzigen niet"), true);
  assert.equal(zegtOnveranderd("het PLF verlengt 790 A bis niet"), false);
  assert.equal(zegtOnveranderd("Naar 400 euro", "400 euro", "400 euro"), true);
  assert.equal(zegtOnveranderd("de grenzen veranderen niet"), true);
});

test("ontdubbelPerParameter: een regel zonder datum valt weg naast een regel met datum", () => {
  const l = [
    { id: "a", parameter: "p.x", ingangsdatum: "2027-01-01" },
    { id: "b", parameter: "p.x", ingangsdatum: null },
    { id: "c", parameter: "p.y", ingangsdatum: null },
  ];
  assert.deepEqual(ontdubbelPerParameter(l).map((m) => m.id), ["a", "c"]);
});

const MUTATIES_BRON = "/home/claude/peil-nl-fr/data/mutaties.json";
test("mutaties.json van Peil (als aanwezig): geen interne termen na het opschonen, geen dubbele parameter zonder datum", { skip: !existsSync(process.env.PEIL_MUTATIES ?? MUTATIES_BRON) }, () => {
  const regels = JSON.parse(readFileSync(process.env.PEIL_MUTATIES ?? MUTATIES_BRON, "utf8")).mutaties;
  assert.ok(regels.length > 10);
  for (const r of regels) {
    const t = schoonOmschrijving(r.omschrijving);
    assert.ok(!TECHNISCH.test(t), `${r.id}: ${t}`);
    assert.ok(!/\?\.(\s|$)/.test(t), `${r.id}: Franse kop met punt: ${t}`);
  }
});

test("peil-mutaties.json: schone teksten, ontdubbeld en ongewijzigd apart", () => {
  const m = leesManifest("peil-mutaties.json");
  for (const w of [...m.wijzigingen, ...(m.bevestigd_ongewijzigd ?? [])]) assert.ok(!TECHNISCH.test(w.tekst), `${w.id}: ${w.tekst}`);
  const metDatum = new Set(m.wijzigingen.filter((w) => w.ingangsdatum).map((w) => w.parameter));
  for (const w of m.wijzigingen) assert.ok(w.ingangsdatum || !metDatum.has(w.parameter), `${w.id} dubbel op parameter`);
  assert.equal(m.aantal, m.wijzigingen.length);
  assert.equal(m.aantal_bevestigd_ongewijzigd, m.bevestigd_ongewijzigd.length);
  assert.equal(m.per_fase.a + m.per_fase.b + m.per_fase.c, m.aantal);
  for (const w of m.wijzigingen) assert.ok(!zegtOnveranderd(w.tekst, w.nieuwe_waarde), `${w.id} zegt zelf dat niets verandert: ${w.tekst}`);
});

test("peil-open.json: afwijkingen apart, signalen en bewakingsstatus met feiten", () => {
  const o = leesManifest("peil-open.json");
  if (o.afwijkingen) {
    assert.ok(Number.isInteger(o.afwijkingen.aantoonbaar) && Number.isInteger(o.afwijkingen.niet_te_meten) && Number.isInteger(o.afwijkingen.opgelost));
    assert.equal(o.afwijkingen.lijst.length, o.afwijkingen.aantoonbaar);
  }
  assert.ok(o.bewaking.status && "bronwacht_run" in o.bewaking.status && "bewaking_run" in o.bewaking.status && "bewaking_fouten" in o.bewaking.status);
  assert.ok(Array.isArray(o.bronnen.lijst) && o.bronnen.lijst.length > 0);
  assert.ok(Array.isArray(o.tools.lijst));
});

test("zoekkaart: vastgestelde aankondigingen dragen hun waarde (eigen risico 400 euro, SMIC 12,51 euro)", () => {
  // Geen vast bedrag: het register verandert per Peil-versie (eigen risico 2027, SMIC na een fase c). Wel de vorm:
  // een aankondiging met de status Vastgesteld (definitief) heeft een waarde met getal en een ingangsdatum na de stand.
  const vastgesteld = data.parameters.filter((p) => p.aangekondigd?.definitief === true);
  for (const p of vastgesteld) {
    const a = p.aangekondigd;
    assert.equal(a.status, "Vastgesteld", p.id);
    assert.ok(typeof a.waarde === "string" && /\d/.test(a.waarde), `${p.id}: waarde ontbreekt`);
    assert.match(String(a.datum), /^\d{4}-\d{2}-\d{2}$/, p.id);
    assert.ok(String(a.datum) > data.stand, `${p.id}: ingangsdatum ${a.datum} ligt niet na de stand ${data.stand}`);
  }
  // Een aangekondigde SMIC of eigen risico, als die er is, noemt een bedrag in euro.
  for (const id of ["p.nl.zorg.eigen_risico", "p.fr.sociaal.smic"]) {
    const a = data.parameters.find((p) => p.id === id)?.aangekondigd;
    if (a?.waarde) assert.match(a.waarde, /\d[\d.,]* euro/, id);
  }
});

test("peil-waarschuwer.json: dagen_gelezen aanwezig voor het label", () => {
  const w = leesManifest("peil-waarschuwer.json");
  if (w.stand === "ok" && w.bron === "waarschuwer") assert.ok(Number.isInteger(w.dagen_gelezen) && w.dagen_gelezen >= 1);
});

// ---- Wervingspagina: public/manifest/peil-werving.json ----
const werving = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "public", "manifest", "peil-werving.json"), "utf8"));
const pstand = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "public", "manifest", "peil-stand.json"), "utf8"));

test("werving: tellingen kloppen met peil-stand.json en de noemer laat vervallen waarden weg", () => {
  assert.equal(werving.stand, "ok");
  assert.equal(werving.parameters.totaal, pstand.totaal);
  assert.equal(werving.parameters.vastgesteld, pstand.vastgesteld);
  assert.equal(werving.parameters.noemer, pstand.totaal - pstand.vervallen);
  assert.equal(werving.parameters.aangekondigd, pstand.raming);
  assert.equal(werving.parameters.in_controle, pstand.te_verifieren);
  assert.equal(werving.grondslagen.totaal, pstand.rekenregels_totaal);
  assert.equal(werving.grondslagen.vastgesteld, pstand.rekenregels_vastgesteld);
  assert.equal(werving.vastgesteld, werving.parameters.vastgesteld + werving.grondslagen.vastgesteld);
  assert.equal(werving.totaal, werving.parameters.noemer + werving.grondslagen.noemer);
  assert.equal(werving.parameters.percentage, Math.round((werving.parameters.vastgesteld / werving.parameters.noemer) * 100));
});

test("werving: de domeinen tellen op tot de noemers", () => {
  assert.ok(werving.domeinen.length > 0);
  assert.equal(werving.domeinen.reduce((n, d) => n + d.parameters, 0), werving.parameters.noemer);
  assert.equal(werving.domeinen.reduce((n, d) => n + d.grondslagen, 0), werving.grondslagen.noemer);
});

test("werving: hoogstens vier wijzigingskaarten, alleen fase b of c of een aangewezen fase a-regel", () => {
  assert.ok(werving.wijzigingen.length <= 4);
  const mut = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "public", "manifest", "peil-mutaties.json"), "utf8")).wijzigingen;
  for (const k of werving.wijzigingen) {
    const m = mut.find((x) => x.id === k.id);
    assert.ok(m, `${k.id} staat niet in het mutatierapport`);
    assert.equal(m.bronsoort, "primair");
    assert.ok(["b", "c"].includes(m.fase) || ["m.2026.0176", "m.2026.0178"].includes(k.id), `${k.id}: fase ${m.fase}`);
    assert.ok(k.ingangsdatum >= werving.peildatum);
    assert.ok(!(k.status === "twee_controleurs" && m.controleurs < 2));
  }
});

test("werving: geen interne velden", () => {
  const TOEGESTAAN = new Set(["stand", "versie", "peildatum", "laatste_bronwacht", "bronwacht_nachtelijk", "parameters", "grondslagen", "totaal", "vastgesteld", "vastgesteld_met_bron", "bron_percentage", "bronpaginas", "wetsartikelen", "wetteksten", "controleurs", "tools", "wijzigingen_gevolgd", "domeinen", "wijzigingen"]);
  for (const k of Object.keys(werving)) assert.ok(TOEGESTAAN.has(k), k);
  assert.ok(!/repo|token|gebruikt_in|opmerkingen_intern/.test(JSON.stringify(werving)));
});

// ---- Controleurs: tellen per verschillend model-id, niet per rol ----
import { modelId, aantalControleurs, VEREIST_AANTAL_CONTROLEURS } from "./peil-controleurs.mjs";
const bev = (door) => ({ door, uitkomst: "bevestigd" });

test("controleurs: het model-id wordt uit beide notaties gehaald", () => {
  assert.equal(modelId("claude-opus-5-5 (regisseur)"), "claude-opus-5-5");
  assert.equal(modelId("auditor-2 (claude-opus-5-5)"), "claude-opus-5-5");
  assert.equal(modelId("controleur (claude-fable-5-2)"), "claude-fable-5-2");
});

test("controleurs: twee rollen met hetzelfde model-id tellen als één controleur (m.2026.0055)", () => {
  const mut = JSON.parse(readFileSync(join(dirname(pad), "peil-mutaties.json"), "utf8")).wijzigingen;
  const m55 = mut.find((x) => x.id === "m.2026.0055");
  assert.equal(aantalControleurs([bev("claude-opus-5-5 (regisseur)"), bev("claude-opus-5-5 (onafhankelijke keurder)")]), 1);
  assert.equal(m55.controleurs, 1);
  assert.equal(m55.controles.length, 2);
  assert.equal(m55.status, "Vastgesteld");
  const kaart = werving.wijzigingen.find((k) => k.id === "m.2026.0055");
  assert.ok(kaart);
  // Eén AI-controle en het akkoord van de beheerder: een eigen status (herstelronde 2, 1-12-2026), nooit "door twee controles bevestigd".
  assert.equal(kaart.status, "een_controle_akkoord");
});

test("controleurs: twee verschillende model-id's tellen als twee; een akkoord of afwijking telt niet", () => {
  assert.equal(aantalControleurs([bev("claude-opus-5-5 (regisseur)"), bev("auditor-1 (claude-sonnet-5-5)")]), 2);
  assert.equal(aantalControleurs([bev("claude-opus-5-5 (regisseur)"), { door: "claude-sonnet-5-5 (x)", uitkomst: "afwijkend" }]), 1);
  assert.equal(aantalControleurs([]), 0);
  assert.equal(VEREIST_AANTAL_CONTROLEURS, 2);
  assert.equal(werving.controleurs, VEREIST_AANTAL_CONTROLEURS);
});

test("werving: kaarten met twee_controleurs hebben echt twee model-id's; het régime simplifié is een gewone kaart of valt weg zonder iets te verdringen", () => {
  const mut = JSON.parse(readFileSync(join(dirname(pad), "peil-mutaties.json"), "utf8")).wijzigingen;
  for (const k of werving.wijzigingen) if (k.status === "twee_controleurs") assert.ok(mut.find((x) => x.id === k.id).controleurs >= 2, k.id);
  assert.ok(mut.some((x) => x.parameter === "p.fr.tva.regime_drempels"), "de gecorrigeerde regel staat in het mutatierapport");
  assert.ok(werving.wijzigingen.length <= 4);
});

test("werving: in controle is gesplitst en de delen tellen op", () => {
  for (const m of [werving.parameters, werving.grondslagen]) assert.equal(m.bron_gezocht + m.marktprijs, m.in_controle);
  assert.equal(typeof werving.bronwacht_nachtelijk, "boolean");
});

test("werving: een door Peil ingevoerde waarde (fase c) staat bovenaan met de juiste status", () => {
  const smic = werving.wijzigingen.find((k) => k.id === "m.2026.0177");
  assert.ok(smic, "SMIC (fase c) ontbreekt");
  assert.equal(werving.wijzigingen[0].id, "m.2026.0177");
  assert.equal(smic.status, "doorgevoerd_twee");
  assert.equal(smic.oud, "12,31 euro bruto per uur");
  assert.equal(smic.nieuw, "12,51 euro bruto per uur");
  assert.ok(werving.wijzigingen.length <= 4);
});

// ---- Pagina /peil: public/manifest/peil-pagina.json ----
const ppad = join(dirname(pad), "peil-pagina.json");
const ppag = JSON.parse(readFileSync(ppad, "utf8"));

test("pagina: dezelfde vastgestelde waarden als de zoekfunctie, elk met een domein, alleen openbare velden", () => {
  assert.equal(ppag.stand, "ok");
  assert.deepEqual(ppag.parameters.map((p) => p.id), data.parameters.map((p) => p.id));
  const mag = new Set(["id", "domein", "land", "soort", "naam", "waarde", "bron", "url", "vastgesteld", "nagelopen", "controle", "woorden"]);
  const domeinen = new Set(werving.domeinen.map((d) => d.id));
  for (const [i, p] of ppag.parameters.entries()) {
    for (const k of Object.keys(p)) assert.ok(mag.has(k), `${p.id}: ${k}`);
    assert.ok(domeinen.has(p.domein), `${p.id}: domein ${p.domein}`);
    assert.equal(p.waarde, toontAlleenBron(p.id, data.parameters[i].waarde_weergave) ? "" : data.parameters[i].waarde_weergave);
    assert.ok(!heeftWerknotitie(`${p.naam} ${p.waarde} ${p.bron}`), `${p.id}: werknotitie in openbare tekst`);
    assert.equal(p.vastgesteld, data.parameters[i].verificatiedatum);
  }
  assert.ok(!/gebruikt_in|opmerkingen_intern|token/.test(readFileSync(ppad, "utf8")));
});

test("pagina: elke waarde en grondslag heeft één land en een geldige soort; grondslagen tonen geen rekenwijze", () => {
  for (const p of ppag.parameters) { assert.ok(["FR", "NL", "XB"].includes(p.land), p.id); assert.ok(["T", "R", "G"].includes(p.soort), `${p.id}: soort ${p.soort}`); }
  assert.equal(ppag.grondslagen.length, werving.grondslagen.vastgesteld);
  const domeinen = new Set(werving.domeinen.map((d) => d.id));
  for (const g of ppag.grondslagen) {
    assert.deepEqual(Object.keys(g), ["id", "domein", "land", "naam", "bron", "url", "vastgesteld", "woorden"]);
    assert.ok(domeinen.has(g.domein) && g.bron && g.naam, g.id);
    assert.ok(!heeftWerknotitie(`${g.naam} ${g.bron}`), g.id);
    assert.ok(!/LEGIARTI|BWBR|[rp]\.(fr|nl|xb)\./.test(`${g.naam} ${g.bron}`), `${g.id}: ${g.naam} | ${g.bron}`);
  }
  assert.equal(ppag.parameters.length + ppag.grondslagen.length, werving.vastgesteld);
});

test("pagina: een wijziging toont alleen een echt ander bedrag dat letterlijk in het mutatierapport staat", () => {
  const mut = JSON.parse(readFileSync(join(dirname(pad), "peil-mutaties.json"), "utf8")).wijzigingen;
  for (const w of ppag.wijzigingen) {
    const m = mut.find((x) => x.id === w.id);
    assert.ok(m && ["b", "c"].includes(m.fase) && m.bronsoort === "primair", w.id);
    assert.notEqual(w.oud, w.nieuw);
    assert.ok(String(m.vorige_waarde ?? m.nu).includes(w.oud) && String(m.nieuwe_waarde).includes(w.nieuw), w.id);
  }
  // Btw overzee verandert niet van bedrag en heeft meer dan één tarief: nooit op de pagina.
  assert.ok(!ppag.wijzigingen.some((w) => w.parameter === "p.fr.tva.tarief_dom"));
});

test("openbare bestanden: nergens een werknotitie of intern kenmerk", () => {
  const map = new URL("../public/manifest/", import.meta.url);
  for (const naam of ["peil-pagina.json", "peil-mutaties.json", "peil-zoek.json"]) {
    const fouten = [];
    const loop = (o, pad) => {
      if (typeof o === "string") { if ((/keurder|vermoedelijk een drukfout|zie de opmerking|niet in dit register/i.test(o) || (/\s/.test(o) && /\b[pr]\.(?:fr|nl|xb)\.[a-z]/.test(o)))) fouten.push(pad); }
      else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) loop(v, `${pad}.${k}`);
    };
    loop(JSON.parse(readFileSync(new URL(naam, map), "utf8")), naam);
    assert.deepEqual(fouten, []);
  }
  const d = JSON.parse(readFileSync(new URL("peil-pagina.json", map), "utf8"));
  for (const p of d.parameters) assert.ok(!/BWBR|LEGIARTI|JORFTEXT/.test(p.bron ?? ""), p.id);
});
