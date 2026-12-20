export interface Volg {
  oud: number; nieuw: number; datum: string; komt: boolean; procent: number; jaren: number;
  bronNieuw: { naam: string; url: string }; bronOud: { naam: string; url: string } | null;
}
interface Wijziging { id: string; parameter: string; ingangsdatum: string; oud: string; nieuw: string }
export function leesGetal(t: unknown): number | null;
export function kiesWijziging(wijzigingen: Wijziging[], parameter: string, vandaag: string): Wijziging | null;
export function leesOpbouw(zin: unknown): { procent: number; jaren: number } | null;
export function opbouw(bedrag: number, jaren: number, procent: number): number;
export function staatscourant(url: unknown): string | null;
export function maakVolg(
  bron: { wijzigingen: Wijziging[]; parameters: { id: string; waarde: string; url: string | null; bron: string | null }[]; mutaties: { id: string; bron_naam?: string | null; bron_url?: string | null }[] },
  wat: { parameter: string; opbouwParameter: string },
  vandaag: string,
): Volg | null;
