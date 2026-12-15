# Concept privacyverklaring 2.4: wijzigingen

Basis: de versie 2.4 op tak `juridisch-v2.4` (14-12-2026, niet gemerged), niet de live versie 2.3. Die tak bevat al: je-vorm, centrale inlog, Infopoche, negen extra platforms, Laposta, Cloudflare, Mistral, Google, AI Gateway. Hieronder alleen wat er voor de overstap van Nederlanders.fr (18-12-2026) bij kwam. Niet live, niet gelinkt; het live bestand is ongewijzigd.

- Kop: versie 2.4, 18 december 2026 (dag van de overstap).
- Art. 3: Nederlanders.fr staat sinds 18-12-2026 op het eigen platform; ledenlijst en berichten van NING overgezet, NING wordt gesloten.
- Art. 4, forum: NING-gegevens weg uit de rij; tags en gevolgde rubrieken erbij; regio verhuisd naar een eigen rij Departement.
- Art. 4, nieuw: Departement (zelf opgegeven, van een postcode alleen het departement, cookie "Later" 7 dagen).
- Art. 4, nieuw: Telefoonnummer (vrijwillig, alleen moderators en beheerders, zelf te wijzigen of wissen).
- Art. 4, nieuw: Chat (berichten 48 uur, aanwezigheid 7 dagen, verbergen, negeren, schorsing door moderator).
- Art. 4, nieuw: Mailmeldingen en weekoverzicht (weekoverzicht standaard uit, afmelden met één klik, verzendlog zonder inhoud).
- Art. 4, nieuw: Overname van NING (ledenlijst en berichten).
- Art. 4, moderatie: keuring van nieuwe berichten (reacties direct zichtbaar), notities bij keuring, logboek van beheerhandelingen.
- Art. 5: NING tot 18-12-2026; Anthropic en Vercel AI Gateway ook voor indelen in rubrieken en weekoverzicht (EU, ZDR per aanvraag); Resend ook voor mailmeldingen en weekoverzicht.
- Art. 6: NING en Resend bijgewerkt.
- Nieuw art. 7.6 (Infopoche wordt 7.7): AI-assistent van Nederlanders.fr (alleen titel en tekstfragmenten, geen profielgegevens; schijnwerpers alleen door een moderator; label in het weekoverzicht).
- Art. 14: alleen noodzakelijke cookies op Nederlanders.fr (inlogsessie, "Later", weergave) plus twee localStorage-voorkeuren; geen analyse, dus geen cookiekeuze. Nagelopen in nlfr-v2: geen volg- of analysescripts; next/font wordt bij de build zelf gehost, Turnstile alleen op het aanmeldformulier, canet.js zonder tracking.
- Art. 19: wijzigingslog 2.4 aangevuld; leden krijgen het bericht in de overstapmail.
- Alle markeringen `[TE CONTROLEREN: ...]` van de tak heten nu `[CONTROLEREN: ...]`.

## Besluiten opdrachtgever 15-12-2026 (verwerkt)
- Ingang 18-12-2026, melding in de overstapmail.
- NING alleen-lezen vanaf 18-12-2026, tot uiterlijk juli 2027 op nederlandersfr.ning.com, dan gesloten en gegevens verwijderd door NING.
- migratie.ning_leden (naam, e-mail, profieladres, rol, aanmelddatum) gewist op 31-01-2027.
- Departement en telefoon: toestemming, vrijwillig, zelf te wissen.
- Logboek verzonden mails: 6 maanden.
- Geen cookiebanner op het forum.

## Nog open (van 14-12, niet van de overstap)
ZDR-afspraak Anthropic, grondslag moderatie, Infopoche-AI en redactie nieuws, bewaartermijnen (Cloudflare, Infopoche-tijdstempels, vereniging.fr, redactie, France Politique), Vervoersgroep en Google, pushdiensten, Laposta en Mistral (DPA), Infopoche-regio, AI-classificatie 7.1.

## Live zetten op 18-12-2026 (niet gedaan)
1. Sessiecheck in communitiesabroad.
2. `docs/concept-privacyverklaring-2.4.html` kopiëren naar `content/legal/privacyverklaring.html` (enige bron; `src/lib/legal.ts` leest style en body).
3. Vooraf beslissen over de overgebleven `[CONTROLEREN: ...]`: weghalen (tekst laten staan) of oplossen; geen markering live.
4. Kop en wijzigingslog staan al op "Versie 2.4 — 18 december 2026".
5. Algemene voorwaarden 2.3 staan nog alleen op tak `juridisch-v2.4`: apart besluiten of die mee gaan.
6. Commit naar main, live controle op https://communitiesabroad.com/privacyverklaring; tak `juridisch-v2.4` daarna opruimen.
7. Overstapmail noemt versie 2.4 met de link.
8. Taak voor 31-01-2027: migratie.ning_leden wissen; taak voor 6 maanden mail-logboek: controleren of nlfr-v2 `mail_verzonden` na 6 maanden wist (nu niet in de code gevonden).
