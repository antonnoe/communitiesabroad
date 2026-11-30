import Link from "next/link";
import { datumLang } from "@/lib/toolkaart";
import { nietBreken, ramingLabel, type Mutatie } from "@/lib/peil-open";
import { eersteZin, type MutatieTeksten } from "@/components/peil-mutatie";

// Compacte regel voor "Wat er aankomt": datum, naam, één zin, badge rechts.
export default function PeilAankomstRegel({ m, t, ongewijzigd = false, meer }: { m: Mutatie; t: MutatieTeksten; ongewijzigd?: boolean; meer: string }) {
  const fase = ongewijzigd ? t.ongewijzigd : { a: t.faseA, b: t.faseB, c: t.faseC }[m.fase];
  const zin = m.nieuwe_waarde
    ? `${t.nu} ${m.nu ?? "?"}. ${t.wordt} ${m.nieuwe_waarde}.`
    : eersteZin(ramingLabel(m.tekst, t.ramingUitleg).replace(/\s*\([^)]*raming[^)]*\)\s*$/i, ""));
  return (
    <li className="aank">
      <span className="aank-datum">{m.ingangsdatum ? nietBreken(datumLang(m.ingangsdatum)) : t.datumOnbekend}</span>
      <span className="aank-tekst">
        <b>{m.naam}</b>
        <span>{nietBreken(zin)}</span>
        <Link href={`/peil/wijzigingen#${m.id}`}>{meer}</Link>
      </span>
      <span className={`fase fase-${ongewijzigd ? "0" : m.fase}`}>{fase}</span>
    </li>
  );
}
