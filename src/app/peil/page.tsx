import type { Metadata } from "next";
import Link from "next/link";
import "./peil-register.css";
import { getContent } from "@/lib/content";
import { getPeilWerving, type WervingMeter } from "@/lib/peil-werving";
import { getPeilPagina } from "@/lib/peil-pagina";
import { alsWaarde } from "@/lib/peil-waarde";
import { getPeilMutaties } from "@/lib/peil-open";
import { maakVolg } from "@/lib/peil-volg.mjs";
import { PeilVolg, type VolgTekst } from "@/components/peil-volg";
import { PeilDomeinen, PeilZoek, type BladerTekst, type WaardeTekst, type ZoekTekst } from "@/components/peil-register";

// Openbare pagina van Peil. Cijfers uit public/manifest/peil-werving.json en peil-pagina.json (scripts/peil-export.mjs), teksten uit content/peil.md (pagina).
interface Halte { naam: string; tekst: string }
interface Tekst {
  metadata: { title: string; description: string; descriptionRegelmatig: string };
  werving: { zoeken: { leeswijzer: { termen: string[]; tekst: string; linkTekst: string; href: string } } };
  pagina: {
    kop: { titel: string; tekst: string; tekstRegelmatig: string; nagelopen: string };
    volg: VolgTekst & { parameter: string; opbouwParameter: string };
    route: { label: string; bron: Halte & { tekstRegelmatig: string }; datahub: Halte; rekentool: Halte; dossier: Halte };
    zoek: ZoekTekst & { voorbeelden: string[] };
    waarde: WaardeTekst;
    wijzigingen: { titel: string; tekst: string; vanaf: string; wordt: string; alle: string; alleHref: string; toon: { id: string; titel: string; eenheid: string }[] };
    landgrens: { tonen: boolean; titel: string; tekst: string; vakken: Record<"FR" | "NL", { kop: string; nul: string }>; tussen: string; cafe: string };
  domeinen: BladerTekst & { titel: string; tekst: string; volgorde: string[]; kort: Record<string, string>; eerst: string[] };
    klopt: { titel: string; stappen: { titel: string; tekst: string }[]; parameters: string; grondslagen: string; meter: string; meterAria: string; rest: string; meer: string; meerHref: string };
    tools: { titel: string; tekst: string; alle: string; alleHref: string };
    slot: { titel: string; tekst: string; knop: string; href: string };
    voet: { versie: string; stand: string; bronwacht: string; uitgave: string };
  };
}

export const dynamic = "force-static";

export function generateMetadata(): Metadata {
  const t = getContent<Tekst>("peil").metadata;
  const nacht = getPeilWerving()?.bronwacht_nachtelijk === true;
  return { title: t.title, description: nacht ? t.description : t.descriptionRegelmatig, alternates: { canonical: "/peil" } };
}

const LANDEN = ["FR", "NL", "XB"];
const nl = (n: number) => n.toLocaleString("nl-NL");
const MAAND = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const dag = (iso: string) => { const [j, m, d] = iso.split("-").map(Number); return `${d} ${MAAND[m - 1]} ${j}`; };
const vul = (t: string, w: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (m, k) => String(w[k] ?? m));

function Meter({ m, naam, kleur, t }: { m: WervingMeter; naam: string; kleur: string; t: Tekst["pagina"]["klopt"] }) {
  if (m.percentage === null) return null;
  const boog = "M20 120A100 100 0 0 1 220 120";
  return (
    <div className="pr-bo">
      <div>
        <svg viewBox="0 0 240 132" role="img" aria-label={vul(t.meterAria, { p: m.percentage })}>
          <path d={boog} fill="none" stroke="#efe6e1" strokeWidth="22" />
          <path d={boog} fill="none" stroke={kleur} strokeWidth="22" strokeDasharray={`${((m.percentage / 100) * Math.PI * 100).toFixed(1)} 400`} />
        </svg>
        <span className="pc">{m.percentage}%</span>
      </div>
      <div><h3>{naam}</h3><p>{vul(t.meter, { vast: nl(m.vastgesteld), totaal: nl(m.noemer) })}</p></div>
    </div>
  );
}

// Pictogrammen van de route, gelijk aan die op dossierfrankrijk.nl.
const PICTO = {
  bron: <path d="M3 9l9-5 9 5M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18" />,
  datahub: <><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" /></>,
  rekentool: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" /></>,
  dossier: <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />,
};

export default function PeilPage() {
  const inhoud = getContent<Tekst>("peil");
  const c = inhoud.pagina;
  const wv = getPeilWerving();
  const w = wv?.stand === "ok" ? wv : null;
  const pg = getPeilPagina();
  const d = pg?.stand === "ok" ? pg : null;
  const nacht = w?.bronwacht_nachtelijk === true;
  const vandaag = w?.laatste_bronwacht ?? w?.peildatum ?? "";

  const route: { id: keyof typeof PICTO; naar: string; naam: string; tekst: string; getal?: number | null; nodig: boolean }[] = [
    { id: "bron", naar: "klopt-kop", naam: c.route.bron.naam, tekst: nacht ? c.route.bron.tekst : c.route.bron.tekstRegelmatig, getal: w?.bronpaginas, nodig: true },
    { id: "datahub", naar: "dom-kop", naam: c.route.datahub.naam, tekst: c.route.datahub.tekst, getal: w?.vastgesteld, nodig: true },
    { id: "rekentool", naar: "tools-kop", naam: c.route.rekentool.naam, tekst: c.route.rekentool.tekst, getal: w?.tools.aantal, nodig: true },
    { id: "dossier", naar: "slot-kop", naam: c.route.dossier.naam, tekst: c.route.dossier.tekst, nodig: false },
  ];
  const stappen = c.klopt.stappen.filter((s) => !s.tekst.includes("{wetteksten}") || typeof w?.wetteksten === "number").map((s) => ({ ...s, tekst: vul(s.tekst, { wetteksten: nl(w?.wetteksten ?? 0) }) }));
  const volg = d && vandaag ? maakVolg({ wijzigingen: d.wijzigingen, parameters: d.parameters, mutaties: getPeilMutaties()?.wijzigingen ?? [] }, c.volg, vandaag) : null;
  const regels = d
    ? c.wijzigingen.toon.flatMap((x) => {
        const m = d.wijzigingen.filter((y) => y.parameter === x.id && y.ingangsdatum >= (w?.peildatum ?? "")).sort((a, b) => a.ingangsdatum.localeCompare(b.ingangsdatum))[0];
        return m ? [{ id: m.id, land: x.id.split(".")[1].toUpperCase(), titel: x.titel, eenheid: x.eenheid, datum: m.ingangsdatum, oud: m.oud, nieuw: m.nieuw }] : [];
      })
    : [];
  const naamVan = new Map((w?.domeinen ?? []).map((x) => [x.id, x.naam]));
  // Waarden en berekeningsgrondslagen samen; per domein het aantal per land (FR, NL en XB: tussen beide landen).
  const alles = d ? [...d.parameters, ...d.grondslagen.map(alsWaarde)] : [];
  const domeinen = [...c.domeinen.volgorde, ...[...naamVan.keys()].filter((id) => !c.domeinen.volgorde.includes(id))]
    .map((id) => ({ id, naam: c.domeinen.kort[id] ?? naamVan.get(id) ?? id, aantal: Object.fromEntries(LANDEN.map((l) => [l, alles.filter((p) => p.domein === id && p.land === l).length])) }))
    .filter((x) => LANDEN.some((l) => x.aantal[l] > 0));
  const plek = (id: string) => { const i = c.domeinen.eerst.indexOf(id); return i < 0 ? c.domeinen.eerst.length : i; };
  // Voor het eerste scherm zonder JavaScript: het eerste domein van Frankrijk, per soort de eerste waarden.
  const start = domeinen.length ? ["T", "R", "B", "G"].flatMap((s) => alles.filter((p) => p.domein === domeinen[0].id && p.land === "FR" && p.soort === s).sort((a, b) => plek(a.id) - plek(b.id))) : [];
  const meeste = d?.tools[0]?.aantal ?? 1;

  return (
    <div className="pr">
      <section className="pr-band pr-hero" aria-labelledby="titel">
        <div className="pr-in">
          <h1 id="titel">{c.kop.titel}</h1><p className="sub">{nacht ? c.kop.tekst : c.kop.tekstRegelmatig}</p>
          {w?.laatste_bronwacht && <p className="pr-op">{c.kop.nagelopen} {dag(w.laatste_bronwacht)}</p>}
          {d && (
            <PeilZoek
              t={c.zoek} w={c.waarde} aantal={alles.length} eerst={c.domeinen.eerst} vandaag={vandaag} leeswijzer={inhoud.werving.zoeken.leeswijzer}
              voorbeelden={c.zoek.voorbeelden.flatMap((id) => d.parameters.filter((p) => p.id === id))}
            />
          )}
        </div>
      </section>

      {w && d && (
        <nav className="pr-ro" aria-label={c.route.label}>
          <ol className="pr-in">
            {route.map((r) => (
              <li key={r.id} className={r.id === "datahub" ? "hier" : undefined}>
                <a href={`#${r.naar}`}>
                  <span className="c"><svg viewBox="0 0 24 24" aria-hidden="true">{PICTO[r.id]}</svg></span>
                  <strong>{r.naam}</strong>
                  {(!r.nodig || typeof r.getal === "number") && <span className="t">{typeof r.getal === "number" && <b>{nl(r.getal)}</b>} {r.tekst}</span>}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {volg && (
        <section className="pr-band pr-zacht pr-volg" aria-labelledby="volg-kop">
          <div className="pr-in">
            <h2 id="volg-kop">{c.volg.titel}</h2>
            <PeilVolg v={volg} t={c.volg} datum={dag(volg.datum)} picto={PICTO} namen={{ bron: c.route.bron.naam, datahub: c.route.datahub.naam, rekentool: c.route.rekentool.naam, dossier: c.route.dossier.naam }} />
          </div>
        </section>
      )}

      {regels.length > 0 && (
        <section className="pr-band" aria-labelledby="wijz-kop">
          <div className="pr-in">
            <h2 id="wijz-kop">{c.wijzigingen.titel}</h2><p className="pr-lead">{c.wijzigingen.tekst}</p>
            {LANDEN.filter((l) => regels.some((x) => x.land === l)).map((l) => (
              <div key={l} className="pr-wl">
                <h3>{c.waarde.land[l]}</h3>
                {regels.filter((x) => x.land === l).map((x) => (
                  <article key={x.id} className="pr-v">
                    <div><h4>{x.titel}</h4><small>{c.wijzigingen.vanaf} {dag(x.datum)}</small></div>
                    <span className="o">{x.oud}</span><span className="p" role="img" aria-label={c.wijzigingen.wordt}>→</span><span className="u">{x.nieuw}</span><span className="e">{x.eenheid}</span>
                  </article>
                ))}
              </div>
            ))}
            <p className="pr-link"><Link href={c.wijzigingen.alleHref}>{c.wijzigingen.alle}</Link></p>
          </div>
        </section>
      )}

      {domeinen.length > 0 && (
        <section className="pr-band pr-zacht" aria-labelledby="dom-kop">
          <div className="pr-in">
            <h2 id="dom-kop">{c.domeinen.titel}</h2><p className="pr-lead">{c.domeinen.tekst}</p>
            <PeilDomeinen domeinen={domeinen} eerst={c.domeinen.eerst} start={start} t={c.domeinen} w={c.waarde} vandaag={vandaag} />
          </div>
        </section>
      )}

      {c.landgrens.tonen && d?.landgrens && (
        <section className="pr-band pr-grens" aria-labelledby="grens-kop">
          <div className="pr-in">
            <h2 id="grens-kop">{c.landgrens.titel}</h2><p className="pr-lead">{c.landgrens.tekst.replace("{n}", nl(d.landgrens.berekeningen))}</p>
            <div className="pr-gv">
              {(["FR", "NL"] as const).map((l) => (
                <div key={l}><h3>{nl(d.landgrens!.per_land[l])} {c.landgrens.vakken[l].kop}</h3><p><b>0</b> {c.landgrens.vakken[l].nul}</p></div>
              ))}
            </div>
            <p className="pr-gt">{c.landgrens.tussen}</p><p className="pr-gt">{c.landgrens.cafe}</p>
          </div>
        </section>
      )}

      <section className="pr-band" aria-labelledby="klopt-kop">
        <div className="pr-in">
          <h2 id="klopt-kop">{c.klopt.titel}</h2>
          <ol className="pr-hoe">{stappen.map((s) => <li key={s.titel}><h3>{s.titel}</h3><p>{s.tekst}</p></li>)}</ol>
          {w && (
            <>
              <div className="pr-me">
                <Meter m={w.parameters} naam={c.klopt.parameters} kleur="#800000" t={c.klopt} />
                <Meter m={w.grondslagen} naam={c.klopt.grondslagen} kleur="#5f7189" t={c.klopt} />
              </div>
              <p className="pr-nb">{c.klopt.rest}</p>
            </>
          )}
          <p className="pr-link"><Link href={c.klopt.meerHref}>{c.klopt.meer}</Link></p>
        </div>
      </section>

      {d && d.tools.length > 0 && (
        <section className="pr-band pr-zacht" aria-labelledby="tools-kop">
          <div className="pr-in">
            <h2 id="tools-kop">{c.tools.titel}</h2><p className="pr-lead">{c.tools.tekst}</p>
            <div className="pr-tb">
              {d.tools.map((x) => (
                <div key={x.naam} className="pr-t">
                  <span>{x.slug ? <Link href={`/manifest/tool/${x.slug}`}>{x.naam}</Link> : x.naam}</span><b>{x.aantal}</b>
                  <i aria-hidden="true"><i style={{ width: `${(x.aantal / meeste) * 100}%` }} /></i>
                </div>
              ))}
            </div>
            <p className="pr-link"><Link href={c.tools.alleHref}>{c.tools.alle}</Link></p>
          </div>
        </section>
      )}

      <section className="pr-band pr-slot" aria-labelledby="slot-kop">
        <div className="pr-in"><div><h2 id="slot-kop">{c.slot.titel}</h2><p>{c.slot.tekst}</p></div><a href={c.slot.href}>{c.slot.knop}</a></div>
      </section>
      {w && (
        <div className="pr-vt"><div className="pr-in">
          {w.versie && <span>{c.voet.versie} {w.versie}</span>}
          {w.peildatum && <span>{c.voet.stand} {dag(w.peildatum)}</span>}
          {w.laatste_bronwacht && <span>{c.voet.bronwacht} {dag(w.laatste_bronwacht)}</span>}
          <span>{c.voet.uitgave}</span>
        </div></div>
      )}
    </div>
  );
}
