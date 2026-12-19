import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { controleerLandgrens, KRUISPUNTEN } from "./peil-landgrens.mjs";

const P = (id, extra = {}) => ({ id, land: id.split(".")[1].toUpperCase(), bron_url: null, ...extra });
const R = (id, gebruikt_parameters = [], gebruikt_rekenregels = [], extra = {}) => ({ ...P(id, extra), gebruikt_parameters, gebruikt_rekenregels });

test("landgrens: een Nederlands tarief in een Franse berekening wordt geweigerd, en andersom", () => {
  const par = [P("p.fr.ir.schijven"), P("p.nl.ib.schijven")];
  assert.equal(controleerLandgrens(par, [R("r.fr.ir.x", ["p.fr.ir.schijven"]), R("r.nl.ib.x", ["p.nl.ib.schijven"])], []).fouten.length, 0);
  assert.match(controleerLandgrens(par, [R("r.fr.ir.x", ["p.nl.ib.schijven"])], []).fouten[0], /rekent met p\.nl\.ib\.schijven/);
  assert.match(controleerLandgrens(par, [R("r.fr.ir.x", [], [], { omschrijving: "maal p.nl.ib.schijven" })], []).fouten[0], /noemt p\.nl\.ib\.schijven zonder opgave/);
  assert.match(controleerLandgrens(par, [R("r.nl.ib.x", ["p.fr.ir.schijven"])], []).fouten[0], /rekent met p\.fr\.ir\.schijven/);
  assert.match(controleerLandgrens(par, [R("r.nl.ib.y"), R("r.fr.ir.x", [], ["r.nl.ib.y"])], []).fouten[0], /rekent met r\.nl\.ib\.y/);
});

test("landgrens: recht tussen beide landen alleen met een vastgelegde reden, en een oud kruispunt moet van de lijst", () => {
  const par = [P("p.xb.cak.factor")], regel = [R("r.fr.ir.x", ["p.xb.cak.factor"])];
  assert.match(controleerLandgrens(par, regel, []).fouten[0], /zonder vastgelegde reden/);
  assert.equal(controleerLandgrens(par, regel, [{ van: "r.fr.ir.x", naar: "p.xb.cak.factor", reden: "omdat" }]).fouten.length, 0);
  assert.match(controleerLandgrens(par, regel, [{ van: "r.fr.ir.x", naar: "p.xb.cak.factor", reden: "" }]).fouten[0], /zonder vastgelegde reden/);
  assert.match(controleerLandgrens(par, [], [{ van: "r.fr.ir.x", naar: "p.xb.cak.factor", reden: "omdat" }]).fouten[0], /bestaat niet meer/);
});

test("landgrens: land en id horen bij elkaar, de officiële bron hoort bij het land, en een onbekende verwijzing is een fout", () => {
  assert.match(controleerLandgrens([P("p.fr.ir.a", { land: "NL" })], [], []).fouten[0], /past niet bij het id/);
  assert.match(controleerLandgrens([P("p.fr.ir.a", { bron_url: "https://wetten.overheid.nl/x" })], [], []).fouten[0], /bron van het andere land/);
  assert.match(controleerLandgrens([P("p.nl.ib.a", { bron_url: "https://www.legifrance.gouv.fr/x" })], [], []).fouten[0], /bron van het andere land/);
  assert.match(controleerLandgrens([], [R("r.fr.ir.x", ["p.fr.weg.x"])], []).fouten[0], /bestaat niet/);
});

const reg = new URL("../../peil-nl-fr/data/register.json", import.meta.url);
test("landgrens: het echte register, en elke verwisseling van één verwijzing wordt gevonden", { skip: !existsSync(reg) && "Peil staat niet naast deze repo" }, () => {
  const par = JSON.parse(readFileSync(reg, "utf8")).parameters.filter((p) => p.status !== "vervallen");
  const regels = JSON.parse(readFileSync(new URL("./rekenregels.json", reg), "utf8")).rekenregels.filter((r) => r.status !== "vervallen");
  assert.deepEqual(controleerLandgrens(par, regels).fouten, []);
  const vreemd = { FR: par.find((p) => p.land === "NL").id, NL: par.find((p) => p.land === "FR").id };
  let proeven = 0;
  for (const r of regels) {
    if (r.land === "XB" || !r.gebruikt_parameters?.length) continue;
    const kopie = regels.map((x) => (x === r ? { ...r, gebruikt_parameters: [...r.gebruikt_parameters, vreemd[r.land]] } : x));
    assert.ok(controleerLandgrens(par, kopie).fouten.some((f) => f.startsWith(`${r.id} (${r.land}) rekent met`)), r.id);
    proeven += 1;
  }
  assert.ok(proeven > 100, String(proeven));
  assert.ok(KRUISPUNTEN.every((k) => k.reden.length > 20));
});
