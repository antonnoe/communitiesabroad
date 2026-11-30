import Link from "next/link";
import { datumLang } from "@/lib/toolkaart";
import { nietBreken, ramingLabel, type Mutatie } from "@/lib/peil-open";
import { eersteZin, wordtToevoeging, type MutatieTeksten } from "@/components/peil-mutatie";

/** Kernwaarde zonder tussenhaakjes of opsommingen, zodat de zin kort en volledig blijft. */
const kortWaarde = (w: string) => w.split(/;| \(/)[0].trim();

/** Eén volledige korte zin voor de compacte regel. Nooit afgekapt met een weglatingsteken. */
export function aankomstZin(m: Mutatie, t: MutatieTeksten): string {
  const toev = wordtToevoeging(m, t);
  if (m.nieuwe_waarde) {
    const nieuw = kortWaarde(m.nieuwe_waarde);
    const nu = m.nu ? kortWaarde(m.nu) : null;
    const volledig = nu ? `${t.nu} ${nu}. ${t.wordt} ${nieuw}${toev ? ` ${toev}` : ""}.` : `${t.wordt} ${nieuw}${toev ? ` ${toev}` : ""}.`;
    if (volledig.length <= 150) return volledig;
    const kort = `${t.wordt} ${nieuw}${toev ? ` ${toev}` : ""}.`;
    if (kort.length <= 150) return kort;
  }
  const zin = eersteZin(ramingLabel(m.tekst, t.ramingUitleg).replace(/\s*\([^)]*raming[^)]*\)\s*$/i, ""), 160);
  if (zin && !zin.endsWith("…")) return zin.endsWith(".") ? zin : `${zin}.`;
  const nu = m.nu ? kortWaarde(m.nu) : null;
  if (nu && m.ingangsdatum) return `${t.nu} ${nu}. ${t.wordt} ${t.wordtOnbekend}.`;
  return `${t.wordt} ${t.wordtOnbekend}.`;
}

// Compacte regel voor "Wat er aankomt": datum, naam en badge op één regel, daaronder één volledige korte zin.
export default function PeilAankomstRegel({ m, t, ongewijzigd = false, meer }: { m: Mutatie; t: MutatieTeksten; ongewijzigd?: boolean; meer: string }) {
  const fase = ongewijzigd ? t.ongewijzigd : { a: t.faseA, b: t.faseB, c: t.faseC }[m.fase];
  return (
    <li className="aank">
      <span className="aank-datum">{m.ingangsdatum ? nietBreken(datumLang(m.ingangsdatum)) : t.datumOnbekend}</span>
      <span className="aank-tekst">
        <b>{m.naam}</b>
        <span>{nietBreken(aankomstZin(m, t))}</span>
        <Link href={`/peil/wijzigingen#${m.id}`}>{meer}</Link>
      </span>
      <span className={`fase fase-${ongewijzigd ? "0" : m.fase}`}>{fase}</span>
    </li>
  );
}
