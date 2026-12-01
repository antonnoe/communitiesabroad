// Het model-id achter een controle: het veld `door` heeft de vorm "claude-opus-5-5 (regisseur)" of "auditor-1 (claude-sonnet-5-5)".
// Twee controles tellen alleen als twee verschillende model-id's; de rol telt niet (besluit 30-11-2026, CLAUDE.md van Peil, "Fase b en c zonder akkoord", punt 1).
// Een akkoord van de opdrachtgever is geen verificatie en telt dus niet mee.
export function modelId(door) {
  const t = String(door ?? "").toLowerCase();
  const m = t.match(/\bclaude-[a-z0-9]+(?:-\d+)+\b/);
  if (m) return m[0];
  const h = t.match(/\(([^)]+)\)\s*$/);
  return (h ? h[1] : t).trim();
}
export const aantalControleurs = (verificaties) => new Set((verificaties ?? []).filter((v) => v.uitkomst === "bevestigd").map((v) => modelId(v.door))).size;
// Aantal verschillende controleurs dat een nieuwe waarde nodig heeft voordat Peil haar zelf doorvoert (Peil CLAUDE.md, "Fase b en c zonder akkoord", punt 1: twee verschillende model-id's).
export const VEREIST_AANTAL_CONTROLEURS = 2;
