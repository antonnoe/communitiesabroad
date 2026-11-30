import type { Metadata } from "next";
import Link from "next/link";
import "../manifest/toolkaart.css";
import "./peil.css";
import { getContent } from "@/lib/content";
import { datumLang, getPeilAantal, getToolIndex } from "@/lib/toolkaart";
import PeilZoekFrame from "@/components/peil-zoek-frame";
import KopieerBronregel from "@/components/kopieer-bronregel";
import PeilAankomstRegel from "@/components/peil-aankomst";
import {
  bewakingNiveau,
  controleLeeftijd,
  eerstvolgende,
  getPeilMutaties,
  getPeilOpen,
  getPeilWaarschuwer,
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
    bewakingBeperkt: string;
    bewakingVerstoord: string;
    versieregel: string;
  } & Record<string, string>;
  tellers: {
    titel: string;
    register: string;
    registerVerdeling: string;
    bedragen: string;
    bedragenVerdeling: string;
    gecontroleerd: string;
    gecontroleerdUitleg: string;
    gecontroleerdKort: string;
    mediaan: string;
    mediaanLabel: string;
    mediaanUitleg: string;
    tools: string;
    toolsLabel: string;
    toolsUitleg: string;
  };
  waarschuwer: {
    titel: string; tekst: string; bronnenOk: string; bronnenMislukt: string; aantalLabel: string; periode: string; periodeEen: string;
    gelezenLabel: string; gatenLabel: string; gatenLabelEen: string; geenGegevens: string; nul: string; bijgewerkt: string; bronBewaking: string;
  };
  signalen: {
    titel: string; afwijkend: string; afwijkendUitleg: string; verouderd: string; verouderdUitleg: string; veranderd: string; veranderdUitleg: string;
    gaatVeranderen: string; gaatVeranderenUitleg: string; tabelKop: string; kolomWaarde: string; kolomGeraakt: string; kolomStatus: string; statusAfwijkend: string; geenAfwijkend: string; gemetenOp: string; nietGemeten: string;
  };
  bewaking: { titel: string; tekst: string; kandidaten: string; waakpunten: string; regels: string; geen: string; naarBeheerder: string; herkomstNieuws: string; herkomstWijziging: string; terBeoordeling: string; geenGegevens: string };
  termen: { titel: string; lijst: { term: string; uitleg: string }[] };
  route: { titel: string; werktNu: string; volgt: string; stap: string; stappen: { titel: string; nu: string; volgt: string }[] };
  bronnen: { titel: string; overig: string; voet: string };
  voet: { stand: string };
  mutaties: {
    titel: string;
    tekst: string;
    perDatum: string;
    titelKomend: string;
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
    wordtOnbekendDatum: string;
    nogNietDefinitief: string;
    verwacht: string;
    verwachtNogNiet: string;
    eersteVan: string;
    bronregel: string;
    bronOntbreekt: string;
    toonVolledig: string;
    toonMinder: string;
    nieuwsbron: string;
    nieuwsbronUitleg: string;
    ramingUitleg: string;
    ongewijzigd: string;
    blijft: string;
    blijftVerwacht: string;
    volgensRegister: string;
    nieuwsbericht: string;
    wetsvoorstel: string;
    begrotingsstuk: string;
    volgensPeil: string;
    ongewijzigdBevestigd: string;
    meerOver: string;
    tot: string;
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
    kolomTool: string;
    kolomWaarden: string;
    kolomBijwerken: string;
    rekenwijzeNamen: string;
    automatisch: string;
    handmatig: string;
    zonderKaart: string;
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
  const leeftijd = open ? controleLeeftijd(open.verificaties, vandaag) : null;
  const komend = mutaties && mutaties.stand === "ok" ? eerstvolgende(mutaties.wijzigingen, vandaag, 6) : [];
  const laatsteKomend = komend.length ? komend[komend.length - 1].ingangsdatum : null;
  // De kop telt ALLE wijzigingen tot en met die laatste datum, niet alleen de getoonde regels.
  const aantalKomend = mutaties && laatsteKomend ? mutaties.wijzigingen.filter((x) => x.ingangsdatum !== null && x.ingangsdatum >= vandaag && x.ingangsdatum <= laatsteKomend).length : 0;
  const p = t.partners;
  const k = getContent<{ rekenwijzeLabel: string; rekenwijzeUitleg: string }>("toolkaart");
  const inControle = index.tools.filter((x) => x.rekenwijze === "nog in controle").length;

  const nu = new Date();
  const status = open?.bewaking.status;
  const niv = bewakingNiveau(status, nu);
  const bew = tijdstip(status?.bewaking_run ?? null);
  const chipTekst =
    niv.niveau === "groen"
      ? bew
        ? vul(bew.datum === vandaag ? t.kop.bewaaktVandaag : t.kop.bewaaktEerder, { tijd: bew.tijd, datum: datumLang(bew.datum) })
        : t.kop.bewakingBeperkt
      : `${niv.niveau === "oranje" ? t.kop.bewakingBeperkt : t.kop.bewakingVerstoord}${niv.reden ? `, ${t.kop[niv.reden]}` : ""}`;
  const reg = open?.tellers;
  const ws = waarschuwer && waarschuwer.stand === "ok" ? waarschuwer : null;
  const wDagen = ws?.dagen_gelezen ?? ws?.periode_dagen ?? null;
  const wBijgewerkt = tijdstip(ws?.bijgewerkt ?? null);
  const wMislukt = (ws?.bronnen ?? []).filter((x) => !x.gelukt).length;
  const bs = open?.bewaking.samenvatting ?? null;
  const af = open?.afwijkingen ?? null;
  const sg = open?.signalen ?? null;
  const toolsLijst = open?.tools
    ? [
        ...open.tools.lijst.map((x) => ({ naam: x.naam, aantal: x.aantal, slug: x.slug as string | null, automatisch: x.automatisch, datum: open.tools!.signaalroute.find((r) => r.naam === x.naam)?.datum ?? null })),
        ...open.tools.signaalroute.filter((r) => !r.heeft_toolkaart).map((r) => ({ naam: r.naam, aantal: r.aantal, slug: null as string | null, automatisch: true, datum: r.datum })),
      ].sort((x, y) => y.aantal - x.aantal || x.naam.localeCompare(y.naam, "nl"))
    : [];
  const bronMax = Math.max(1, ...(open?.bronnen?.lijst ?? []).map((x) => x.aantal), open?.bronnen?.overig ?? 0);
  const standDatum = datumLang(open?.peildatum ?? index.stand);
  const rekenNamen = index.tools.filter((x) => x.rekenwijze === "nog in controle").map((x) => x.naam).join(", ");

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
            <span className={`chip chip-${niv.niveau}`}>
              <span className="stip" aria-hidden="true" />
              {chipTekst}
            </span>
            <span className="chip chip-rustig">{vul(t.kop.versieregel, { versie: waarden.versie, versiedatum: waarden.versiedatum })}</span>
          </p>
          <div id="zoek" className="zoekanker">
            <PeilZoekFrame src="/manifest/peil-zoek.html" titel={t.kop.zoekTitel} />
          </div>
        </div>
      </section>

      <section className="gutter dash-kpi-sectie" aria-labelledby="peil-tellers">
        <div className="in">
          <h2 id="peil-tellers" className="verborgen">{t.tellers.titel}</h2>
          {open && reg ? (
            <ul className="kpis">
              <li>
                <b className="getal">{reg.register_totaal ?? reg.bedragen}</b>
                <span className="tl">{t.tellers.register}</span>
                <span className="tu">
                  {vul(t.tellers.registerVerdeling, {
                    fr: String(reg.register_per_land?.FR ?? reg.per_land.FR),
                    nl: String(reg.register_per_land?.NL ?? reg.per_land.NL),
                    xb: String(reg.register_per_land?.XB ?? reg.per_land.XB),
                  })}
                </span>
              </li>
              <li>
                <b className="getal">{reg.bedragen}</b>
                <span className="tl">{t.tellers.bedragen}</span>
                <span className="tu">
                  {vul(t.tellers.bedragenVerdeling, {
                    r: String(reg.register_per_status?.raming ?? 0),
                    t: String(reg.register_per_status?.te_verifieren ?? open.open.te_verifieren),
                    v: String(reg.register_per_status?.vervallen ?? 0),
                  })}{" "}
                  {vul(t.tellers.gecontroleerdKort, { g: String(reg.gecontroleerd) })}.
                </span>
              </li>
              <li>
                <b className="getal">{leeftijd?.mediaan ?? "-"} {t.tellers.mediaan}</b>
                <span className="tl">{t.tellers.mediaanLabel}</span>
                <span className="tu">{vul(t.tellers.mediaanUitleg, { n: String(leeftijd?.ouderDan90 ?? 0) })}</span>
              </li>
              <li>
                <b className="getal">{reg.tools}</b>
                <span className="tl">{t.tellers.tools}</span>
                <span className="tu">
                  {t.tellers.toolsLabel}.{" "}
                  <Link href={t.tools.knopHref}>{t.tellers.toolsUitleg}</Link>
                </span>
              </li>
            </ul>
          ) : (
            <p className="zacht">{t.waarschuwer.geenGegevens}</p>
          )}
        </div>
      </section>

      <section className="gutter dash-sectie" aria-labelledby="peil-waarschuwer">
        <div className="in">
          <div className="waarschuwer-kaart">
            <div className="waarschuwer-kop">
              <div className="waarschuwer-titel">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                <h2 id="peil-waarschuwer">{t.waarschuwer.titel}</h2>
              </div>
              {wBijgewerkt ? (
                <span className="waarschuwer-bijgewerkt">
                  <span className="stip stip-wit" aria-hidden="true" />
                  {vul(t.waarschuwer.bijgewerkt, { datum: wBijgewerkt.datum === vandaag ? "vandaag" : datumLang(wBijgewerkt.datum), tijd: wBijgewerkt.tijd })}
                </span>
              ) : null}
            </div>
            <div className="waarschuwer-lijf">
              <div className="waarschuwer-links">
                <p>{t.waarschuwer.tekst}</p>
                <ul className="bronchips">
                  {(ws?.bronnen ?? []).map((b) => (
                    <li key={b.naam} className={b.gelukt ? "bronchip" : "bronchip bronchip-mis"} title={b.gelukt ? t.waarschuwer.bronnenOk : t.waarschuwer.bronnenMislukt}>
                      {b.naam}
                      {b.gelukt ? "" : `, ${t.waarschuwer.bronnenMislukt}`}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="waarschuwer-rechts">
                {ws && ws.aantal_raakt_bedrag !== null ? (
                  <>
                    <div className="minitegel">
                      <b>{ws.aantal_raakt_bedrag}</b>
                      <span>
                        {t.waarschuwer.aantalLabel}
                        {wDagen ? `, ${wDagen === 1 ? t.waarschuwer.periodeEen : vul(t.waarschuwer.periode, { n: String(wDagen) })}` : ""}
                      </span>
                    </div>
                    <div className="minitegel">
                      <b>{ws.berichten_gelezen ?? "-"}</b>
                      <span>{t.waarschuwer.gelezenLabel}</span>
                    </div>
                    <div className="minitegel">
                      <b>{wMislukt}</b>
                      <span>{wMislukt === 1 ? t.waarschuwer.gatenLabelEen : t.waarschuwer.gatenLabel}</span>
                    </div>
                    {ws.aantal_raakt_bedrag === 0 ? <p className="minitegel-noot">{t.waarschuwer.nul}</p> : null}
                  </>
                ) : (
                  <b className="geen">{t.waarschuwer.geenGegevens}</b>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="gutter dash-sectie" aria-labelledby="peil-mutaties">
        <div className="in dash-twee">
          <div className="dash-breed">
            <div className="dash-kop">
              <h2 id="peil-mutaties">{t.mutaties.titelKomend}</h2>
              {laatsteKomend ? (
                <span className="dash-hint">{vul(t.mutaties.tot, { n: String(aantalKomend), datum: datumLang(laatsteKomend) })}</span>
              ) : null}
            </div>
            <p className="zacht smal">{t.mutaties.tekst}</p>
            {mutaties && mutaties.stand === "ok" ? (
              <>
                {aantalKomend > komend.length ? <p className="zacht klein-uitleg smal">{vul(t.mutaties.eersteVan, { n: String(komend.length) })}</p> : null}
                {komend.length > 0 ? (
                  <ol className="aankomst">
                    {komend.map((m) => (
                      <PeilAankomstRegel key={m.id} m={m} t={t.mutaties} meer={t.mutaties.meerOver} />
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
          <aside className="dash-smal" aria-labelledby="peil-bewaking">
            <h2 id="peil-bewaking">{t.bewaking.titel}</h2>
            {bs ? (
              <div className="bewaking-paneel">
                <p>{vul(t.bewaking.tekst, { k: String(bs.aantal_kandidaten ?? bs.kandidaten ?? 0), w: String(bs.aantal_waakpunten ?? bs.waakpunten ?? 0), b: String(bs.ter_beoordeling.length) })}</p>
                <div className="bewaking-tegels">
                  <div className="minitegel minitegel-wit"><b>{bs.aantal_kandidaten ?? bs.kandidaten ?? "-"}</b><span>{t.bewaking.kandidaten}</span></div>
                  <div className="minitegel minitegel-wit"><b>{bs.aantal_waakpunten ?? bs.waakpunten ?? "-"}</b><span>{t.bewaking.waakpunten}</span></div>
                  <div className="minitegel minitegel-wit"><b>{bs.ter_beoordeling.length}</b><span>{t.bewaking.naarBeheerder}</span></div>
                  <div className="minitegel minitegel-wit"><b>{bs.regels_toegevoegd ?? "-"}</b><span>{t.bewaking.regels}</span></div>
                </div>
                {bs.ter_beoordeling.length > 0 ? (
                  <div className="ter-beoordeling">
                    <span className="kleinkop">{t.bewaking.terBeoordeling}</span>
                    <ul className="ter-lijst">
                      {bs.ter_beoordeling.map((x, i) => (
                        <li key={`${x.naam}-${i}`}>
                          {x.naam} <span className="zacht">({x.herkomst === "nieuws" ? t.bewaking.herkomstNieuws : t.bewaking.herkomstWijziging})</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : (
              <p>{t.bewaking.geenGegevens}</p>
            )}
          </aside>
        </div>
      </section>

      <section className="gutter dash-sectie" aria-labelledby="peil-signalen">
        <div className="in">
          <h2 id="peil-signalen">{t.signalen.titel}</h2>
          {sg || af ? (
            <ul className="signaalkaarten">
              <li className="signaal signaal-rood">
                <b className="getal">{af ? af.aantoonbaar : "-"}</b>
                <span className="tl">{t.signalen.afwijkend}</span>
                <span className="tu">{af ? vul(t.signalen.afwijkendUitleg, { n: String(af.niet_te_meten), m: String(af.opgelost) }) : t.signalen.nietGemeten}</span>
              </li>
              <li className="signaal signaal-rood">
                <b className="getal">{sg?.verouderd ?? "-"}</b>
                <span className="tl">{t.signalen.verouderd}</span>
                <span className="tu">{t.signalen.verouderdUitleg}</span>
              </li>
              <li className="signaal signaal-oranje">
                <b className="getal">{sg?.veranderd ?? "-"}</b>
                <span className="tl">{t.signalen.veranderd}</span>
                <span className="tu">{t.signalen.veranderdUitleg}</span>
              </li>
              <li className="signaal signaal-oranje">
                <b className="getal">{sg?.gaat_veranderen ?? "-"}</b>
                <span className="tl">{t.signalen.gaatVeranderen}</span>
                <span className="tu">{t.signalen.gaatVeranderenUitleg}</span>
              </li>
            </ul>
          ) : (
            <p>{t.open.geenGegevens}</p>
          )}
          {af ? (
            <div className="tabelwrap">
              <table className="dash-tabel stapel">
                <caption className="verborgen">{t.signalen.tabelKop}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t.signalen.tabelKop}</th>
                    <th scope="col">{t.signalen.kolomGeraakt}</th>
                    <th scope="col">{t.signalen.kolomStatus}</th>
                  </tr>
                </thead>
                <tbody>
                  {af.lijst.length > 0 ? (
                    af.lijst.map((r) => (
                      <tr key={r.naam}>
                        <th scope="row">{r.naam}</th>
                        <td data-label={t.signalen.kolomGeraakt}>{r.tools.join(", ")}</td>
                        <td data-label={t.signalen.kolomStatus}>{t.signalen.statusAfwijkend}</td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={3}>{t.signalen.geenAfwijkend}</td></tr>
                  )}
                </tbody>
              </table>
              <p className="tabelvoet">{vul(t.signalen.gemetenOp, { datum: datumLang(af.gemeten_op) })} {t.open.toolWijktUitleg}</p>
            </div>
          ) : (
            <p className="zacht">{t.signalen.nietGemeten}</p>
          )}
          {open ? (
            <ul className="tellers drie dash-open">
              <li className="teller">
                <b className="getal">{open.open.te_verifieren}</b>
                <span className="tl">{t.open.teVerifieren}</span>
                <span className="tu">{t.open.teVerifierenUitleg}</span>
              </li>
              <li className="teller">
                <b className="getal">{leeftijd?.ouderDan90 ?? "-"}</b>
                <span className="tl">{t.open.oud}</span>
                <span className="tu">{t.open.oudUitleg}</span>
              </li>
            </ul>
          ) : null}
        </div>
      </section>

      <section className="gutter dash-sectie" aria-labelledby="peil-route">
        <div className="in">
          <div className="dash-kop">
            <h2 id="peil-route">{t.route.titel}</h2>
            <span className="dash-hint"><span className="blokje blokje-nu" aria-hidden="true" />{t.route.werktNu}<span className="blokje blokje-straks" aria-hidden="true" />{t.route.volgt}</span>
          </div>
          <ol className="route">
            {t.route.stappen.map((r, i) => (
              <li key={r.titel} className="routekaart">
                <span className="routenr">{t.route.stap} {i + 1}</span>
                <h3>{r.titel}</h3>
                <p className="route-nu"><span className="verborgen">{t.route.werktNu}: </span>{r.nu}</p>
                <p className="route-straks"><span className="verborgen">{t.route.volgt}: </span>{r.volgt}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="gutter dash-sectie" aria-labelledby="peil-t3">
        <div className="in dash-twee">
          <div className="dash-breed">
            <h2 id="peil-t3">{t.tools.titel}</h2>
            <p className="zacht smal">{t.tools.tekst}</p>
            {toolsLijst.length > 0 ? (
              <div className="tabelwrap">
                <table className="dash-tabel stapel">
                  <thead>
                    <tr>
                      <th scope="col">{t.tools.kolomTool}</th>
                      <th scope="col">{t.tools.kolomWaarden}</th>
                      <th scope="col">{t.tools.kolomBijwerken}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {toolsLijst.map((x) => (
                      <tr key={x.naam}>
                        <th scope="row">
                          {x.slug ? <Link href={`/manifest/tool/${x.slug}`}>{x.naam}</Link> : <>{x.naam} <span className="zacht">({t.tools.zonderKaart})</span></>}
                        </th>
                        <td data-label={t.tools.kolomWaarden}>{x.aantal}</td>
                        <td data-label={t.tools.kolomBijwerken}>{x.automatisch ? vul(t.tools.automatisch, { datum: x.datum ? datumLang(x.datum) : "-" }) : t.tools.handmatig}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {inControle > 0 ? (
              <div className="rwuitleg">
                <span className="label">{k.rekenwijzeLabel}</span>
                <p>{k.rekenwijzeUitleg}</p>
                <p>{vul(t.tools.rekenwijzeAantal, { n: String(inControle), m: String(index.tools.length) })} {vul(t.tools.rekenwijzeNamen, { namen: rekenNamen })}</p>
              </div>
            ) : null}
            <Link className="naartool" href={t.tools.knopHref}>
              {t.tools.knop} &rarr;
            </Link>
          </div>
          <aside className="dash-smal" aria-labelledby="peil-bronnen">
            <h2 id="peil-bronnen">{t.bronnen.titel}</h2>
            {open?.bronnen ? (
              <ul className="bronbalken">
                {[...open.bronnen.lijst, ...(open.bronnen.overig > 0 ? [{ naam: t.bronnen.overig, aantal: open.bronnen.overig }] : [])].map((b) => (
                  <li key={b.naam}>
                    <div className="bronrij"><span>{b.naam}</span><b>{b.aantal}</b></div>
                    <div className="balk" aria-hidden="true"><div style={{ width: `${Math.round((b.aantal / bronMax) * 100)}%` }} /></div>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="zacht klein-uitleg">{t.bronnen.voet}</p>
          </aside>
        </div>
      </section>

      <section className="gutter dash-sectie" aria-labelledby="peil-termen">
        <div className="in">
          <h2 id="peil-termen">{t.termen.titel}</h2>
          <dl className="termen">
            {t.termen.lijst.map((x) => (
              <div key={x.term}>
                <dt>{x.term}</dt>
                <dd>{x.uitleg}</dd>
              </div>
            ))}
          </dl>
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
          <p className="voorbehoud smal">{vul(t.voet.stand, { stand: standDatum, versie: waarden.versie, versiedatum: waarden.versiedatum })}</p>
        </div>
      </section>
    </div>
  );
}
