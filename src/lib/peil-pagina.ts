import fs from "fs";
import path from "path";
import type { PeilPagina } from "./peil-waarde";

// Gegevens van /peil: public/manifest/peil-pagina.json, gemaakt door scripts/peil-export.mjs. De browser haalt hetzelfde bestand op voor zoeken en bladeren.

export function getPeilPagina(): PeilPagina | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "manifest", "peil-pagina.json"), "utf8")) as PeilPagina;
  } catch {
    return null;
  }
}
