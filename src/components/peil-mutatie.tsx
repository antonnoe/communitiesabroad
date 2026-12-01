import { datumLang } from "@/lib/toolkaart";
import { bronLabel, nietBreken, ramingLabel, type Mutatie } from "@/lib/peil-open";
import { eersteZin as eersteZinGedeeld, isDatumParameter, statusVan, toelichtingTekst, wordtToevoeging as wordtToevoegingGedeeld } from "../../scripts/peil-weergave.mjs";
import PeilNu from "@/components/peil-nu";

export interface MutatieTeksten {
  faseA: string;
  faseB: string;
  faseC: string;
  ongewijzigd: string;
  blijft: string;
  blijftVerwacht: string;
  volgensRegister: string;
  datumOnbekend: string;
  nu: string;
  wordt: string;
  wordtOnbekend: string;
  wordtOnbekendDatum: string;
  nogNietDefinitief: string;
  verwacht: string;
  verwachtNogNiet: string;
  bronregel: string;
  bronOntbreekt: string;
  toonVolledig: string;
  toonMinder: string;
  nieuwsbron: string;
  nieuwsbericht: string;
  wetsvoorstel: string;
  begrotingsstuk: string;
  volgensPeil: string;
  ongewijzigdBevestigd: string;
  nieuwsbronUitleg: string;
  ramingUitleg: string;
  controleEen: string;
  controleMeer: string;
  controleTwee: string;
  controleOnder: string;
  vastgesteldEenAkkoord: string;
  was: string;
  nuKlein: string;
  akkoord: string;
  geenControles: string;
}

const KORT = 120;

/** Eerste zin van een toelichting, ingekort voor de compacte regels. */
export const eersteZin: (tekst: string, max?: number) => string = eersteZinGedeeld;

/** Toevoeging achter de nieuwe waarde: "(verwacht)" bij een secundaire bron of raming, "(nog niet definitief)" bij een aangekondigde wijziging; niets naast "(voorlopig)". */
export const wordtToevoeging: (m: Mutatie, t: MutatieTeksten) => string = wordtToevoegingGedeeld;

export default function PeilMutatieRegel({ m, t, metControles = false, ongewijzigd = false, zonderDatum = false, titels }: { m: Mutatie; t: MutatieTeksten; metControles?: boolean; ongewijzigd?: boolean; zonderDatum?: boolean; titels?: Record<string, string> }) {
  // Titel uit de titelmap van content/peil.md (bijvoorbeeld AOW "per partner" in gewone taal), anders de naam uit de export.
  const naam = (titels?.[m.parameter] ?? m.naam).replace("{jaar}", (m.ingangsdatum ?? "").slice(0, 4));
  // Een wijziging die is ingegaan en door Peil is ingevoerd (fase c): "Was <oud>, nu <nieuw>" in plaats van twee keer dezelfde waarde.
  const ingegaan = !ongewijzigd && m.fase === "c" && Boolean(m.nieuwe_waarde);
  const bevestigd = m.controles.filter((c) => c.uitkomst === "bevestigd").length;
  const status: string = m.status ?? statusVan(m, ongewijzigd);
  const fase = ongewijzigd ? t.ongewijzigd : status;
  const faseKlasse = ongewijzigd || /[.;]/.test(status) ? "fase-0" : `fase-${m.fase}`;
  const toelichting = nietBreken(ramingLabel(toelichtingTekst(m), t.ramingUitleg));
  const nu = m.nu ?? null;
  const nuLang = nu !== null && nu.length > KORT;
  const label = bronLabel(m);
  const labelTekst = label ? { nieuwsbron: t.nieuwsbron, nieuwsbericht: t.nieuwsbericht, wetsvoorstel: t.wetsvoorstel, begrotingsstuk: t.begrotingsstuk }[label] : null;
  // Ongewijzigd: bij een secundaire bron of raming is het een verwachting ("Blijft naar verwachting"), nooit een feit.
  const verwachtBlijft = m.bronsoort === "secundair" || m.bronsoort === "raming";
  const blijftLabel = verwachtBlijft ? t.blijftVerwacht : t.blijft;
  const volgensRegister = m.volgens_register === true;
  return (
    <li className="mut" id={m.id}>
      <div className="mut-wanneer">
        {m.ingangsdatum ? <b>{nietBreken(datumLang(m.ingangsdatum))}</b> : zonderDatum ? null : <b>{t.datumOnbekend}</b>}
        <span className={`fase ${faseKlasse}${!ongewijzigd && /[.;]/.test(status) ? " fase-zin" : ""}`}>{fase}</span>
      </div>
      <div className="mut-tekst">
        <h3>{naam}</h3>
        {ingegaan ? (
          <p className="mut-waarde">
            {m.vorige_waarde ? <>{t.was} <b>{nietBreken(m.vorige_waarde)}</b>, {t.nuKlein} </> : <>{t.nu} </>}<b>{nietBreken(m.nieuwe_waarde ?? "")}</b>
          </p>
        ) : nu !== null ? (
          nuLang ? (
            <PeilNu label={ongewijzigd ? blijftLabel : t.nu} tekst={nietBreken(nu)} kort={nietBreken(nu.slice(0, KORT).replace(/\s+\S*$/, ""))} meer={t.toonVolledig} minder={t.toonMinder} />
          ) : (
            <p className="mut-waarde">
              {ongewijzigd ? blijftLabel : t.nu} <b>{nietBreken(nu)}</b>
            </p>
          )
        ) : null}
        {ongewijzigd || ingegaan || m.datum_staat_vast ? null : (
          <p className="mut-waarde">
            {t.wordt} <b>{nietBreken(m.nieuwe_waarde ?? (isDatumParameter(m.parameter) ? t.wordtOnbekendDatum : t.wordtOnbekend))}</b>
            {m.nieuwe_waarde && wordtToevoeging(m, t) ? <span className="zacht"> {wordtToevoeging(m, t)}</span> : null}
          </p>
        )}
        {toelichting ? toelichting.split(/\s(?=Daarnaast ligt wetsvoorstel)/).map((deel, i) => <p key={i} className="mut-toelichting">{deel}</p>) : null}
        <p className="mut-bron">
          <span>{t.bronregel}</span>{" "}
          {m.bron_url ? (
            <a href={m.bron_url} target="_blank" rel="noopener noreferrer">
              {m.bron_naam ?? t.bronOntbreekt}
            </a>
          ) : (
            <span>{m.bron_naam ?? t.bronOntbreekt}</span>
          )}
        </p>
        {label ? (
          <p className="nieuwsbron-regel">
            <span className="nieuwsbron">{labelTekst}</span> {label === "nieuwsbron" ? t.nieuwsbronUitleg : ""}
          </p>
        ) : null}
        {metControles ? (
          <p className="mut-controle">
            {bevestigd > 0
              ? ongewijzigd
                ? `${t.ongewijzigdBevestigd}: ${bevestigd} ${bevestigd === 1 ? t.controleEen : t.controleMeer}${m.akkoord ? `, ${t.akkoord}` : ""}`
                : m.fase === "b" && (m.controleurs ?? 0) < 2 && m.akkoord
                  ? t.vastgesteldEenAkkoord
                  : `${(m.controleurs ?? 0) >= 2 ? t.controleTwee : t.controleOnder}${m.akkoord ? `, ${t.akkoord}` : ""}`
              : ongewijzigd ? (volgensRegister ? (m.bron_niet_gelezen ? `${t.volgensRegister.replace(/\.$/, "")}: ${m.bron_niet_gelezen}.` : t.volgensRegister) : t.volgensPeil) : t.geenControles}
          </p>
        ) : null}
      </div>
    </li>
  );
}
