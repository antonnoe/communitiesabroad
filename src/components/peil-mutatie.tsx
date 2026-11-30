import { datumLang } from "@/lib/toolkaart";
import type { Mutatie } from "@/lib/peil-open";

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
  ramingUitleg: string;
  controleEen: string;
  controleMeer: string;
  akkoord: string;
  geenControles: string;
}

const KORT = 120;

// Eén regel van het mutatierapport. Hoofdtekst: de naam van het bedrag, de huidige en de nieuwe waarde.
// De juridische omschrijving en de wetsverwijzing staan in de bronregel, in kleinere tekst.
// De fase staat altijd als woord in het label, nooit alleen als kleur.
export default function PeilMutatieRegel({ m, t, metControles = false }: { m: Mutatie; t: MutatieTeksten; metControles?: boolean }) {
  const bevestigd = m.controles.filter((c) => c.uitkomst === "bevestigd").length;
  const fase = { a: t.faseA, b: t.faseB, c: t.faseC }[m.fase];
  const toelichting = m.tekst.replace(/\(raming\)/gi, `(${t.ramingUitleg})`);
  const nu = m.nu ?? null;
  const nuLang = nu !== null && nu.length > KORT;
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
                {t.nu} <b>{nu.slice(0, KORT).replace(/\s+\S*$/, "")}…</b> <span className="mut-meer">{t.toonVolledig}</span>
              </summary>
              <p>{nu}</p>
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
        <p className="mut-bron">
          <span>{t.bronregel}</span> {toelichting}{" "}
          {m.bron_url ? (
            <a href={m.bron_url} target="_blank" rel="noopener noreferrer">
              {m.bron_naam ?? t.bronOntbreekt}
            </a>
          ) : (
            <span>{m.bron_naam ?? t.bronOntbreekt}</span>
          )}
          {metControles ? (
            <span className="mut-controle">
              {bevestigd > 0
                ? `${bevestigd} ${bevestigd === 1 ? t.controleEen : t.controleMeer}${m.akkoord ? `, ${t.akkoord}` : ""}`
                : t.geenControles}
            </span>
          ) : null}
        </p>
      </div>
    </li>
  );
}
