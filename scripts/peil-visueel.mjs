// Visuele regressietest voor de openbare Peil-pagina's, zonder afhankelijkheden: start een headless Chrome en praat er via het
// DevTools-protocol (Node >= 22 heeft WebSocket ingebouwd) mee. Het is geen onderdeel van `npm test` of de build, want het heeft
// Chrome en een bereikbare site nodig; draai het lokaal of in een workflow met Chrome:
//
//   PEIL_BASIS=http://localhost:3099 node scripts/peil-visueel.mjs        (standaard https://communitiesabroad.com)
//   CHROME=/pad/naar/chrome  om een andere browser te kiezen
//
// Het meet op 390 en 1366 pixels breed en faalt (exitcode 1) als:
//   1. "Bron:" en de bronlink niet op dezelfde regel beginnen (de fout die een inline-block op bronlinks gaf);
//   2. een zichtbare link geen klikbaar vlak van 44 bij 44 pixels heeft rond het midden van elke regel (document.elementFromPoint);
//      een link die in meerdere regels breekt telt per regel.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASIS = (process.env.PEIL_BASIS ?? "https://communitiesabroad.com").replace(/\/$/, "");
const CHROME = process.env.CHROME ?? "google-chrome";
const PAGINAS = ["/peil", "/peil/wijzigingen", "/manifest/peil-zoek.html"];
const BREEDTES = [390, 1366];
const POORT = 9400 + Math.floor(Math.random() * 400);

const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

/** Wordt in de pagina uitgevoerd. Geeft een lijst bevindingen terug. */
function meting() {
  const fouten = [];
  document.querySelectorAll("details").forEach((d) => { d.open = true; });
  const zichtbaar = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none"; };
  const naam = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 50);

  // 1. "Bron:" en link op dezelfde regel.
  const bronRegels = document.querySelectorAll(".mut-bron, .klein");
  bronRegels.forEach((rg) => {
    if (!zichtbaar(rg)) return;
    const w = document.createTreeWalker(rg, NodeFilter.SHOW_TEXT);
    let label = null;
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (/Bron:/.test(n.nodeValue) && !n.parentElement.closest("a")) { label = n; break; } }
    const link = label ? rg.querySelector("a") : null;
    if (!label || !link) return;
    const pos = label.nodeValue.indexOf("Bron:");
    const r1 = document.createRange(); r1.setStart(label, pos); r1.setEnd(label, pos + 5);
    const t = link.firstChild && link.firstChild.nodeType === 3 ? link.firstChild : null;
    if (!t) return;
    const r2 = document.createRange(); r2.selectNodeContents(t);
    const a = r1.getClientRects()[0], b = r2.getClientRects()[0];
    if (a && b && Math.abs(a.top - b.top) > 6) fouten.push(`bronregel: "Bron:" en link staan niet op dezelfde regel (${naam(rg)})`);
  });

  // 2. Klikvlakken van minstens 44 bij 44 pixels. De padding van een inline-link telt mee voor het klikken maar niet in getClientRects,
  // dus er wordt geprikt met document.elementFromPoint: 22 pixels boven en onder en (bij een smalle link) links en rechts van het midden
  // van elke regel moet de link zelf zijn. Raakt het punt een andere link (twee links op opeenvolgende regels), dan telt dat als geslaagd,
  // want twee klikvlakken van 44 pixels passen niet in één regelafstand zonder die te vergroten.
  const isLink = (el, a) => el && (a === el || a.contains(el));
  document.querySelectorAll("a[href]").forEach((a) => {
    if (!zichtbaar(a) || a.closest("header, footer, nav")) return;
    a.scrollIntoView({ block: "center" });
    [...a.getClientRects()].filter((r) => r.width > 0 && r.height > 0).forEach((r, i) => {
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const punten = [[cx, cy], [cx, cy - 21.5], [cx, cy + 21.5]];
      if (r.width < 44) punten.push([cx - 21.5, cy], [cx + 21.5, cy]);
      const mis = punten.filter(([x, y]) => { const el = document.elementFromPoint(x, y); return !(isLink(el, a) || (el && el.closest("a[href]"))); });
      if (mis.length) fouten.push(`klikvlak (regel ${i + 1}) heeft geen 44x44 klikbaar vlak: ${naam(a)}`);
    });
  });
  return fouten;
}

async function main() {
  const profiel = mkdtempSync(join(tmpdir(), "peil-visueel-"));
  const chrome = spawn(CHROME, ["--headless=new", "--no-sandbox", "--disable-gpu", `--remote-debugging-port=${POORT}`, `--user-data-dir=${profiel}`, "about:blank"], { stdio: "ignore" });
  let ws;
  try {
    let doelen = null;
    for (let i = 0; i < 50 && !doelen; i++) {
      try { doelen = await (await fetch(`http://127.0.0.1:${POORT}/json`)).json(); } catch { await wacht(200); }
    }
    const pagina = doelen?.find((d) => d.type === "page");
    if (!pagina) throw new Error("Chrome is niet gestart (zet CHROME op het pad naar de browser)");
    ws = new WebSocket(pagina.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("geen verbinding met Chrome")); });
    let teller = 0;
    const wachtend = new Map();
    const gebeurtenis = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && wachtend.has(m.id)) { wachtend.get(m.id)(m); wachtend.delete(m.id); } else if (m.method) gebeurtenis.push(m.method);
    };
    const cdp = (method, params = {}) => new Promise((res) => { const id = ++teller; wachtend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
    await cdp("Page.enable");

    let falen = 0;
    for (const breedte of BREEDTES) {
      for (const pad of PAGINAS) {
        await cdp("Emulation.setDeviceMetricsOverride", { width: breedte, height: 900, deviceScaleFactor: 1, mobile: breedte < 600 });
        gebeurtenis.length = 0;
        await cdp("Page.navigate", { url: BASIS + pad });
        for (let i = 0; i < 100 && !gebeurtenis.includes("Page.loadEventFired"); i++) await wacht(100);
        await wacht(1500);
        // /peil toont de zoekfunctie in een iframe: die pagina wordt apart gemeten (pad 3).
        const r = await cdp("Runtime.evaluate", { expression: `(${meting.toString()})()`, returnByValue: true });
        const fouten = r.result?.result?.value ?? [`geen resultaat: ${JSON.stringify(r.result?.exceptionDetails ?? r.error ?? r).slice(0, 200)}`];
        const uniek = [...new Set(fouten)];
        console.log(`${uniek.length ? "FOUT" : "ok  "} ${breedte} ${pad}${uniek.length ? ` (${uniek.length})` : ""}`);
        for (const f of uniek.slice(0, 15)) console.log(`     ${f}`);
        falen += uniek.length;
      }
    }
    console.log(falen ? `\n${falen} bevinding(en)` : "\nAlle controles geslaagd");
    process.exitCode = falen ? 1 : 0;
  } finally {
    try { ws?.close(); } catch { /* niets */ }
    chrome.kill();
    await wacht(200);
    try { rmSync(profiel, { recursive: true, force: true }); } catch { /* niets */ }
  }
}

main().catch((e) => { console.error(`FOUT: ${e.message}`); process.exit(2); });
