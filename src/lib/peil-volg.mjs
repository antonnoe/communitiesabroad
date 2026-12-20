// Rekenwerk van "Volg één waarde door het netwerk" op /peil. Puur JavaScript, zodat de test zonder build draait.
// Alle getallen komen uit Peil (peil-pagina.json en peil-mutaties.json); hier staat geen enkel bedrag.

/** "1.662,16" naar 1662.16, of null. */
export function leesGetal(t) {
  return /^\d{1,3}(\.\d{3})*(,\d+)?$|^\d+(,\d+)?$/.test(String(t ?? "")) ? Number(String(t).replaceAll(".", "").replace(",", ".")) : null;
}

/** De wijziging om te volgen: de eerstvolgende, en staat die er niet, dan de laatste die is ingegaan. */
export function kiesWijziging(wijzigingen, parameter, vandaag) {
  const r = (wijzigingen ?? []).filter((w) => w.parameter === parameter && leesGetal(w.oud) !== null && leesGetal(w.nieuw) !== null).sort((a, b) => a.ingangsdatum.localeCompare(b.ingangsdatum));
  return r.find((w) => w.ingangsdatum > vandaag) ?? r.at(-1) ?? null;
}

/** Het percentage per verzekerd jaar uit de zin van Peil ("2 procent korting voor elk jaar ..."), of null. */
export function leesOpbouw(zin) {
  const m = /^(\d+(?:,\d+)?) procent\b/.exec(String(zin ?? ""));
  const p = m ? leesGetal(m[1]) : null;
  return p && Number.isInteger(100 / p) ? { procent: p, jaren: 100 / p } : null;
}

/** Bedrag bij een aantal verzekerde jaren, op de cent. */
export const opbouw = (bedrag, jaren, procent) => Math.round(bedrag * jaren * procent + 1e-6) / 100;

/** Alles voor het onderdeel, of null als Peil het niet eenduidig levert: dan staat het onderdeel niet op de pagina. */
export function maakVolg({ wijzigingen, parameters, mutaties }, { parameter, opbouwParameter }, vandaag) {
  const w = kiesWijziging(wijzigingen, parameter, vandaag);
  const p = (parameters ?? []).find((x) => x.id === parameter);
  const o = leesOpbouw((parameters ?? []).find((x) => x.id === opbouwParameter)?.waarde);
  const m = (mutaties ?? []).find((x) => x.id === w?.id);
  if (!w || !p || !o || !m?.bron_url) return null;
  const naam = (t) => String(t ?? "").split(", ").slice(0, 2).join(", ");
  return {
    oud: leesGetal(w.oud), nieuw: leesGetal(w.nieuw), datum: w.ingangsdatum, komt: w.ingangsdatum > vandaag,
    procent: o.procent, jaren: o.jaren,
    bronNieuw: { naam: naam(m.bron_naam), url: m.bron_url },
    // Na de overgang wijst het register naar de nieuwe bron; dan is de oude hier niet meer bekend.
    bronOud: p.url && p.url !== m.bron_url ? { naam: staatscourant(p.url) ?? p.bron, url: p.url } : null,
  };
}

/** "https://zoek.officielebekendmakingen.nl/stcrt-2026-20221.html" naar "Staatscourant 2026, 20221". */
export function staatscourant(url) {
  const m = /\/stcrt-(\d{4})-(\d+)\.(?:html|pdf)$/.exec(String(url ?? ""));
  return m ? `Staatscourant ${m[1]}, ${m[2]}` : null;
}
