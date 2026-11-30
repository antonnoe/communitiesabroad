import { datumLang } from "@/lib/toolkaart";
import { bronLabel, nietBreken, ramingLabel, type Mutatie } from "@/lib/peil-open";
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
  nogNietDefinitief: string;
  verwacht: string;
  verwachtNogNiet: string;
  bronregel: string;
  bronOntbreekt: string;
  toonVolledig: string;
  toonMinder: string;
  nieuwsbron: string;
  nieuwsbericht: string;
  nieuwsbronUitleg: string;
  ramingUitleg: string;
  controleEen: string;
  controleMeer: string;
  akkoord: string;
  geenControles: string;
}

const KORT = 120;

/** Eerste zin van een toelichting, ingekort, voor de compacte regels. */
export function eersteZin(tekst: string, max = 170): string {
  const z = tekst.split(/(?<=[.?!])\s+(?=[A-ZÉ])/)[0] ?? "";
  if (z.length <= max) return z;
  return `${z.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

// Eén regel van het mutatierapport, opgemaakt als kaart. Hoofdtekst: de naam van het bedrag, de huidige en de nieuwe waarde.
// Een regel die zelf zegt dat er niets verandert (ongewijzigd) toont de badge "Ongewijzigd" en "Blijft: <huidige waarde>".
/** Toevoeging achter de nieuwe waarde: "(verwacht)" bij een secundaire bron of raming, "(nog niet definitief)" bij een aangekondigde wijziging. */
export function wordtToevoeging(m: Mutatie, t: MutatieTeksten): string {
  const verwacht = m.bronsoort === "secundair" || m.bronsoort === "raming";
  if (verwacht && m.fase === "a") return t.verwachtNogNiet;
  if (verwacht) return t.verwacht;
  return m.fase === "a" ? t.nogNietDefinitief : "";
}

export default function PeilMutatieRegel({ m, t, metControles = false, ongewijzigd = false }: { m: Mutatie; t: MutatieTeksten; metControles?: boolean; ongewijzigd?: boolean }) {
  const bevestigd = m.controles.filter((c) => c.uitkomst === "bevestigd").length;
  const fase = ongewijzigd ? t.ongewijzigd : { a: t.faseA, b: t.faseB, c: t.faseC }[m.fase];
  const faseKlasse = ongewijzigd ? "fase-0" : `fase-${m.fase}`;
  const toelichting = nietBreken(ramingLabel(m.tekst, t.ramingUitleg));
  const nu = m.nu ?? null;
  const nuLang = nu !== null && nu.length > KORT;
  const label = bronLabel(m.bron_url, m.bronsoort);
  // Ongewijzigd: bij een secundaire bron of raming is het een verwachting ("Blijft naar verwachting"), nooit een feit.
  const verwachtBlijft = m.bronsoort === "secundair" || m.bronsoort === "raming";
  const blijftLabel = verwachtBlijft ? t.blijftVerwacht : t.blijft;
  const volgensRegister = m.volgens_register === true;
  return (
    <li className="mut" id={m.id}>
      <div className="mut-wanneer">
        <b>{m.ingangsdatum ? nietBreken(datumLang(m.ingangsdatum)) : t.datumOnbekend}</b>
        <span className={`fase ${faseKlasse}`}>{fase}</span>
      </div>
      <div className="mut-tekst">
        <h3>{m.naam}</h3>
        {nu !== null ? (
          nuLang ? (
            <PeilNu label={ongewijzigd ? blijftLabel : t.nu} tekst={nietBreken(nu)} kort={nietBreken(nu.slice(0, KORT).replace(/\s+\S*$/, ""))} meer={t.toonVolledig} minder={t.toonMinder} />
          ) : (
            <p className="mut-waarde">
              {ongewijzigd ? blijftLabel : t.nu} <b>{nietBreken(nu)}</b>
            </p>
          )
        ) : null}
        {ongewijzigd ? null : (
          <p className="mut-waarde">
            {t.wordt} <b>{nietBreken(m.nieuwe_waarde ?? t.wordtOnbekend)}</b>
            {m.nieuwe_waarde && wordtToevoeging(m, t) ? <span className="zacht"> {wordtToevoeging(m, t)}</span> : null}
          </p>
        )}
        {ongewijzigd && volgensRegister ? <p className="mut-toelichting">{t.volgensRegister}</p> : null}
        {toelichting ? <p className="mut-toelichting">{toelichting}</p> : null}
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
            <span className="nieuwsbron">{label === "nieuwsbron" ? t.nieuwsbron : t.nieuwsbericht}</span> {label === "nieuwsbron" ? t.nieuwsbronUitleg : ""}
          </p>
        ) : null}
        {metControles ? (
          <p className="mut-controle">
            {bevestigd > 0
              ? `${bevestigd} ${bevestigd === 1 ? t.controleEen : t.controleMeer}${m.akkoord ? `, ${t.akkoord}` : ""}`
              : t.geenControles}
          </p>
        ) : null}
      </div>
    </li>
  );
}
