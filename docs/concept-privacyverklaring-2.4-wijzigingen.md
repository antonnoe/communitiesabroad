# Privacyverklaring 2.4: wijzigingen

## Laatste controle 20-12-2026
- Google Analytics: geen cookie en geen verzoek, zonder keuze, op www.infofrankrijk.com en op infofrankrijk.com/registreren/, /inloggen/, /account/ en /wachtwoord-herstellen/ (Playwright met Chrome, schone browser, niet ingelogd). De datum waarop het uitging is niet vastgesteld; daarom staat er "gemeten op 20 december 2026". Wel zonder keuze: cookies van Stripe, op /registreren/ ook van hCaptcha.
- Bijgewerkt: de nieuwe site www.infofrankrijk.com bij Vercel, hulpverzoeken (WhatsApp, 48 uur bezwaar), inloggen met je profielnaam, welkomst- en hulpmail (staan aan), zoeken op ledennaam, bewaarde teksten in de browser, cookietabel.
- Het adres nederlandersfr.ning.com stuurt een browser nu nog door naar www.nederlanders.fr en klopt pas na stap Z4b van het draaiboek.
- Niet vastgesteld: cookies na het inloggen of betalen, en of VERDER_ALS aanstaat.

## Stand 18-12-2026 (tak `claude/privacy-2.4-maandag`)

De definitieve tekst staat in `content/legal/privacyverklaring.html`, ingang 21-12-2026. `docs/concept-privacyverklaring-2.4.html` is achterhaald. Gemaakt door een AI-assistent, geen jurist. Live zetten: deze tak samenvoegen met main, na akkoord van de eigenaar, zondag 20-12 en in elk geval vóór Z5 van het draaiboek.

### Nagekeken in code en instellingen
| Punt | Vastgesteld | Bron |
|---|---|---|
| Database | eu-central-1, Frankfurt | Supabase zqayyapwrchrttznppkb |
| Advertentiecookies | taal 7 dagen; soort 2 uur, alleen bij de algemene betaallink (nu heeft elke soort een eigen link) | nlfr-v2 `lib/app/advertentie.ts`, `BetaalKnop.tsx` |
| Mollie | vaste betaallinks, geen webhook, niets meegestuurd | idem |
| Inlogcookies | 1 uur op het forum, 15 minuten op de inlogsite (concept zei overal 15 minuten) | `lib/auth/inloggen.ts`, `app/actions.ts` |
| Cookie menubalk 1 jaar | bestaat niet meer, geschrapt | nlfr-v2, nlfr-menu |
| AI bij keuren | titel en 1500 tekens, zonder adressen, links en nummers; niet in de database; niet bij advertenties | `keur-ai.ts`, `keur-voorstel.ts` |
| Foto's | 15.848 bestanden gekopieerd, 45 mislukt; 39 teksten verwijzen nog naar NING | database |
| Opzeggen | verzoek; beheerder voert uit; account geblokkeerd, kopie blijft | migratie 0065 |
| Oud forum | sync elke 10 minuten en elke nacht, alleen toevoegen; niet op alleen-lezen | draaiboek, pg_cron |
| Turnstile | geen sleutel ingesteld, dus uit | Vercel-variabelen van nlfr-v2 en account-infofrankrijk |
| Mailmeldingen | hoofdschakelaar uit | database |
| Chat 48 uur, aanwezigheid 7 dagen, maillog 6 maanden | taken draaien | pg_cron |

### Google Analytics uit op Infofrankrijk (18-12-2026)
Gemeten in een schone browser, zonder inlog, op de startpagina en /abonnement/ van infofrankrijk.com, vóór het uitzetten:
- Zonder keuze: `_ga`, `_ga_W2Q55KRMFK` (plugin Beehive), `__stripe_mid` (1 jaar), `__stripe_sid` (30 minuten), `m` op m.stripe.com, `cmplz_policy_id`, `cmplz_statistics` (staat vooraf op "allow").
- Verzoeken naar PayPal, fonts.googleapis.com, fonts.gstatic.com en ajax.googleapis.com. Geen cookies van PayPal gezien. Doel en duur van de Stripe-cookies: stripe.com, cookie-instellingen.
- Oude forum: `_ga` op .nederlanders.fr (dus ook na de verhuizing nog in de browser), doubleclick.net, `xn_visitor` (10 jaar). Bron van de meting: GTM-T5W4WQ en een los script G-DRX3JEKRZE in de eigen code van het netwerk.

**Klopt pas na controle:** "Infofrankrijk.com gebruikt geen Google Analytics meer. Sinds 18 december 2026 staat het uit.", plus dezelfde mededeling in artikel 5 en het wijzigingslog. Tijdens het schrijven stond het nog aan. Het adres nederlandersfr.ning.com stuurt nu nog door naar www.nederlanders.fr en klopt pas na de verhuizing.

Open:
- Vercel Web Analytics, nagekeken op 18-12-2026 in code, browser en Vercel-project: alleen infofrankrijk-next gebruikt het, sinds 16-12-2026 (commit ac1e4f0, "B8"). De browser stuurt per pagina een bericht (POST .../view, 200) en Vercel gaf 152 weergaven en 12 bezoekers (16 tot en met 18-12). nlfr-v2, Nedergids, if-mobiel en account-infofrankrijk: niet in de code, en Vercel meldt "not enabled". Een eerdere meting "geen analytics" klopte niet; het script staat op een willekeurig pad zonder "insights" of "analytics" in de naam. Wat wordt geteld: vercel.com/docs/analytics/privacy-policy.
- infofrankrijk.com/cookiebeleid/ (WordPress) noemt nog Google, Adobe, advertentie- en trackingcookies. Vervangende tekst: cookiebeleid.html bij de ontwerpen, plaatsen nadat Google Analytics aantoonbaar uit staat.
- Hoe lang Google de al verzamelde bezoekcijfers bewaart, is niet nagekeken.
- De algemene voorwaarden (2.2) zeggen niets over cookies, analyse of profilering: niets gewijzigd.

### Beloften die niet klopten
Verwijderd of verzacht in de tekst:
1. DossierFrankrijk: automatisch wissen na 90 dagen, export als pdf, "geen vrije tekst". Niet gevonden in de code; notities kunnen wel.
2. Aanmeldingen en hulpverzoeken na 12 maanden weg: geen automatische taak.
3. Oud forum op alleen-lezen: gebeurt niet.
4. Ledenlijst "wordt gewist": nu "wij zijn van plan", tot het akkoord er is.
5. Financieel Kompas bewaart invoer in de browser: niet gevonden.
6. SSO-token "versleuteld": het is ondertekend.
7. Infofrankrijk 12 maanden en serverlogs 90 dagen: niet te bevestigen, zo opgeschreven.
8. Melding in verhuisbericht en nieuwsbrief: de klaarliggende teksten noemen de privacyverklaring niet. Zin geschrapt.

Ontbrak: AI-Toelichter (Financieel Kompas) en AI-assistent (DossierFrankrijk) sturen gegevens naar Anthropic; Nedergids bewaart een lijst in de browser; YouTube en Vimeo; Jortt (volgens de eigenaar, niet uit code).

Elders nog fout, hier niet aangepast:
- Forum, Instellingen: "De beheerder verwijdert je account en gegevens binnen 30 dagen". Voorstel: "De beheerder haalt je profiel weg en sluit je account binnen 30 dagen. Wat wij bewaren, staat in de privacyverklaring."
- account.infofrankrijk.com/privacy: "geven ze niet door aan anderen". Voorstel: "Wij verkopen ze niet. Welke bedrijven ze voor ons verwerken, staat in de privacyverklaring." Met link.
- Vervoersgroep: "automatisch verwijderd". De oproep verdwijnt van de site maar blijft in het Google-bestand.

### Keuzes voor de eigenaar
1. Leden apart melden dat er een nieuwe verklaring is. Advies: ja. Versie 2.3 belooft e-mail, 30 dagen vooraf; die termijn is al niet gehaald.
2. Na opzeggen ook het inlogaccount en de profielkopie wissen. Advies: ja, na 90 dagen. Daarna artikel 15 aanpassen.
3. Ledenlijst wissen op 31-01-2027. Advies: ja, alleen de rijen en niet de tabel: `beheer_lid_vertrek` en `archief_koppel_auteurs` lezen die tabel. Gevolg: nieuwe NING-reacties worden daarna niet meer aan een account gekoppeld.
4. DossierFrankrijk: 90 dagen echt inbouwen, of de belofte ook uit de voorwaarden halen. Advies: inbouwen.
5. Reservekopie bij GitHub versleutelen of naar de EU. Advies: ja.
6. Staat het ledenbestand uit NING nog op een eigen schijf of in Google Drive? Dan wissen, of noemen in de verklaring.
7. Verwerkersovereenkomsten met Laposta, TransIP, GitHub, Google en Jortt nakijken.

### Algemene voorwaarden: voorstel, niets gewijzigd
Live staat 2.2; concept 2.3 staat op tak `juridisch-v2.4`. Een wijziging is nodig:
- **12.6** (minimaal 12 maanden, niet te herroepen) past niet bij een advertentie van € 30. Concept 13.6 zondert alleen vastgoed uit. Voorstel: "Artikel 12.6 geldt niet voor een advertentie die je zelf plaatst via Nederlanders.fr."
- **Concept 13** moet over vastgoed, vacature en bedrijf gaan. Concept 13.3 belooft een mail vóór afloop en offline na 6 maanden; dat bestaat niet. Voorstel: "Een vastgoedadvertentie staat hooguit 6 maanden op de vastgoedpagina. Het bericht blijft op het forum staan tot je het verwijdert."
- **Herroepen.** Een particulier heeft in beginsel 14 dagen (BW 6:230o). Dat vervalt pas na volledige uitvoering, met voorafgaande instemming en een afstandsverklaring (6:230p onder d). Bij online gesloten overeenkomsten moet er een herroepingsfunctie op de site staan (6:230oa). Die ontbreekt in de advertentieroute; ook het abonnement van Infofrankrijk nakijken.
- **5.6** (berichten standaard geanonimiseerd). Voorstel: "Bij opzeggen blijven je berichten staan. Je kiest of je naam erbij blijft. Kies je niets, dan staat er Oud-lid met een nummer. De Privacyverklaring beschrijft wat wij bewaren."
- **6.7, 9.5, 10.2 en 10.4**: zelfde fouten over DossierFrankrijk en lokale opslag als hierboven.
- **13.4** (live): Mailchimp wordt Laposta.
- Artikel 19.2 (live) belooft 30 dagen vooraf melden. Advies: nu aankondigen, invoeren na 30 dagen. Zet intussen een link naar de voorwaarden en een regel over herroepen op de betaalstap.

### Voor een jurist
1. Verwijderen: mag blokkeren met een kopie zonder einddatum (AVG 17)?
2. NING: geen vastgestelde grondslag voor doorgifte naar de VS.
3. Gemiste meldtermijn, en het informeren van mensen van wie gegevens via NING kwamen (AVG 14).
4. Automatisch afwijzen van eerder geschorste personen (AVG 22).
5. Verplicht telefoonnummer, en akkoord met de privacyverklaring als verplicht vinkje.
6. Reservekopieën bij GitHub zonder bevestigde overeenkomst.
7. Herroepen bij advertenties en abonnementen.

### Primaire bronnen (18-12-2026)
AVG (2016/679) artikelen 7, 12, 13, 17, 33, 34 en 77; Verordening (EU) 2026/1744 (nieuw artikel 4 AI-verordening); BW boek 6, geldend 09-12-2026; autoriteitpersoonsgegevens.nl, klachtenpagina. Dat het DPF nog geldt, komt uit een secundaire bron van 20-11-2026.

Niet zelf gecontroleerd (geen toegang): Café Claude, Correspondentie-assistent, Raadplegingen. Overgenomen van de controle op 17-12-2026: voorwaarden van leveranciers en rekenregio's buiten het forum en de inlogsite.

---

# Eerdere notities (tot 15-12-2026)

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
