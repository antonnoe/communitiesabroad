import { datumLang } from "@/lib/toolkaart";
import { ramingLabel, type Mutatie } from "@/lib/peil-open";

export interface MutatieTeksten {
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
  toonMinder: string;
  nieuwsbron: string;
  nieuwsbronUitleg: string;
  ramingUitleg: string;
  controleEen: string;
  controleMeer: string;
  akkoord: string;
  geenControles: string;
}

const KORT = 120;

// Eén regel van het mutatierapport, opgemaakt als kaart. Hoofdtekst: de naam van het bedrag, de huidige en de nieuwe waarde.
// De toelichting en de bron staan eronder, de bron op een eigen regel. De fase staat altijd als woord in het label, nooit alleen als kleur.
// Een secundaire bron (nieuwsbericht) krijgt het label "nieuwsbron" en telt nooit als officiële bron.
export default function PeilMutatieRegel({ m, t, metControles = false }: { m: Mutatie; t: MutatieTeksten; metControles?: boolean }) {
  const bevestigd = m.controles.filter((c) => c.uitkomst === "bevestigd").length;
  const fase = { a: t.faseA, b: t.faseB, c: t.faseC }[m.fase];
  const toelichting = ramingLabel(m.tekst, t.ramingUitleg);
  const nu = m.nu ?? null;
  const nuLang = nu !== null && nu.length > KORT;
  const nieuwsbron = m.bronsoort === "secundair";
  return (
    <li className="mut">
      <div className="mut-wanneer">
        <b>{m.ingangsdatum ? datumLang(m.ingangsdatum) : t.datumOnbekend}</b>
        <span className={`fase fase-${m.fase}`}>{fase}</span>
      </div>
      <div className="mut-tekst">
        <h3>{m.naam}</h3>
        {nu !== null ? (
          nuLang ? (
            <details className="mut-nu">
              <summary>
                <span className="mut-kort">
                  {t.nu} <b>{nu.slice(0, KORT).replace(/\s+\S*$/, "")}…</b>
                </span>
                <span className="mut-meer mut-meer-dicht">{t.toonVolledig}</span>
                <span className="mut-meer mut-meer-open">{t.toonMinder}</span>
              </summary>
              <p className="mut-waarde">
                {t.nu} <b>{nu}</b>
              </p>
            </details>
          ) : (
            <p className="mut-waarde">
              {t.nu} <b>{nu}</b>
            </p>
          )
        ) : null}
        <p className="mut-waarde">
          {t.wordt} <b>{m.nieuwe_waarde ?? t.wordtOnbekend}</b>
        </p>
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
          {nieuwsbron ? (
            <span className="nieuwsbron" title={t.nieuwsbronUitleg}>
              {t.nieuwsbron}, {t.nieuwsbronUitleg}
            </span>
          ) : null}
        </p>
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
