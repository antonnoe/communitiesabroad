// Een controlemoment dat voorbij is, mag nooit als toekomst op een toolkaart staan. Peil laat zo'n datum staan zolang de
// waarde niet opnieuw is gecontroleerd; hier wordt dat "loopt sinds <datum>". De pagina's worden bij elke build gemaakt.

/** De dag van vandaag in Nederland en Frankrijk, als jjjj-mm-dd. @param {Date} [nu] @returns {string} */
export function vandaagIso(nu = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(nu);
}

/** Staat de controle van dit moment nog open? @param {string | null | undefined} datum @param {string} vandaag @returns {boolean} */
export function staatOpen(datum, vandaag) {
  return typeof datum === "string" && datum <= vandaag;
}

/** Vroegste moment dat nog openstaat, of null als alles bij is. @param {(string | null | undefined)[]} datums @param {string} vandaag @returns {string | null} */
export function openSinds(datums, vandaag) {
  return datums.filter((d) => staatOpen(d, vandaag)).sort()[0] ?? null;
}
