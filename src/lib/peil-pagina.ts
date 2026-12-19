import fs from "fs";
import path from "path";

// Gegevens van /peil: public/manifest/peil-pagina.json, gemaakt door scripts/peil-export.mjs. De browser haalt hetzelfde bestand op voor zoeken en bladeren.
export interface PeilWaarde {
  id: string; domein: string | null; land: string; naam: string; waarde: string; bron: string | null; url: string | null;
  vastgesteld: string | null; nagelopen: string | null; controle: string | null; woorden: string;
}
export interface PeilPagina {
  stand: string;
  versie: string | null;
  parameters: PeilWaarde[];
  wijzigingen: { id: string; parameter: string; ingangsdatum: string; oud: string; nieuw: string }[];
  tools: { naam: string; aantal: number; slug: string | null }[];
}

export function getPeilPagina(): PeilPagina | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "manifest", "peil-pagina.json"), "utf8")) as PeilPagina;
  } catch {
    return null;
  }
}
