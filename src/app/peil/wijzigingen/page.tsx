import type { Metadata } from "next";
import Link from "next/link";
import "../../manifest/toolkaart.css";
import "../peil.css";
import { getContent } from "@/lib/content";
import PeilMutatieRegel, { type MutatieTeksten } from "@/components/peil-mutatie";
import { getPeilMutaties, vandaagIso, type Mutatie } from "@/lib/peil-open";
import { STATUS_OFFICIEEL, STATUS_WETTELIJK } from "../../../../scripts/peil-weergave.mjs";

export const revalidate = 3600;

interface Teksten {
  metaTitel: string;
  metaBeschrijving: string;
  bovenregel: string;
  titel: string;
  titelLeeg: string;
  tekst: string;
  geenGegevens: string;
  komend: string;
  zonderDatum: string;
  voorbij: string;
  terug: string;
  ongewijzigdTitel: string;
  ongewijzigdTekst: string;
}

const lees = () => getContent<{ alleMutaties: Teksten & { legendaTitel: string }; mutaties: MutatieTeksten & { fasen: string; plf: string }; werving: { wijzigingen: { titels: Record<string, string> } } }>("peil");

// De teksten van de pagina (alleMutaties) en die van de regels (mutaties) hebben een eigen sleutel "titel" en "tekst":
// de regels krijgen daarom alleen de velden die MutatieTeksten kent, de pagina houdt zijn eigen kop en samenvatting.
function regelTeksten(c: ReturnType<typeof lees>): MutatieTeksten {
  const { was, nuKlein, vastgesteldEenAkkoord, faseA, faseB, faseC, ongewijzigd, blijft, blijftVerwacht, volgensRegister, nieuwsbericht, wetsvoorstel, begrotingsstuk, volgensPeil, ongewijzigdBevestigd, datumOnbekend, nu, wordt, wordtOnbekend, wordtOnbekendDatum, nogNietDefinitief, verwacht, verwachtNogNiet, bronregel, bronOntbreekt, toonVolledig, toonMinder, nieuwsbron, nieuwsbronUitleg, ramingUitleg, controleEen, controleMeer, controleTwee, controleOnder, akkoord, geenControles } = c.mutaties;
  return { was, nuKlein, vastgesteldEenAkkoord, faseA, faseB, faseC, ongewijzigd, blijft, blijftVerwacht, volgensRegister, nieuwsbericht, wetsvoorstel, begrotingsstuk, volgensPeil, ongewijzigdBevestigd, datumOnbekend, nu, wordt, wordtOnbekend, wordtOnbekendDatum, nogNietDefinitief, verwacht, verwachtNogNiet, bronregel, bronOntbreekt, toonVolledig, toonMinder, nieuwsbron, nieuwsbronUitleg, ramingUitleg, controleEen, controleMeer, controleTwee, controleOnder, akkoord, geenControles };
}

export function generateMetadata(): Metadata {
  const t = lees().alleMutaties;
  return { title: t.metaTitel, description: t.metaBeschrijving, alternates: { canonical: "/peil/wijzigingen" } };
}

function vul(tekst: string, waarden: Record<string, string>): string {
  return tekst.replace(/\{(\w+)\}/g, (m, k) => waarden[k] ?? m);
}

export default function PeilWijzigingenPage() {
  const c = lees();
  const t = c.alleMutaties;
  const titels = c.werving.wijzigingen.titels;
  const regel = regelTeksten(c);
  const m = getPeilMutaties();
  const vandaag = vandaagIso();
  const lijst: Mutatie[] = m && m.stand === "ok" ? m.wijzigingen : [];
  const komend = lijst.filter((x) => x.ingangsdatum && x.ingangsdatum >= vandaag);
  const ongedateerd = lijst.filter((x) => !x.ingangsdatum);
  const voorbij = lijst.filter((x) => x.ingangsdatum && x.ingangsdatum < vandaag);
  const groepen: [string, string, Mutatie[]][] = [
    ["komend", t.komend, komend],
    ["open", t.zonderDatum, ongedateerd],
    ["voorbij", t.voorbij, voorbij],
  ];

  return (
    <div className="tk pl wp">
      <section className="zoekkop gutter" aria-labelledby="wijz-t1">
        <div className="in">
          <p className="bovenregel">
            <Link href="/peil">Peil</Link>, {t.bovenregel}
          </p>
          <h1 id="wijz-t1">{m && m.stand === "ok" ? vul(t.titel, { n: String(m.aantal) }) : t.titelLeeg}</h1>
          <p className="zacht smal">
            {m && m.stand === "ok"
              ? vul(t.tekst, { a: String(m.per_status?.["Aangekondigd"] ?? 0), k: String(m.per_status?.[STATUS_OFFICIEEL] ?? 0), w: String(m.per_status?.[STATUS_WETTELIJK] ?? 0), b: String(m.per_status?.["Vastgesteld"] ?? 0), c: String(m.per_status?.["In gebruik"] ?? 0), o: String(m.aantal_bevestigd_ongewijzigd ?? 0) })
              : t.geenGegevens}
          </p>
        </div>
      </section>

      <section className="gutter">
        <div className="in" style={{ paddingBlock: "16px 0" }}>
          <details className="legenda">
            <summary>{t.legendaTitel}</summary>
            <ul className="zacht">
              {c.mutaties.fasen.split(/(?<=\.)\s+(?=[A-ZÉ])/).map((z) => <li key={z}>{z}</li>)}
            </ul>
            <p className="zacht smal">{c.mutaties.plf}</p>
          </details>
        </div>
      </section>

      {groepen.map(([sleutel, kop, items]) =>
        items.length > 0 ? (
          <section key={sleutel} className="blok gutter" aria-labelledby={`wijz-${sleutel}`}>
            <div className="in">
              <h2 id={`wijz-${sleutel}`}>{kop}</h2>
              <ol className="muts">
                {items.map((x) => (
                  <PeilMutatieRegel key={x.id} m={x} t={regel} metControles zonderDatum={sleutel === "open"} titels={titels} />
                ))}
              </ol>
            </div>
          </section>
        ) : null,
      )}

      {m && m.stand === "ok" && (m.bevestigd_ongewijzigd ?? []).length > 0 ? (
        <section className="blok gutter" aria-labelledby="wijz-ongewijzigd">
          <div className="in">
            <h2 id="wijz-ongewijzigd">{t.ongewijzigdTitel}</h2>
            <p className="zacht smal">{vul(t.ongewijzigdTekst, { n: String(m.aantal_bevestigd_ongewijzigd ?? 0), c: String((m.bevestigd_ongewijzigd ?? []).filter((x) => x.controles.some((c) => c.uitkomst === "bevestigd")).length) })}</p>
            <ol className="muts">
              {(m.bevestigd_ongewijzigd ?? []).map((x) => (
                <PeilMutatieRegel key={x.id} m={x} t={regel} metControles ongewijzigd titels={titels} />
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      <section className="blok gutter">
        <div className="in">
          <Link className="naartool" href="/peil">
            &larr; {t.terug}
          </Link>
        </div>
      </section>
    </div>
  );
}
