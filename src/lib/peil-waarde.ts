// Vorm van de gegevens van /peil, ook in de browser te gebruiken.
export interface PeilWaarde {
  id: string; domein: string | null; land: string; soort: "T" | "R" | "G" | "B"; naam: string; waarde: string; bron: string | null; url: string | null;
  vastgesteld: string | null; nagelopen: string | null; controle: string | null; woorden: string;
}
// Een berekeningsgrondslag: alleen de naam en de wettelijke bron. Op de pagina is dat soort B.
export interface PeilGrondslag { id: string; domein: string | null; land: string; naam: string; bron: string | null; url: string | null; vastgesteld: string | null; woorden: string }
export const alsWaarde = (g: PeilGrondslag): PeilWaarde => ({ ...g, soort: "B", waarde: "", nagelopen: null, controle: null });
export interface PeilPagina {
  stand: string;
  versie: string | null;
  parameters: PeilWaarde[];
  grondslagen: PeilGrondslag[];
  landgrens: { berekeningen: number; per_land: Record<"FR" | "NL", number>; waarden: number; kruispunten: number } | null;
  wijzigingen: { id: string; parameter: string; ingangsdatum: string; oud: string; nieuw: string }[];
  tools: { naam: string; aantal: number; slug: string | null }[];
}
