import fs from "fs";
import path from "path";

// Gegevens van de wervingspagina /peil: public/manifest/peil-werving.json, gemaakt door scripts/peil-export.mjs.
export interface WervingMeter {
  totaal: number;
  noemer: number;
  vastgesteld: number;
  aangekondigd: number;
  in_controle: number;
  bron_gezocht: number;
  marktprijs: number;
  percentage: number | null;
}

export interface WervingKaart {
  id: string;
  parameter: string;
  land: string | null;
  ingangsdatum: string;
  vastgelegd_op: string | null;
  naam: string;
  oud: string | null;
  nieuw: string | null;
  uitleg: string | null;
  status: string;
  bron_naam: string | null;
  bron_url: string | null;
}

export interface Werving {
  stand: string;
  versie: string | null;
  peildatum: string | null;
  laatste_bronwacht: string | null;
  bronwacht_nachtelijk: boolean;
  parameters: WervingMeter;
  grondslagen: WervingMeter;
  totaal: number;
  vastgesteld: number;
  vastgesteld_met_bron: number;
  bron_percentage: number | null;
  bronpaginas: number | null;
  wetsartikelen: number | null;
  wetteksten: number | null;
  controleurs: number | null;
  tools: { aantal: number | null; voorbeelden: { slug: string; naam: string }[] };
  wijzigingen_gevolgd: number | null;
  domeinen: { id: string; naam: string; landen: string[]; parameters: number; grondslagen: number }[] | null;
  wijzigingen: WervingKaart[];
}

export function getPeilWerving(): Werving | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "manifest", "peil-werving.json"), "utf8")) as Werving;
  } catch {
    return null;
  }
}
