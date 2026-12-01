// Tests van de tweede en laatste herstelronde van /peil, /peil/wijzigingen en /hoe-wij-werken (1-12-2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { nachtelijkGeslaagd, bronwachtInfo, zonderOnzichtbaar } from "./peil-bronwacht.mjs";
import { nietBreken } from "./peil-weergave.mjs";

const wortel = join(dirname(fileURLToPath(import.meta.url)), "..");
const lees = (...p) => readFileSync(join(wortel, ...p), "utf8");
const run = (datum, event = "schedule", gelukt = true) => ({ datum, event, gelukt });

test("herstel2-01: elke nacht alleen na drie geslaagde geplande runs op rij, de laatste hooguit 2 dagen oud; handmatige runs tellen niet", () => {
  const drie = [run("2026-11-29"), run("2026-11-30"), run("2026-12-01")];
  assert.equal(nachtelijkGeslaagd(drie, "2026-12-01"), true);
  assert.equal(nachtelijkGeslaagd(drie, "2026-12-03"), true);
  assert.equal(nachtelijkGeslaagd(drie, "2026-12-04"), false, "laatste run meer dan 2 dagen oud");
  assert.equal(nachtelijkGeslaagd(drie.slice(1), "2026-12-01"), false, "maar twee runs");
  assert.equal(nachtelijkGeslaagd([run("2026-11-29"), run("2026-11-30", "schedule", false), run("2026-12-01")], "2026-12-01"), false, "een mislukte run");
  assert.equal(nachtelijkGeslaagd([run("2026-11-28"), run("2026-11-30"), run("2026-12-01")], "2026-12-01"), false, "een dag overgeslagen");
  assert.equal(nachtelijkGeslaagd([run("2026-11-29"), run("2026-11-30", "workflow_dispatch"), run("2026-12-01")], "2026-12-01"), false, "handmatig telt niet mee");
  assert.equal(nachtelijkGeslaagd([...drie, run("2026-12-01", "workflow_dispatch", false)], "2026-12-01"), true, "een handmatige run ernaast verstoort niets");
  assert.equal(nachtelijkGeslaagd(undefined, "2026-12-01"), false);
  assert.equal(nachtelijkGeslaagd(drie, undefined), false);
});

test("herstel2-02: bronwachtinfo geeft de dag van de laatste lezing of een korte reden, anders niets", () => {
  const bronnen = {
    "https://a": { toestand: "ok", laatst_gelezen: "2026-12-01T04:45:18.392Z", parameters: ["p.a"] },
    "https://b": { toestand: "niet_leesbaar", reden: "Légifrance en EUR-Lex weigeren automatische toegang", parameters: ["p.b"] },
    "https://c": { toestand: "onbereikbaar", reden: "HTTP 403", parameters: ["p.c"] },
    "https://d": { toestand: "niet_leesbaar", reden: "rekenblad (xlsx)", parameters: ["p.d"] },
  };
  assert.deepEqual(bronwachtInfo(bronnen, "https://a", "p.a"), { nagelopen: "2026-12-01", reden: null });
  assert.equal(bronwachtInfo(bronnen, "https://b", "p.b").reden, "Légifrance staat automatisch lezen niet toe");
  assert.equal(bronwachtInfo(bronnen, "https://c", "p.c").reden, "de bronpagina was niet bereikbaar");
  assert.equal(bronwachtInfo(bronnen, "https://d", "p.d").reden, "de pagina is niet als tekst te lezen");
  assert.equal(bronwachtInfo(bronnen, "https://verhuisd", "p.a").nagelopen, "2026-12-01", "gevonden via de lijst parameters");
  assert.deepEqual(bronwachtInfo(bronnen, "https://x", "p.onbekend"), { nagelopen: null, reden: null });
  assert.deepEqual(bronwachtInfo(null, "https://a", "p.a"), { nagelopen: null, reden: null });
});

test("herstel2-03: geen onzichtbare tekens in de bronweergave en niet in n° 2026-1082", () => {
  assert.equal(zonderOnzichtbaar("n° 2026​-⁠1082­"), "n° 2026-1082");
  assert.ok(!/[­​-‏⁠﻿]/.test(nietBreken("Décret n° 2026-1082 van 25 november 2026")));
  for (const f of readdirSync(join(wortel, "public", "manifest")).filter((x) => x.endsWith(".json"))) assert.ok(!/[­​-‏⁠﻿]/.test(lees("public", "manifest", f)), f);
});

test("herstel2-04: teksten van /peil en /peil/wijzigingen: AI-controles, vastgesteld, bronwachttegel, overclaims", () => {
  const c = lees("content", "peil.md");
  const waarden = c.split("\n").map((r) => r.replace(/^\s*(?:-\s*)?[A-Za-z_]+:\s*/, "").replace(/\{controleurs\}/g, "")).join("\n");
  assert.ok(!/controleur/i.test(waarden), "het woord controleur staat niet meer in de zichtbare tekst");
  assert.ok(c.includes("Vastgesteld: de wijziging is definitief en door twee AI-controles bevestigd, of door de beheerder goedgekeurd."));
  assert.ok(c.includes('titel: "Twee AI-controles voordat Peil zelf een waarde aanpast"'));
  assert.ok(c.includes("Een waarde die Peil zelf bijwerkt, wordt eerst door een programma woord voor woord tegen de officiële tekst gecontroleerd."));
  assert.ok(c.includes("De bronwacht haalt de {bronpaginas} bronpagina’s op en vergelijkt wat leesbaar is met de vorige stand. Daarnaast controleert hij via Légifrance of {wetsartikelen} Franse wetsartikelen nog gelden."));
  assert.ok(c.includes("zodra de officiële tekst er is, meestal vóór de ingangsdatum") && !c.includes("ruim vóór de ingangsdatum"));
  assert.ok(c.includes("Vastgesteld, één AI-controle en goedgekeurd door de beheerder"));
  assert.ok(c.includes("Taxe foncière") || c.includes("taxe foncière"));
  assert.ok(c.includes("Het tarief van de taxe foncière verschilt per gemeente. Uw bedrag staat op uw aanslag en in uw persoonlijke omgeving op impots.gouv.fr. Peil toont de landelijke grondslagen."));
  // De regelmatig-varianten bestaan naast de nachtelijke.
  assert.ok(/descriptionRegelmatig:/.test(c) && /tekstRegelmatig:/.test(c) && /titelRegelmatig:/.test(c));
});

test("herstel2-05: /hoe-wij-werken zegt dagelijks of elke nacht alleen via de voorwaarde, en claimt niet meer dan vaststaat", () => {
  const h = lees("content", "hoe-wij-werken.md");
  assert.ok(!/dagelijks|elke nacht/.test(h.replace(/bronwacht:\n  nacht: "elke nacht"/, "")), "geen vaste bewering over nachtelijk lezen");
  assert.ok(h.includes("{bronwacht}") && h.includes('regelmatig: "regelmatig"'));
  assert.ok(h.includes("Elke vastgestelde parameter en grondslag heeft een officiële bron en de datum van de laatste controle."));
  assert.ok(!h.includes("de datum van de volgende"));
  assert.ok(!/Alle financiële parameters en berekeningsgrondslagen in onze tools/.test(h), "samenvatting: alleen vastgestelde parameters");
  const p = lees("src", "app", "hoe-wij-werken", "page.tsx");
  assert.ok(/bronwacht_nachtelijk === true/.test(p));
});

test("herstel2-06: zoekkaart toont twee datums, één statuslabel en geen (verwacht) of (voorlopig); publicité foncière staat lager", () => {
  const h = lees("public", "manifest", "peil-zoek.html");
  assert.ok(h.includes("Waarde vastgesteld op") && h.includes("Bron laatst nagelopen op") && h.includes("Bron nog niet nagelopen: "));
  assert.ok(!/' \(verwacht\)'/.test(h) && /\(voorlopig\)/.test(h) && h.includes("Aangekondigd, nog niet definitief"));
  assert.ok(h.includes("publicite fonciere") && h.includes("best+=20"));
});

test("herstel2-07: na zoeken direct scrollen met offset onder de vaste kop; taxe foncière-leeswijzer uit content", () => {
  const b = lees("src", "components", "peil-zoek-blok.tsx");
  assert.ok(/behavior: "auto"/.test(b) && !/smooth/.test(b));
  assert.ok(/querySelector\("header"\)/.test(b));
  assert.ok(/leeswijzer/.test(b) && /normalize\("NFD"\)/.test(b));
});

test("herstel2-08: /peil/wijzigingen: legenda inklapbaar en dicht, Was en nu bij een ingegane wijziging, tekst minstens 16 pixels", () => {
  const p = lees("src", "app", "peil", "wijzigingen", "page.tsx");
  assert.ok(/<details className="legenda">/.test(p) && !/<details[^>]*\bopen\b/.test(p));
  const m = lees("src", "components", "peil-mutatie.tsx");
  assert.ok(/m\.fase === "c"/.test(m) && /t\.was/.test(m) && /t\.nuKlein/.test(m));
  const css = lees("src", "app", "peil", "peil.css");
  const blok = css.slice(css.indexOf("/* Pagina /peil/wijzigingen"));
  assert.ok(/max\(1rem, 16px\)/.test(blok));
  assert.ok(!/font-size: 0\.\d+rem/.test(blok));
});
