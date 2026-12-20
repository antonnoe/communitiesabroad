import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import matter from "gray-matter";
import { kiesWijziging, leesGetal, leesOpbouw, maakVolg, opbouw, staatscourant } from "../src/lib/peil-volg.mjs";

// Vaste voorbeeldgegevens: deze test mag nooit afhangen van de dagelijkse uitgave, want hij draait vóór elke build.
const P = "p.x", O = "p.o";
const wat = { parameter: P, opbouwParameter: O };
const bron = () => ({
  wijzigingen: [
    { id: "m.1", parameter: P, ingangsdatum: "2027-01-01", oud: "1.662,16", nieuw: "1.697,79" },
    { id: "m.2", parameter: P, ingangsdatum: "2027-07-01", oud: "1.697,79", nieuw: "1.710,00" },
    { id: "m.3", parameter: "p.anders", ingangsdatum: "2027-01-01", oud: "385", nieuw: "400" },
  ],
  parameters: [{ id: P, waarde: "x", bron: "Mededeling SZW", url: "https://zoek.officielebekendmakingen.nl/stcrt-2026-20221.html" }, { id: O, waarde: "2 procent korting voor elk jaar dat iemand niet verzekerd was.", bron: null, url: null }],
  mutaties: [{ id: "m.1", bron_naam: "Staatscourant 2026, 43045, Mededeling SZW", bron_url: "https://zoek.officielebekendmakingen.nl/stcrt-2026-43045.html" }, { id: "m.2", bron_naam: "Staatscourant 2027, 1", bron_url: "https://zoek.officielebekendmakingen.nl/stcrt-2027-1.html" }],
});

test("volg: eerstvolgende wijziging vóór de ingangsdatum, de laatste erna", () => {
  const w = bron().wijzigingen;
  assert.equal(kiesWijziging(w, P, "2026-12-20").id, "m.1");
  assert.equal(kiesWijziging(w, P, "2026-12-31").id, "m.1");
  assert.equal(kiesWijziging(w, P, "2027-01-01").id, "m.2");
  assert.equal(kiesWijziging(w.slice(0, 1), P, "2027-01-01").id, "m.1");
  assert.equal(kiesWijziging(w, "p.weg", "2026-12-20"), null);
});

test("volg: bedragen, bronnen en overgang op de ingangsdatum", () => {
  const b = bron(); b.wijzigingen = b.wijzigingen.slice(0, 1);
  const v = maakVolg(b, wat, "2026-12-31");
  assert.deepEqual([v.oud, v.nieuw, v.komt, v.procent, v.jaren], [1662.16, 1697.79, true, 2, 50]);
  assert.deepEqual(v.bronOud, { naam: "Staatscourant 2026, 20221", url: "https://zoek.officielebekendmakingen.nl/stcrt-2026-20221.html" });
  assert.equal(v.bronNieuw.naam, "Staatscourant 2026, 43045");
  assert.equal(maakVolg(b, wat, "2027-01-01").komt, false);
  // wijst het register al naar de nieuwe bron, dan is de oude niet bekend en staat die er niet
  b.parameters[0].url = b.mutaties[0].bron_url;
  assert.equal(maakVolg(b, wat, "2027-01-02").bronOud, null);
});

test("volg: rekenvoorbeeld op de cent", () => {
  assert.equal(opbouw(1662.16, 40, 2), 1329.73);
  assert.equal(opbouw(1697.79, 40, 2), 1358.23);
  assert.equal(opbouw(1697.79, 50, 2), 1697.79);
  assert.equal(opbouw(1697.79, 0, 2), 0);
});

test("volg: niet eenduidig, dan geen onderdeel", () => {
  for (const stuk of [(b) => { b.wijzigingen = []; }, (b) => { b.parameters = []; }, (b) => { b.parameters[1].waarde = "twee procent"; }, (b) => { b.parameters[1].waarde = "3 procent per jaar"; }, (b) => { b.mutaties = []; }, (b) => { b.wijzigingen.forEach((w) => { w.nieuw = "bedrag volgt"; }); }]) {
    const b = bron(); stuk(b);
    assert.equal(maakVolg(b, wat, "2026-12-20"), null);
  }
  assert.equal(leesGetal("1.66"), null);
  assert.equal(leesGetal("0,8148"), 0.8148);
  assert.equal(leesOpbouw(null), null);
  assert.equal(staatscourant("https://www.svb.nl/x"), null);
});

test("volg: geen bedrag of percentage in de teksten of de code, en de kop belooft niet dat elke tool vanzelf meeloopt", () => {
  const t = matter(readFileSync(new URL("../content/peil.md", import.meta.url), "utf8")).data.pagina;
  for (const [k, z] of Object.entries(t.volg)) if (!/arameter$/.test(k)) assert.ok(!/\d/.test(z), `${k}: ${z}`);
  const code = readFileSync(new URL("../src/components/peil-volg.tsx", import.meta.url), "utf8");
  assert.ok(!/\d[.,]\d{2}\b|\d{3,}/.test(code.replace(/\\u00a0|maximumFractionDigits|minimumFractionDigits/g, "")));
  assert.ok(!/automatisch|vanzelf|dynamische rekentool/i.test(t.kop.tekst + t.kop.tekstRegelmatig));
});
