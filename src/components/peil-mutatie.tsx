import { datumLang } from "@/lib/toolkaart";
import type { Mutatie } from "@/lib/peil-open";

export interface MutatieTeksten {
  faseA: string;
  faseB: string;
  faseC: string;
  datumOnbekend: string;
  wordt: string;
  bronOntbreekt: string;
  controleEen: string;
  controleMeer: string;
  akkoord: string;
  geenControles: string;
}

// Eén regel van het mutatierapport. De fase staat altijd als woord in het label, nooit alleen als kleur.
export default function PeilMutatieRegel({ m, t, metControles = false }: { m: Mutatie; t: MutatieTeksten; metControles?: boolean }) {
  const bevestigd = m.controles.filter((c) => c.uitkomst === "bevestigd").length;
  const fase = { a: t.faseA, b: t.faseB, c: t.faseC }[m.fase];
  return (
    <li className="mut">
      <div className="mut-wanneer">
        <b>{m.ingangsdatum ? datumLang(m.ingangsdatum) : t.datumOnbekend}</b>
        <span className={`fase fase-${m.fase}`}>{fase}</span>
      </div>
      <div className="mut-tekst">
        <h3>{m.naam}</h3>
        <p>{m.tekst}</p>
        {m.nieuwe_waarde ? (
          <p className="mut-waarde">
            {t.wordt} <b>{m.nieuwe_waarde}</b>
          </p>
        ) : null}
        <p className="mut-bron">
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
