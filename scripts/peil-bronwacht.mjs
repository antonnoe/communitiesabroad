// Gegevens van de bronwacht voor de openbare pagina's: wanneer "elke nacht" waar is, en wat er van een bronpagina bekend is.
// Gedeeld door de export (scripts/peil-export.mjs) en de tests. Alleen datums en korte redenen; nooit paginatekst.

const dag = (s) => (typeof s === "string" && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null);
const dagen = (a, b) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000);

/**
 * "Elke nacht nagelopen" is alleen waar als de laatste drie geplande runs (event "schedule") achter elkaar geslaagd zijn,
 * op drie opeenvolgende kalenderdagen, en de laatste hooguit 2 dagen voor de exportdag ligt. Handmatige runs tellen niet.
 * De reeks komt uit peil/bronwacht.json (meta.reeks, door tools/bronwacht van Peil bijgehouden); ontbreekt ze, dan is het antwoord nee.
 */
export function nachtelijkGeslaagd(reeks, exportDag) {
  if (!Array.isArray(reeks) || !dag(exportDag)) return false;
  const gepland = reeks.filter((r) => r && r.event === "schedule" && dag(r.datum)).sort((a, b) => a.datum.localeCompare(b.datum));
  const laatste3 = gepland.slice(-3);
  if (laatste3.length < 3 || !laatste3.every((r) => r.gelukt === true)) return false;
  if (dagen(laatste3[1].datum, laatste3[0].datum) !== 1 || dagen(laatste3[2].datum, laatste3[1].datum) !== 1) return false;
  const oud = dagen(exportDag, laatste3[2].datum);
  return oud >= 0 && oud <= 2;
}

/**
 * Wat de bronwacht van de bronpagina van een waarde weet: de dag waarop zij de pagina voor het laatst las, of, als dat nooit lukte,
 * een korte reden in gewone taal. Zoekt eerst op het bronadres, dan op de lijst parameters bij een bronpagina.
 */
export function bronwachtInfo(bronnen, url, id) {
  if (!bronnen || typeof bronnen !== "object") return { nagelopen: null, reden: null };
  let item = url ? bronnen[url] : null;
  if (!item || !(item.parameters ?? []).includes(id) && !url) item = null;
  if (!item) item = Object.values(bronnen).find((b) => (b.parameters ?? []).includes(id)) ?? null;
  if (!item) return { nagelopen: null, reden: null };
  const gelezen = dag(item.laatst_gelezen);
  if (gelezen) return { nagelopen: gelezen, reden: null };
  const r = String(item.reden ?? "");
  let reden = null;
  if (item.toestand === "niet_leesbaar") reden = /Légifrance|EUR-Lex/i.test(r) ? "Légifrance staat automatisch lezen niet toe" : "de pagina is niet als tekst te lezen";
  else if (item.toestand === "onbereikbaar") reden = "de bronpagina was niet bereikbaar";
  else if (item.toestand === "weg") reden = "de bronpagina bestaat niet meer";
  return { nagelopen: null, reden };
}

/** Zero-width tekens en zachte afbreekstreepjes uit een bronweergave: ze zijn onzichtbaar, maar breken zoeken en kopiëren. */
export const zonderOnzichtbaar = (t) => String(t ?? "").replace(/[­​-‏⁠⁢-⁤﻿]/g, "");
