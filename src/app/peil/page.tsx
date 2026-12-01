import type { Metadata } from "next";
import Link from "next/link";
import "./peil-werving.css";
import { getContent } from "@/lib/content";
import PeilZoekBlok from "@/components/peil-zoek-blok";
import { getPeilWerving, type WervingKaart, type WervingMeter } from "@/lib/peil-werving";
import { nietBreken } from "@/lib/peil-open";

// Wervingspagina van Peil. Alle getallen komen uit public/manifest/peil-werving.json (scripts/peil-export.mjs), alle teksten uit content/peil.md.
interface Tekst {
  metadata: { title: string; description: string; descriptionRegelmatig: string };
  werving: {
    kruimel: { huis: string; huisHref: string; nu: string; aria: string; zoekKnop: string; zoekKnopAria: string };
    kop: { bovenregel: string; titel: string; nacht: string; regelmatig: string; intro: string; versie: string; stand: string; bronwacht: string };
    meters: {
      vastgesteld: string;
      parameters: MeterTekst;
      grondslagen: MeterTekst;
      totaal: { titel: string; sub: string };
      vastgesteldTegel: { titel: string; sub: string };
      domeinenTegel: { titel: string; sub: string };
      voet: string;
    };
    zelfreinigend: { titel: string; tekst: string; titelRegelmatig: string; tekstRegelmatig: string };
    bewijs: { titel: string; intro: string; tegels: { icoon: string; getal: string; titel: string; tekst: string; tekstDeels?: string; titelRegelmatig?: string; tekstRegelmatig?: string }[] };
    wijzigingen: {
      titel: string; intro: string; gaatIn: string; sinds: string; was: string; wordt: string; bron: string;
      land: Record<string, string>; status: Record<string, string>; titels: Record<string, string>;
      naregel: { kop: string; tekst: string }; alle: string; alleHref: string;
    };
    domeinen: {
      titel: string; intro: string; voorop: string; parameters: string; parameter: string; grondslagen: string; grondslag: string;
      land: Record<string, string>; voorbeeld: Record<string, string>;
    };
    zoeken: {
      titel: string; intro: string; label: string; placeholder: string; knop: string; uitleg: string; frameTitel: string;
      leeswijzer: { termen: string[]; tekst: string; linkTekst: string; href: string };
      tools: { titel: string; voor: string; sterk: string; na: string; voorkeur: string[]; en: string; knop: string; href: string };
      abonnement: { titel: string; tekst: string; knop: string; href: string };
    };
    telwoorden: string[];
    voet: { regel: string; zoeken: string; werken: string; werkenHref: string };
  };
}
interface MeterTekst { titel: string; aria: string; regel1: string; regel2: string; regel2ZonderMarkt: string; uitleg: string; uitlegZonderMarkt: string }

export const dynamic = "force-static";

export function generateMetadata(): Metadata {
  const t = getContent<Tekst>("peil").metadata;
  const nacht = getPeilWerving()?.bronwacht_nachtelijk === true;
  return { title: t.title, description: nacht ? t.description : t.descriptionRegelmatig, alternates: { canonical: "/peil" } };
}

const vul = (tekst: string, w: Record<string, string | number | null | undefined>) =>
  tekst.replace(/\{(\w+)\}/g, (m, k) => (w[k] === undefined || w[k] === null ? m : String(w[k])));
const nl = (n: number) => n.toLocaleString("nl-NL");
const datum = (iso: string | null | undefined) => (iso ? iso.split("-").reverse().join("-") : "");
const datumKort = datum;

const IC: Record<string, React.ReactNode> = {
  rekenmachine: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 19h2" /></>,
  boek: <><path d="M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z" /><path d="M18 8h2v11a2 2 0 0 1-2 2M8 9h6M8 13h6" /></>,
  inkomstenbelasting: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  verdrag: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  "erven-schenken": <><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13" /><path d="M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0" /></>,
  vastgoed: <><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10M10 20v-6h4v6" /></>,
  gezondheid: <><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" /><path d="M9 11h6M12 8v6" /></>,
  ouderenzorg: <><circle cx="10" cy="5" r="2" /><path d="M10 8v6l-2 6M10 14l3 6M10 10l-3 2M16 9v11" /></>,
  pensioen: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  ondernemen: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5h6v2M3 13h18" /></>,
  energie: <path d="M13 3L5 14h6l-1 7 8-11h-6z" />,
  administratie: <><path d="M4 4h10l6 6v10H4z" /><path d="M14 4v6h6M8 14h8M8 17h5" /></>,
  bron: <><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5M10 14l2 2 4-4" /></>,
  klok: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  wet: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  mensen: <><circle cx="8" cy="9" r="3" /><circle cx="16" cy="9" r="3" /><path d="M3 20c0-3 2.5-5 5-5s5 2 5 5M11 20c0-3 2.5-5 5-5s5 2 5 5" /></>,
  bronboek: <><path d="M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z" /><path d="M18 8h2v11a2 2 0 0 1-2 2M8 11l2 2 4-4" /></>,
};

function Icoon({ naam }: { naam: string }) {
  return (
    <span className="pw-tegel">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#800000" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{IC[naam] ?? null}</svg>
    </span>
  );
}

function Meter({ m, t, kleur, label }: { m: WervingMeter; t: MeterTekst; kleur: string; label: string }) {
  const p = m.percentage ?? 0;
  const lengte = ((p / 100) * Math.PI * 100).toFixed(2);
  const w = { p, vast: nl(m.vastgesteld), aangekondigd: nl(m.aangekondigd), controle: nl(m.in_controle), gezocht: nl(m.bron_gezocht), markt: nl(m.marktprijs) };
  const metMarkt = m.marktprijs > 0;
  return (
    <div className="pw-meter">
      <div className="pw-boog">
        <svg viewBox="0 0 240 134" role="img" aria-label={vul(t.aria, w)}>
          <path d="M20 120 A100 100 0 0 1 220 120" fill="none" stroke="#efebe7" strokeWidth="18" strokeLinecap="round" />
          <path d="M20 120 A100 100 0 0 1 220 120" fill="none" stroke={kleur} strokeWidth="18" strokeLinecap="round" strokeDasharray={`${lengte} 400`} />
        </svg>
        <div className="pw-boogtekst"><span className="p tab groot">{p}%</span><span className="label">{label}</span></div>
      </div>
      <div>
        <h2 className="p">{t.titel}</h2>
        <p className="tab eerste">{vul(t.regel1, w)}</p>
        <p className="tab">{vul(metMarkt ? t.regel2 : t.regel2ZonderMarkt, w)}</p>
        <p className="pw-meteruitleg">{metMarkt ? t.uitleg : t.uitlegZonderMarkt}</p>
      </div>
    </div>
  );
}

function Wijziging({ k, t }: { k: WervingKaart; t: Tekst["werving"]["wijzigingen"] }) {
  const titel = vul(t.titels[k.parameter] ?? k.naam, { jaar: k.ingangsdatum.slice(0, 4) });
  const goed = k.status !== "gepubliceerd";
  return (
    <article className="pw-kaart">
      <div className="top">
        <div><span className="klein">{vul(t.gaatIn, { land: t.land[k.land ?? ""] ?? "" })}</span><span className="p tab datum">{datumKort(k.ingangsdatum)}</span></div>
        <div><span className="klein">{t.sinds}</span><span className="tab sinds">{datumKort(k.vastgelegd_op)}</span></div>
      </div>
      <h3 className="p">{titel}</h3>
      {k.oud && k.nieuw ? (
        <div className="wasrij"><span className="k">{t.was}</span><span>{nietBreken(k.oud)}</span><span className="k">{t.wordt}</span><span className="w">{nietBreken(k.nieuw)}</span></div>
      ) : (
        k.uitleg && <p className="uitleg">{nietBreken(k.uitleg)}</p>
      )}
      <div className="voet">
        <span className={`pw-chip ${goed ? "goed" : "wacht"}`}>{t.status[k.status] ?? k.status}</span>
        {k.bron_naam && (
          <span>{t.bron} {k.bron_url ? <a href={k.bron_url} rel="noopener">{nietBreken(k.bron_naam)}</a> : nietBreken(k.bron_naam)}</span>
        )}
      </div>
    </article>
  );
}

function lijstNamen(namen: string[], en: string) {
  if (namen.length <= 1) return namen.join("");
  return `${namen.slice(0, -1).join(", ")} ${en} ${namen[namen.length - 1]}`;
}

export default function PeilPage() {
  const c = getContent<Tekst>("peil").werving;
  const w = getPeilWerving();
  const ok = w && w.stand === "ok";
  const telwoord = (n: number) => c.telwoorden[n] ?? String(n);
  const hoofd = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const doms = ok && w.domeinen ? [...w.domeinen].sort((a, b) => Number(b.id === c.domeinen.voorop) - Number(a.id === c.domeinen.voorop)) : [];
  const toolNamen = ok
    ? c.zoeken.tools.voorkeur.map((s) => w.tools.voorbeelden.find((x) => x.slug === s)?.naam).filter((x): x is string => Boolean(x))
    : [];
  const tegels = c.bewijs.tegels.filter((t) => ok && !(t.icoon === "mensen" && w.controleurs === null) && !(t.icoon === "klok" && (w.bronpaginas === null || w.wetsartikelen === null)) && !(t.icoon === "wet" && w.wetteksten === null));
  const volledig = ok && w.bron_percentage === 100;
  const nacht = ok && w.bronwacht_nachtelijk === true;

  return (
    <div className="pw">
      <div className="pw-bar">
        <div>
          <nav aria-label={c.kruimel.aria}>
            <Link href={c.kruimel.huisHref}>{c.kruimel.huis}</Link> <span aria-hidden="true">/</span> <span aria-current="page" style={{ color: "#1d2430", fontWeight: 700 }}>{c.kruimel.nu}</span>
          </nav>
          <a href="#zoeken" className="pw-knop rand pw-zoekknop" aria-label={c.kruimel.zoekKnopAria}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <span className="pw-zoekknoptekst">{c.kruimel.zoekKnop}</span>
          </a>
        </div>
      </div>
      <div className="pw-main">
        <section aria-labelledby="titel" className="pw-hero">
          <div className="pw-hero-top">
            <div className="pw-hero-tekst">
              <p className="pw-oog">{c.kop.bovenregel}</p>
              <h1 id="titel" className="p">{c.kop.titel} {nacht ? c.kop.nacht : c.kop.regelmatig}</h1>
              <p className="pw-intro">{c.kop.intro}</p>
            </div>
            {ok && (
              <dl className="pw-meta">
                {w.versie && <><dt>{c.kop.versie}</dt><dd className="tab">{w.versie}</dd></>}
                {w.peildatum && <><dt>{c.kop.stand}</dt><dd className="tab">{datum(w.peildatum)}</dd></>}
                {w.laatste_bronwacht && <><dt>{c.kop.bronwacht}</dt><dd className="tab">{datum(w.laatste_bronwacht)}</dd></>}
              </dl>
            )}
          </div>
          {ok && (
            <div className="pw-kaart pw-meters">
              <div className="pw-meterrij">
                <Meter m={w.parameters} t={c.meters.parameters} kleur="#800000" label={c.meters.vastgesteld} />
                <div className="pw-scheid" aria-hidden="true" />
                <Meter m={w.grondslagen} t={c.meters.grondslagen} kleur="#5f7189" label={c.meters.vastgesteld} />
              </div>
              <div className="pw-getallen">
                <div className="pw-getal"><span className="p tab groot">{nl(w.totaal)}</span><span className="t">{c.meters.totaal.titel}</span><span className="s tab">{vul(c.meters.totaal.sub, { p: nl(w.parameters.noemer), g: nl(w.grondslagen.noemer) })}</span></div>
                <div className="pw-getal"><span className="p tab groot">{nl(w.vastgesteld)}</span><span className="t">{c.meters.vastgesteldTegel.titel}</span><span className="s">{c.meters.vastgesteldTegel.sub}</span></div>
                {w.domeinen && <div className="pw-getal"><span className="p tab groot">{nl(w.domeinen.length)}</span><span className="t">{c.meters.domeinenTegel.titel}</span><span className="s">{c.meters.domeinenTegel.sub}</span></div>}
              </div>
              <p className="pw-uitleg">{c.meters.voet}</p>
            </div>
          )}
        </section>

        <section aria-labelledby="zelf-kop">
          <div className="pw-kaart pw-band">
            <h2 id="zelf-kop">{nacht ? c.zelfreinigend.titel : c.zelfreinigend.titelRegelmatig}</h2>
            <p>{nacht ? c.zelfreinigend.tekst : c.zelfreinigend.tekstRegelmatig}</p>
          </div>
        </section>

        {ok && (
          <section aria-labelledby="bewijs-kop" className="pw-sectie">
            <div className="pw-kopblok">
              <h2 id="bewijs-kop" className="pw-sectiekop">{c.bewijs.titel}</h2>
              <p className="pw-lead">{vul(c.bewijs.intro, { n: telwoord(tegels.length) })}</p>
            </div>
            <div className="pw-bewijs">
              {tegels.map((t) => {
                const waarden = { percentage: w.bron_percentage, vast: nl(w.vastgesteld), metBron: nl(w.vastgesteld_met_bron), bronpaginas: w.bronpaginas !== null ? nl(w.bronpaginas) : "", wetsartikelen: w.wetsartikelen !== null ? nl(w.wetsartikelen) : "", wetteksten: w.wetteksten !== null ? nl(w.wetteksten) : "", controleurs: w.controleurs, metBronGetal: w.vastgesteld_met_bron };
                const basis = t.icoon === "bron" && !volledig && t.tekstDeels ? t.tekstDeels : t.tekst;
                const tekst = !nacht && t.tekstRegelmatig ? t.tekstRegelmatig : basis;
                const titel = !nacht && t.titelRegelmatig ? t.titelRegelmatig : t.titel;
                const getal = t.getal;
                return (
                  <article key={t.icoon} className="pw-kaart">
                    <Icoon naam={t.icoon} />
                    {getal && <span className="p tab getal">{vul(getal, waarden)}</span>}
                    <h3 className="p">{titel}</h3>
                    <p>{vul(tekst, waarden)}</p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {ok && w.wijzigingen.length > 0 && (
          <section aria-labelledby="wijz-kop" className="pw-sectie">
            <div className="pw-kopblok">
              <h2 id="wijz-kop" className="pw-sectiekop">{c.wijzigingen.titel}</h2>
              <p className="pw-lead">{vul(c.wijzigingen.intro, { n: w.wijzigingen_gevolgd ?? "" })}</p>
            </div>
            <div className="pw-wijz">
              {w.wijzigingen.map((k) => <Wijziging key={k.id} k={k} t={c.wijzigingen} />)}
            </div>
            <p className="pw-nagelezen"><span className="streep" aria-hidden="true" /><span><strong>{c.wijzigingen.naregel.kop}</strong> {c.wijzigingen.naregel.tekst}</span></p>
            <p className="pw-allelink"><Link href={c.wijzigingen.alleHref}>{c.wijzigingen.alle}</Link></p>
          </section>
        )}

        {doms.length > 0 && (
          <section aria-labelledby="dom-kop" className="pw-sectie">
            <div className="pw-kopblok">
              <h2 id="dom-kop" className="pw-sectiekop">{vul(c.domeinen.titel, { n: hoofd(telwoord(doms.length)) })}</h2>
              <p className="pw-lead">{c.domeinen.intro}</p>
            </div>
            <div className="pw-dom">
              {doms.map((d) => (
                <article key={d.id} className="pw-kaart">
                  <div className="kopje">
                    <Icoon naam={d.id} />
                    <div><h3 className="p">{d.naam}</h3><span className="land">{c.domeinen.land[d.landen.join("+")] ?? ""}</span></div>
                  </div>
                  <div className="tel">
                    <span><span className="p tab groot">{nl(d.parameters)}</span><span className="eenheid">{d.parameters === 1 ? c.domeinen.parameter : c.domeinen.parameters}</span></span>
                    <span><span className="p tab groot">{nl(d.grondslagen)}</span><span className="eenheid">{d.grondslagen === 1 ? c.domeinen.grondslag : c.domeinen.grondslagen}</span></span>
                  </div>
                  {c.domeinen.voorbeeld[d.id] && <p className="vb">{c.domeinen.voorbeeld[d.id]}</p>}
                </article>
              ))}
            </div>
          </section>
        )}

        <section id="zoeken" aria-labelledby="route-kop" className="pw-sectie" style={{ scrollMarginTop: 16 }}>
          <div className="pw-kopblok">
            <h2 id="route-kop" className="pw-sectiekop">{c.zoeken.titel}</h2>
            <p className="pw-lead">{c.zoeken.intro}</p>
          </div>
          <div className="pw-kaart pw-zoek">
            <PeilZoekBlok label={c.zoeken.label} placeholder={c.zoeken.placeholder} knop={c.zoeken.knop} uitleg={c.zoeken.uitleg} frameTitel={c.zoeken.frameTitel} leeswijzer={c.zoeken.leeswijzer} />
          </div>
          <div className="pw-route">
            {ok && w.tools.aantal !== null && (
              <article className="pw-kaart">
                <Icoon naam="rekenmachine" />
                <h3 className="p">{c.zoeken.tools.titel}</h3>
                <p>{c.zoeken.tools.voor} <strong className="tab">{vul(c.zoeken.tools.sterk, { n: w.tools.aantal })}</strong> {vul(c.zoeken.tools.na, { namen: lijstNamen(toolNamen, c.zoeken.tools.en) })}</p>
                <Link href={c.zoeken.tools.href} className="pw-knop rand">{c.zoeken.tools.knop}<span aria-hidden="true" style={{ fontSize: 20 }}>&#8250;</span></Link>
              </article>
            )}
            <article className="pw-kaart">
              <Icoon naam="boek" />
              <h3 className="p">{c.zoeken.abonnement.titel}</h3>
              <p>{c.zoeken.abonnement.tekst}</p>
              <a href={c.zoeken.abonnement.href} className="pw-knop vol">{c.zoeken.abonnement.knop}<span aria-hidden="true" style={{ fontSize: 20 }}>&#8250;</span></a>
            </article>
          </div>
        </section>

        <footer className="pw-voet">
          {ok && <span>{vul(c.voet.regel, { versie: w.versie ?? "", stand: datum(w.peildatum) })}</span>}
          <span className="links"><a href="#zoeken">{c.voet.zoeken}</a><Link href={c.voet.werkenHref}>{c.voet.werken}</Link></span>
        </footer>
      </div>
    </div>
  );
}
