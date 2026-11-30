// Draait de Peil-tests en werkt status en gemeten_op in kwaliteit/auditregister.json bij uit de uitslag.
// Afsluitcode 1 als een test faalt of als een criterium naar een test verwijst die niet bestaat. Gebruik: npm run test:peil
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const hier = dirname(fileURLToPath(import.meta.url));
const registerPad = join(hier, "..", "kwaliteit", "auditregister.json");
const bestanden = readdirSync(hier).filter((f) => f.endsWith(".test.mjs")).map((f) => join("scripts", f));
const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", ...bestanden], { cwd: join(hier, ".."), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const uitslag = new Map();
for (const regel of r.stdout.split("\n")) {
  const m = /^(not ok|ok) \d+ - (.*?)(?: # (SKIP|skip|TODO).*)?$/.exec(regel);
  if (m) uitslag.set(m[2].trim(), m[3] ? "ongetest" : m[1] === "ok" ? "gehaald" : "niet_gehaald");
}
const reg = JSON.parse(readFileSync(registerPad, "utf8"));
const vandaag = new Date().toISOString().slice(0, 10);
let probleem = r.status !== 0;
for (const c of reg.criteria) {
  if (c.controle.soort !== "test") { c.status = "ongetest"; continue; }
  const s = uitslag.get(c.controle.naam);
  if (!s) { console.error(`Geen test gevonden met de naam: ${c.controle.naam}`); probleem = true; c.status = "ongetest"; continue; }
  c.status = s;
  if (s !== "ongetest") c.gemeten_op = vandaag;
  if (s === "niet_gehaald") probleem = true;
}
writeFileSync(registerPad, JSON.stringify(reg, null, 2) + "\n");
const tel = (s) => reg.criteria.filter((c) => c.status === s).length;
console.log(`Auditregister: ${reg.criteria.length} criteria, ${tel("gehaald")} gehaald, ${tel("niet_gehaald")} niet gehaald, ${tel("ongetest")} ongetest.`);
if (probleem) { console.error(r.stdout.split("\n").filter((l) => /^not ok/.test(l)).join("\n")); process.exit(1); }
