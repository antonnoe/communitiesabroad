// Draait de Peil-tests en werkt status en gemeten_op in kwaliteit/auditregister.json bij uit de uitslag.
// Afsluitcode 1 als een test faalt of als een criterium naar een test verwijst die niet bestaat. Gebruik: npm run test:peil
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const hier = dirname(fileURLToPath(import.meta.url));
const registerPad = join(hier, "..", "kwaliteit", "auditregister.json");
const bestanden = readdirSync(hier).filter((f) => f.endsWith(".test.mjs")).map((f) => join("scripts", f));
// De uitslag gaat via een expliciete reporter naar een bestand, niet via stdout: zo hangt het lezen niet af van
// kleur, CI-variabelen of meldingen van de Node-versie die tussen de testregels belanden.
const tmp = mkdtempSync(join(tmpdir(), "peil-tap-"));
const tapPad = join(tmp, "uitslag.tap");
const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap", `--test-reporter-destination=${tapPad}`, ...bestanden], { cwd: join(hier, ".."), encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" } });
let tap = "";
try { tap = readFileSync(tapPad, "utf8"); } catch { tap = ""; }
rmSync(tmp, { recursive: true, force: true });
const uitslag = new Map();
const mislukteBestanden = [];
for (const regel of tap.replace(/\x1b\[[0-9;]*m/g, "").split(/\r?\n/)) {
  const m = /^(not ok|ok) \d+ - (.*?)(?: # (SKIP|skip|TODO)\b.*)?$/.exec(regel);
  if (!m) continue;
  if (m[1] === "not ok" && /\.test\.mjs$/.test(m[2].trim())) mislukteBestanden.push(m[2].trim());
  uitslag.set(m[2].trim(), m[3] ? "ongetest" : m[1] === "ok" ? "gehaald" : "niet_gehaald");
}
const reg = JSON.parse(readFileSync(registerPad, "utf8"));
const vandaag = new Date().toISOString().slice(0, 10);
let probleem = r.status !== 0;
// Een testbestand dat niet eens start (bijvoorbeeld een ontbrekend pakket) levert geen enkele testnaam op. Dat is geen
// reden om elk criterium apart te laten falen: de criteria blijven ongetest (nooit ten onrechte gehaald) en de oorzaak staat één keer in de melding.
const bestandMislukt = mislukteBestanden.length > 0;
if (bestandMislukt) {
  console.error(`Testbestand niet gestart of mislukt: ${mislukteBestanden.join(", ")}. Criteria blijven ongetest.`);
  console.error(tap.split(/\r?\n/).filter((l) => /^# /.test(l) && !/^# (tests|suites|pass|fail|cancelled|skipped|todo|duration_ms)\b/.test(l)).slice(0, 12).join("\n"));
}
for (const c of reg.criteria) {
  if (c.controle.soort !== "test") { c.status = "ongetest"; continue; }
  const s = uitslag.get(c.controle.naam);
  if (!s) {
    c.status = "ongetest";
    if (!bestandMislukt) { console.error(`Geen test gevonden met de naam: ${c.controle.naam}`); probleem = true; }
    continue;
  }
  c.status = s;
  if (s !== "ongetest") c.gemeten_op = vandaag;
  if (s === "niet_gehaald") probleem = true;
}
writeFileSync(registerPad, JSON.stringify(reg, null, 2) + "\n");
const tel = (s) => reg.criteria.filter((c) => c.status === s).length;
console.log(`Auditregister: ${reg.criteria.length} criteria, ${tel("gehaald")} gehaald, ${tel("niet_gehaald")} niet gehaald, ${tel("ongetest")} ongetest.`);
if (probleem) { console.error(tap.split(/\r?\n/).filter((l) => /^not ok/.test(l)).join("\n") || (r.stderr || "").slice(0, 2000)); process.exit(1); }
