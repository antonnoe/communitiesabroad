import Link from "next/link";
import { datumLang } from "@/lib/toolkaart";
import { nietBreken, type Mutatie } from "@/lib/peil-open";
import { aankomstZin as aankomstZinGedeeld, statusVan } from "../../scripts/peil-weergave.mjs";
import type { MutatieTeksten } from "@/components/peil-mutatie";

/** Eén volledige korte zin voor de compacte regel. Nooit afgekapt met een weglatingsteken, altijd met een punt. */
export const aankomstZin: (m: Mutatie, t: MutatieTeksten) => string = aankomstZinGedeeld;

// Compacte regel voor "Wat er aankomt": datum, naam en badge op één regel, daaronder één volledige korte zin met de link naar bron en controles.
export default function PeilAankomstRegel({ m, t, ongewijzigd = false, meer }: { m: Mutatie; t: MutatieTeksten; ongewijzigd?: boolean; meer: string }) {
  const status: string = m.status ?? statusVan(m, ongewijzigd);
  const fase = ongewijzigd ? t.ongewijzigd : status;
  const zin = /[.;]/.test(status) && !ongewijzigd;
  return (
    <li className={`aank${zin ? " aank-lang" : ""}`}>
      <span className="aank-datum">{m.ingangsdatum ? nietBreken(datumLang(m.ingangsdatum)) : t.datumOnbekend}</span>
      <b className="aank-naam">{m.naam}</b>
      <span className={`fase fase-${ongewijzigd || zin ? "0" : m.fase}`}>{fase}</span>
      <p className="aank-zin">
        {nietBreken(aankomstZin(m, t))} <Link href={`/peil/wijzigingen#${m.id}`}>{meer}</Link>
      </p>
    </li>
  );
}
