import type { Metadata } from "next";
import Link from "next/link";
import "./peil-register.css";
import { getContent } from "@/lib/content";
import { getPeilWerving, type WervingMeter } from "@/lib/peil-werving";
import { getPeilPagina } from "@/lib/peil-pagina";
import { PeilDomeinen, PeilWijzigingen, PeilZoek, type WaardeTekst, type ZoekTekst } from "@/components/peil-register";

// Openbare pagina van Peil. Cijfers uit public/manifest/peil-werving.json en peil-pagina.json (scripts/peil-export.mjs), teksten uit content/peil.md (pagina).
interface Tekst {
  metadata: { title: string; description: string; descriptionRegelmatig: string };
  werving: { zoeken: { leeswijzer: { termen: string[]; tekst: string; linkTekst: string; href: string } } };
  pagina: {
    kop: { titel: string; tekst: string; cijfers: { vastgesteld: string; bronpaginas: string; bronpaginasRegelmatig: string; wetteksten: string; tools: string } };
    zoek: ZoekTekst & { voorbeeld: string };
    waarde: WaardeTekst;
    wijzigingen: { titel: string; tekst: string; vanaf: string; wordt: string; alles: string; keuze: string; alle: string; alleHref: string; toon: { id: string; titel: string; eenheid: string }[] };
    domeinen: { titel: string; tekst: string; alle: string; keuze: string; volgorde: string[]; kort: Record<string, string>; eerst: string[] };
    klopt: { titel: string; stappen: { titel: string; titelRegelmatig?: string; tekst: string }[]; parameters: string; grondslagen: string; meter: string; meterAria: string; rest: string; meer: string; meerHref: string };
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

export default function PeilPage() {
  const inhoud = getContent<Tekst>("peil");
  const c = inhoud.pagina;
  const wv = getPeilWerving();
  const w = wv?.stand === "ok" ? wv : null;
  const pg = getPeilPagina();
  const d = pg?.stand === "ok" ? pg : null;
  const nacht = w?.bronwacht_nachtelijk === true;
  const vandaag = w?.laatste_bronwacht ?? w?.peildatum ?? "";

  const cijfers: [number | null | undefined, string][] = [
    [w?.vastgesteld, c.kop.cijfers.vastgesteld],
    [w?.bronpaginas, nacht ? c.kop.cijfers.bronpaginas : c.kop.cijfers.bronpaginasRegelmatig],
    [w?.wetteksten, c.kop.cijfers.wetteksten],
    [w?.tools.aantal, c.kop.cijfers.tools],
  ];
  const regels = d
    ? c.wijzigingen.toon.flatMap((x) => {
        const m = d.wijzigingen.filter((y) => y.parameter === x.id && y.ingangsdatum >= (w?.peildatum ?? "")).sort((a, b) => a.ingangsdatum.localeCompare(b.ingangsdatum))[0];
        return m ? [{ id: m.id, land: x.id.split(".")[1].toUpperCase(), titel: x.titel, eenheid: x.eenheid, datum: m.ingangsdatum, oud: m.oud, nieuw: m.nieuw }] : [];
      })
    : [];
  const naamVan = new Map((w?.domeinen ?? []).map((x) => [x.id, x.naam]));
  const domeinen = d
    ? [...c.domeinen.volgorde, ...[...naamVan.keys()].filter((id) => !c.domeinen.volgorde.includes(id))]
        .map((id) => ({ id, naam: c.domeinen.kort[id] ?? naamVan.get(id) ?? id, aantal: d.parameters.filter((p) => p.domein === id).length }))
        .filter((x) => x.aantal > 0)
    : [];
  const plek = (id: string) => { const i = c.domeinen.eerst.indexOf(id); return i < 0 ? c.domeinen.eerst.length : i; };
  const start = d && domeinen.length ? d.parameters.filter((p) => p.domein === domeinen[0].id).sort((a, b) => plek(a.id) - plek(b.id)).slice(0, 5) : [];
  const meeste = d?.tools[0]?.aantal ?? 1;

  return (
    <div className="pr">
      <section className="pr-band pr-hero" aria-labelledby="titel">
        <div className="pr-in">
          <div className="pr-hk">
            <div><h1 id="titel">{c.kop.titel}</h1><p className="sub">{c.kop.tekst}</p></div>
            {w && (
              <dl className="pr-cijf">
                {cijfers.map(([n, t]) => (typeof n === "number" ? <div key={t}><dt>{t}</dt><dd>{nl(n)}</dd></div> : null))}
              </dl>
            )}
          </div>
          {d && (
            <PeilZoek
              t={c.zoek} w={c.waarde} aantal={d.parameters.length} vandaag={vandaag} leeswijzer={inhoud.werving.zoeken.leeswijzer}
              voorbeeld={d.parameters.find((p) => p.id === c.zoek.voorbeeld) ?? d.parameters[0] ?? null}
            />
          )}
        </div>
      </section>

      {regels.length > 0 && (
        <section className="pr-band" aria-labelledby="wijz-kop">
          <div className="pr-in pr-wb">
            <div className="pr-kr"><h2 id="wijz-kop">{c.wijzigingen.titel}</h2><p className="pr-lead">{c.wijzigingen.tekst}</p></div>
            <PeilWijzigingen regels={regels} t={c.wijzigingen} land={c.waarde.land} />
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

      <section className="pr-band" aria-labelledby="klopt-kop">
        <div className="pr-in">
          <h2 id="klopt-kop">{c.klopt.titel}</h2>
          <ol className="pr-hoe">{c.klopt.stappen.map((s) => <li key={s.titel}><h3>{!nacht && s.titelRegelmatig ? s.titelRegelmatig : s.titel}</h3><p>{s.tekst}</p></li>)}</ol>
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
