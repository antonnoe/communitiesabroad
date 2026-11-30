import type { Metadata } from "next";
import Link from "next/link";
import "../../manifest/toolkaart.css";
import "../peil.css";
import { getContent } from "@/lib/content";
import PeilMutatieRegel, { type MutatieTeksten } from "@/components/peil-mutatie";
import { getPeilMutaties, vandaagIso, type Mutatie } from "@/lib/peil-open";

export const revalidate = 3600;

interface Teksten extends MutatieTeksten {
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
}

const lees = () => getContent<{ alleMutaties: Omit<Teksten, keyof MutatieTeksten>; mutaties: MutatieTeksten & { fasen: string; plf: string } }>("peil");

export function generateMetadata(): Metadata {
  const t = lees().alleMutaties;
  return { title: t.metaTitel, description: t.metaBeschrijving, alternates: { canonical: "/peil/wijzigingen" } };
}

function vul(tekst: string, waarden: Record<string, string>): string {
  return tekst.replace(/\{(\w+)\}/g, (m, k) => waarden[k] ?? m);
}

export default function PeilWijzigingenPage() {
  const c = lees();
  const t: Teksten = { ...c.alleMutaties, ...c.mutaties };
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
    <div className="tk pl">
      <section className="zoekkop gutter" aria-labelledby="wijz-t1">
        <div className="in">
          <p className="bovenregel">
            <Link href="/peil">Peil</Link>, {t.bovenregel}
          </p>
          <h1 id="wijz-t1">{m && m.stand === "ok" ? vul(t.titel, { n: String(m.aantal) }) : t.titelLeeg}</h1>
          <p className="zacht smal">
            {m && m.stand === "ok"
              ? vul(t.tekst, { a: String(m.per_fase.a), b: String(m.per_fase.b), c: String(m.per_fase.c) })
              : t.geenGegevens}
          </p>
        </div>
      </section>

      <section className="gutter">
        <div className="in" style={{ paddingBlock: "16px 0" }}>
          <p className="zacht klein-uitleg smal">{c.mutaties.fasen}</p>
          <p className="zacht klein-uitleg smal">{c.mutaties.plf}</p>
        </div>
      </section>

      {groepen.map(([sleutel, kop, items]) =>
        items.length > 0 ? (
          <section key={sleutel} className="blok gutter" aria-labelledby={`wijz-${sleutel}`}>
            <div className="in">
              <h2 id={`wijz-${sleutel}`}>{kop}</h2>
              <ol className="muts">
                {items.map((x) => (
                  <PeilMutatieRegel key={x.id} m={x} t={t} metControles />
                ))}
              </ol>
            </div>
          </section>
        ) : null,
      )}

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
