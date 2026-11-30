import type { Metadata } from "next";
import Link from "next/link";
import "../manifest/toolkaart.css";
import "./peil.css";
import { getContent } from "@/lib/content";
import { datumLang, getPeilAantal, getToolIndex } from "@/lib/toolkaart";
import PeilZoekFrame from "@/components/peil-zoek-frame";
import KopieerBronregel from "@/components/kopieer-bronregel";
import PeilMutatieRegel from "@/components/peil-mutatie";
import {
  controleLeeftijd,
  eerstvolgende,
  getPeilMutaties,
  getPeilOpen,
  getPeilWaarschuwer,
  perIngangsdatum,
  tijdstip,
  vandaagIso,
} from "@/lib/peil-open";

// De pagina rekent met "vandaag" (mediaan, 90 dagen, eerstvolgende wijzigingen); elk uur vernieuwen.
export const revalidate = 3600;

interface PeilTekst {
  metadata: { title: string; description: string };
  kop: {
    beeld?: string;
    bovenregel: string;
    titel: string;
    tekst: string;
    zoekTitel: string;
    bewaaktVandaag: string;
    bewaaktEerder: string;
    versieregel: string;
  };
  tellers: {
    titel: string;
    bedragen: string;
    bedragenVerdeling: string;
    gecontroleerd: string;
    gecontroleerdUitleg: string;
    mediaan: string;
    mediaanLabel: string;
    mediaanUitleg: string;
    tools: string;
    toolsLabel: string;
    toolsUitleg: string;
  };
  waarschuwer: { titel: string; tekst: string; aantalLabel: string; geenGegevens: string; nul: string; bijgewerkt: string; bronBewaking: string };
  mutaties: {
    titel: string;
    tekst: string;
    perDatum: string;
    een: string;
    meer: string;
    alle: string;
    alleHref: string;
    leeg: string;
    geenGegevens: string;
    faseA: string;
    faseB: string;
    faseC: string;
    datumOnbekend: string;
    nu: string;
    wordt: string;
    wordtOnbekend: string;
    bronregel: string;
    bronOntbreekt: string;
    toonVolledig: string;
    ramingUitleg: string;
    bronLabel: string;
    controleEen: string;
    controleMeer: string;
    akkoord: string;
    geenControles: string;
    fasen: string;
    plf: string;
  };
  open: {
    titel: string;
    tekst: string;
    teVerifieren: string;
    teVerifierenUitleg: string;
    toolWijkt: string;
    toolWijktUitleg: string;
    toolWijktGemeten: string;
    toolWijktOpnieuw: string;
    oud: string;
    oudUitleg: string;
    geenGegevens: string;
  };
  werking: {
    titel: string;
    stappen: { titel: string; tekst: string }[];
    link: string;
    linkHref: string;
  };
  tools: {
    titel: string;
    tekst: string;
    knop: string;
    knopHref: string;
    rekenwijzeAantal: string;
  };
  wijzigingen: { titel: string; versie: string };
  partners: {
    bovenregel: string;
    titel: string;
    tekst: string;
    bronTitel: string;
    bronregel: string;
    kopieer: string;
    gekopieerd: string;
    terugval: string;
    licentieTitel: string;
    licentie: string;
    licentieLink: string;
    licentieHref: string;
    apiTitel: string;
    api: { voor: string; pad: string; midden: string; padIndex: string; padToolVoor: string; padTool: string; na: string };
    samenTitel: string;
    samenTekst: string;
    samenLink: string;
    samenHref: string;
    voorbehoud: string;
  };
}

export function generateMetadata(): Metadata {
  const t = getContent<PeilTekst>("peil").metadata;
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: "/peil" },
  };
}

function vul(tekst: string, waarden: Record<string, string>): string {
  return tekst.replace(/\{(\w+)\}/g, (m, k) => waarden[k] ?? m);
}

export default function PeilPage() {
  const t = getContent<PeilTekst>("peil");
  const index = getToolIndex();
  const wijzigingen = index.wijzigingen ?? [];
  const waarden = {
    versie: index.versie,
    versiedatum: datumLang(index.versiedatum),
    stand: datumLang(index.stand),
  };
  const vandaag = vandaagIso();
  const open = getPeilOpen();
  const mutaties = getPeilMutaties();
  const waarschuwer = getPeilWaarschuwer();
  const bew = tijdstip(open?.bewaking.laatste_run ?? null);
  const leeftijd = open ? controleLeeftijd(open.verificaties, vandaag) : null;
  // Het aantal afwijkingen staat er alleen met een meetdatum van minder dan 8 dagen geleden; anders "wordt opnieuw gemeten".
  const meetDag = open?.open.tool_wijkt_af_gemeten_op ?? null;
  const meetLeeftijd = meetDag ? Math.floor((Date.parse(String(vandaag).slice(0, 10) + "T00:00:00Z") - Date.parse(meetDag + "T00:00:00Z")) / 86400000) : null;
  const toolWijktVers = open?.open.tool_wijkt_af != null && meetLeeftijd !== null && meetLeeftijd >= 0 && meetLeeftijd < 8;
  const komend = mutaties && mutaties.stand === "ok" ? eerstvolgende(mutaties.wijzigingen, vandaag, 6) : [];
  const datums = mutaties && mutaties.stand === "ok" ? perIngangsdatum(mutaties.wijzigingen, vandaag, 3) : [];
  const p = t.partners;
  const k = getContent<{ rekenwijzeLabel: string; rekenwijzeUitleg: string }>("toolkaart");
  const inControle = index.tools.filter((x) => x.rekenwijze === "nog in controle").length;

  return (
    <div className="tk pl">
      {t.kop.beeld && (
        <div className="kopbeeld" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.kop.beeld} alt="" width={1448} height={1086} fetchPriority="high" />
        </div>
      )}
      <section className="zoekkop gutter" aria-labelledby="peil-t1">
        <div className="in">
          <p className="bovenregel">{t.kop.bovenregel}</p>
          <h1 id="peil-t1">{t.kop.titel}</h1>
          <p className="zacht smal">{t.kop.tekst}</p>
          <p className="live">
            {bew ? (
              <span className="chip">
                <span className="stip" aria-hidden="true" />
                {vul(bew.datum === vandaag ? t.kop.bewaaktVandaag : t.kop.bewaaktEerder, { tijd: bew.tijd, datum: datumLang(bew.datum) })}
              </span>
            ) : null}
            <span className="chip chip-rustig">{vul(t.kop.versieregel, { versie: waarden.versie, versiedatum: waarden.versiedatum })}</span>
          </p>
          <div id="zoek" className="zoekanker">
            <PeilZoekFrame src="/manifest/peil-zoek.html" titel={t.kop.zoekTitel} />
          </div>
        </div>
      </section>


      <section className="blok gutter" aria-labelledby="peil-tellers">
        <div className="in">
          <h2 id="peil-tellers" className="verborgen">{t.tellers.titel}</h2>
          {open ? (
            <ul className="tellers">
              <li className="teller">
                <b className="getal">{open.tellers.bedragen}</b>
                <span className="tl">{t.tellers.bedragen}</span>
                <span className="tu">
                  {vul(t.tellers.bedragenVerdeling, {
                    fr: String(open.tellers.per_land.FR),
                    nl: String(open.tellers.per_land.NL),
                    xb: String(open.tellers.per_land.XB),
                  })}
                </span>
              </li>
              <li className="teller">
                <b className="getal">{open.tellers.gecontroleerd}</b>
                <span className="tl">{t.tellers.gecontroleerd}</span>
                <span className="tu">{vul(t.tellers.gecontroleerdUitleg, { n: String(open.tellers.bedragen), m: String(open.tellers.bedragen - open.tellers.gecontroleerd) })}</span>
              </li>
              <li className="teller">
                <b className="getal">{leeftijd?.mediaan ?? "-"}</b>
                <span className="tl">
                  {t.tellers.mediaan}, {t.tellers.mediaanLabel}
                </span>
                <span className="tu">{t.tellers.mediaanUitleg}</span>
              </li>
              <li className="teller">
                <b className="getal">{open.tellers.tools}</b>
                <span className="tl">{t.tellers.tools}</span>
                <span className="tu">{t.tellers.toolsLabel}</span>
                <span className="tu">
                  <Link href={t.tools.knopHref}>{t.tellers.toolsUitleg}</Link>
                </span>
              </li>
            </ul>
          ) : (
            <p className="zacht">{t.waarschuwer.geenGegevens}</p>
          )}
        </div>
      </section>

      <section className="waarschuwer gutter" aria-labelledby="peil-waarschuwer">
        <div className="in waarschuwer-in">
          <div>
            <h2 id="peil-waarschuwer">{t.waarschuwer.titel}</h2>
            <p>{t.waarschuwer.tekst}</p>
          </div>
          <div className="waarschuwer-getal">
            {waarschuwer && waarschuwer.stand === "ok" && waarschuwer.aantal_raakt_bedrag !== null ? (
              <>
                <b className="groot">{waarschuwer.aantal_raakt_bedrag}</b>
                <span>{t.waarschuwer.aantalLabel}</span>
                {waarschuwer.aantal_raakt_bedrag === 0 ? <span className="nul">{t.waarschuwer.nul}</span> : null}
                {waarschuwer.bijgewerkt ? (
                  <span className="klein">
                    {vul(t.waarschuwer.bijgewerkt, { datum: datumLang(tijdstip(waarschuwer.bijgewerkt)?.datum ?? null) })}
                    {waarschuwer.bron === "bewaking" ? `. ${t.waarschuwer.bronBewaking}` : ""}
                  </span>
                ) : null}
              </>
            ) : (
              <b className="geen">{t.waarschuwer.geenGegevens}</b>
            )}
          </div>
        </div>
      </section>

      <section className="blok gutter" aria-labelledby="peil-mutaties">
        <div className="in">
          <h2 id="peil-mutaties">{t.mutaties.titel}</h2>
          <p className="zacht smal">{t.mutaties.tekst}</p>
          {mutaties && mutaties.stand === "ok" ? (
            <>
              {datums.length > 0 ? (
                <ul className="datumtellers">
                  {datums.map((d) => (
                    <li key={d.datum}>
                      <b>{d.aantal}</b>{" "}
                      {vul(t.mutaties.perDatum, { wijzigingen: d.aantal === 1 ? t.mutaties.een : t.mutaties.meer, datum: datumLang(d.datum) })}
                    </li>
                  ))}
                </ul>
              ) : null}
              {komend.length > 0 ? (
                <ol className="muts">
                  {komend.map((m) => (
                    <PeilMutatieRegel key={m.id} m={m} t={t.mutaties} />
                  ))}
                </ol>
              ) : (
                <p>{t.mutaties.leeg}</p>
              )}
              <p className="zacht klein-uitleg smal">{t.mutaties.fasen}</p>
              <p className="zacht klein-uitleg smal">{t.mutaties.plf}</p>
              <Link className="naartool" href={t.mutaties.alleHref}>
                {vul(t.mutaties.alle, { n: String(mutaties.aantal) })} &rarr;
              </Link>
            </>
          ) : (
            <p>{t.mutaties.geenGegevens}</p>
          )}
        </div>
      </section>

      <section className="blok gutter" aria-labelledby="peil-open">
        <div className="in">
          <h2 id="peil-open">{t.open.titel}</h2>
          <p className="zacht smal">{t.open.tekst}</p>
          {open ? (
            <ul className="tellers drie">
              <li className="teller">
                <b className="getal">{open.open.te_verifieren}</b>
                <span className="tl">{t.open.teVerifieren}</span>
                <span className="tu">{t.open.teVerifierenUitleg}</span>
              </li>
              <li className="teller">
                {toolWijktVers ? (
                  <>
                    <b className="getal">{open.open.tool_wijkt_af}</b>
                    <span className="tl">{t.open.toolWijkt}</span>
                    <span className="tu">{t.open.toolWijktUitleg} {t.open.toolWijktGemeten.replace("{datum}", datumLang(open.open.tool_wijkt_af_gemeten_op ?? null))}</span>
                  </>
                ) : (
                  <>
                    <b className="getal">-</b>
                    <span className="tl">{t.open.toolWijkt}</span>
                    <span className="tu">{t.open.toolWijktOpnieuw}</span>
                  </>
                )}
              </li>
              <li className="teller">
                <b className="getal">{leeftijd?.ouderDan90 ?? "-"}</b>
                <span className="tl">{t.open.oud}</span>
                <span className="tu">{t.open.oudUitleg}</span>
              </li>
            </ul>
          ) : (
            <p>{t.open.geenGegevens}</p>
          )}
        </div>
      </section>

      <section className="blok gutter" aria-labelledby="peil-t2">
        <div className="in">
          <h2 id="peil-t2">{t.werking.titel}</h2>
          <ol className="stappen smal">
            {t.werking.stappen.map((s) => (
              <li key={s.titel}>
                <h3>{s.titel}</h3>
                <p>{s.tekst}</p>
              </li>
            ))}
          </ol>
          <Link className="naartool" href={t.werking.linkHref}>
            {t.werking.link} &rarr;
          </Link>
        </div>
      </section>

      <section className="blok gutter" aria-labelledby="peil-t3">
        <div className="in">
          <h2 id="peil-t3">{t.tools.titel}</h2>
          <p className="zacht smal">{t.tools.tekst}</p>
          {inControle > 0 ? (
            <div className="rwuitleg">
              <span className="label">{k.rekenwijzeLabel}</span>
              <p>{k.rekenwijzeUitleg}</p>
              <p>{vul(t.tools.rekenwijzeAantal, { n: String(inControle), m: String(index.tools.length) })}</p>
            </div>
          ) : null}
          <Link className="naartool" href={t.tools.knopHref}>
            {t.tools.knop} &rarr;
          </Link>
        </div>
      </section>

      {wijzigingen.length > 0 ? (
        <section className="blok gutter" aria-labelledby="peil-t4">
          <div className="in">
            <h2 id="peil-t4">{t.wijzigingen.titel}</h2>
            <ul className="wijz">
              {wijzigingen.map((w) => (
                <li key={`${w.versie}-${w.datum}`}>
                  <span className="wanneer">
                    <b>{datumLang(w.datum)}</b>
                    {t.wijzigingen.versie} {w.versie}
                  </span>
                  <span>{w.samenvatting}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="partner gutter" aria-labelledby="peil-t5">
        <div className="in">
          <p className="bovenregel">{p.bovenregel}</p>
          <h2 id="peil-t5">{p.titel}</h2>
          <p className="smal">{p.tekst}</p>
          <div className="vakken">
            <div className="vak bronregel">
              <h3>{p.bronTitel}</h3>
              <KopieerBronregel
                tekst={vul(p.bronregel, waarden)}
                knop={p.kopieer}
                gekopieerd={p.gekopieerd}
                terugval={p.terugval}
              />
            </div>
            <div className="vak">
              <h3>{p.licentieTitel}</h3>
              <p>
                {p.licentie}{" "}
                <a href={p.licentieHref} rel="noopener noreferrer">
                  {p.licentieLink}
                </a>
              </p>
            </div>
            <div className="vak">
              <h3>{p.apiTitel}</h3>
              <p>
                {vul(p.api.voor, { aantal: String(getPeilAantal()) })}{" "}
                <a className="pad" href={p.api.pad}>{p.api.pad}</a>. {p.api.midden}{" "}
                <a className="pad" href={p.api.padIndex}>{p.api.padIndex}</a> {p.api.padToolVoor} <span className="pad">{p.api.padTool}</span>. {p.api.na}
              </p>
            </div>
            <div className="vak">
              <h3>{p.samenTitel}</h3>
              <p>{p.samenTekst}</p>
              <Link className="verder" href={p.samenHref}>
                {p.samenLink} &rarr;
              </Link>
            </div>
          </div>
          <p className="voorbehoud smal">{p.voorbehoud}</p>
        </div>
      </section>
    </div>
  );
}
