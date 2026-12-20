---
metadata:
  title: "Peil: elke vastgestelde waarde met een controleerbare bron"
  description: "Peil is het register van financiële parameters en berekeningsgrondslagen van Nederland en Frankrijk. Elke vastgestelde waarde heeft een officiële bron en een controledatum, en de bronwacht loopt de bronpagina’s elke nacht na."
  descriptionRegelmatig: "Peil is het register van financiële parameters en berekeningsgrondslagen van Nederland en Frankrijk. Elke vastgestelde waarde heeft een officiële bron en een controledatum, en de bronwacht loopt de bronpagina’s regelmatig na."
werving:
  kruimel:
    huis: "communitiesabroad.com"
    huisHref: "/"
    nu: "Peil"
    aria: "Kruimelpad"
    zoekKnop: "Zoeken in Peil"
    zoekKnopAria: "Zoeken in Peil"
  kop:
    bovenregel: "Peil, het parameterregister NL-FR"
    titel: "Elke vastgestelde waarde met een controleerbare bron."
    nacht: "Elke nacht nagelopen."
    regelmatig: "Regelmatig nagelopen."
    intro: "Peil is het register waarmee de tools van Communities Abroad en Infofrankrijk rekenen: de financiële parameters en berekeningsgrondslagen van Nederland en Frankrijk, zoals belastingtarieven, drempels, vergoedingen en termijnen. Elke vastgestelde waarde komt uit een officiële tekst en draagt de datum waarop wij die controleerden."
    versie: "Peil-versie"
    stand: "Stand"
    bronwacht: "Laatste bronwacht"
  meters:
    vastgesteld: "vastgesteld"
    parameters:
      titel: "Parameters"
      aria: "{p} procent van de parameters vastgesteld"
      regel1: "{vast} vastgesteld uit een officiële tekst"
      regel2: "{aangekondigd} geschat of voorlopig, {controle} nog zonder officiële bron"
      uitleg: "Geschat of voorlopig: een schatting, of een cijfer dat de overheid nog niet definitief heeft vastgesteld. Zonder officiële bron: die hebben wij nog niet gevonden, of die bestaat niet, zoals bij marktprijzen."
    grondslagen:
      titel: "Berekeningsgrondslagen"
      aria: "{p} procent van de berekeningsgrondslagen vastgesteld"
      regel1: "{vast} vastgesteld uit een officiële tekst"
      regel2: "{aangekondigd} op basis van een schatting, {controle} nog zonder officiële bron"
      uitleg: "Schatting: vooral eigen rekenwijzen voor energieverbruik, waarvoor geen wettelijke rekenregel geldt."
    totaal:
      titel: "Waarden en grondslagen in Peil"
      sub: "{p} parameters, {g} berekeningsgrondslagen"
    vastgesteldTegel:
      titel: "Vastgesteld"
      sub: "elk met officiële bron en controledatum"
    domeinenTegel:
      titel: "Kennisdomeinen"
      sub: "van inkomstenbelasting tot energie"
    voet: "Wat niet is vastgesteld, staat apart en presenteren wij niet als vaststaand. Peil wordt regelmatig gecontroleerd; een uitgebreide kwaliteitsmeting is in voorbereiding."
  zelfreinigend:
    titel: "Zelfreinigend en zelfgroeiend"
    tekst: "Elke nacht leest Peil de bronpagina's opnieuw, voor zover ze leesbaar zijn. Verandert er iets, dan wordt dat gesignaleerd en na controle bijgewerkt. Verhuist een pagina, dan volgt Peil vanzelf. Wat nog ontbreekt staat per onderwerp op een lijst en wordt gericht aangevuld. Zo wordt Peil elke dag gecontroleerd en steeds completer."
    titelRegelmatig: "Zelfreinigend en zelfgroeiend"
    tekstRegelmatig: "Peil leest de bronpagina's regelmatig opnieuw, voor zover ze leesbaar zijn. Verandert er iets, dan wordt dat gesignaleerd en na controle bijgewerkt. Verhuist een pagina, dan volgt Peil vanzelf. Wat nog ontbreekt staat per onderwerp op een lijst en wordt gericht aangevuld. Zo wordt Peil steeds completer."
  bewijs:
    titel: "Zo weten wij dat het klopt"
    intro: "Een getal is pas bruikbaar als je kunt zien waar het vandaan komt. Daarom rust Peil op {n} gewoonten."
    tegels:
      - icoon: "bron"
        getal: "{metBron}"
        titel: "Vastgestelde waarden met bron"
        tekst: "Alle {vast} vastgestelde waarden en berekeningsgrondslagen verwijzen naar een officiële bron of officiële dataset, met de datum waarop wij die lazen."
        tekstDeels: "{metBron} van de {vast} vastgestelde waarden en berekeningsgrondslagen verwijzen naar een officiële bron of officiële dataset, met de datum waarop wij die lazen."
      - icoon: "klok"
        getal: "{bronpaginas}"
        titel: "Bronpagina’s, elke nacht"
        tekst: "De bronwacht haalt de {bronpaginas} bronpagina’s op en vergelijkt wat leesbaar is met de vorige stand. Daarnaast controleert hij via Légifrance of {wetsartikelen} Franse wetsartikelen nog gelden."
        titelRegelmatig: "Bronpagina’s, regelmatig"
        tekstRegelmatig: "De bronwacht haalt de {bronpaginas} bronpagina’s op en vergelijkt wat leesbaar is met de vorige stand. Daarnaast controleert hij via Légifrance of {wetsartikelen} Franse wetsartikelen nog gelden."
      - icoon: "wet"
        getal: "{wetteksten}"
        titel: "Wetteksten als vaste kopie"
        tekst: "Wij bewaren {wetteksten} Franse wetteksten als vaste kopie, opgehaald bij Légifrance. Zo blijft na te lezen welke tekst wij lazen, ook als de overheid de tekst later aanpast."
      - icoon: "mensen"
        getal: "{controleurs}"
        titel: "Twee AI-controles voordat Peil zelf een waarde aanpast"
        tekst: "Voordat Peil zelf een waarde aanpast, moeten twee verschillende AI-controles haar los van elkaar in de officiële tekst terugvinden, woord voor woord."
      - icoon: "bronboek"
        getal: ""
        titel: "Uit de bron, niet uit een taalmodel"
        tekst: "Geen getal in Peil is door AI bedacht. Elk bedrag staat bij de bron waar het uit komt, met de datum waarop die werd gelezen. Een waarde die Peil zelf bijwerkt, wordt eerst door een programma woord voor woord tegen de officiële tekst gecontroleerd. AI helpt bij het opsporen en lezen."
  wijzigingen:
    titel: "Klaar vóór het ingaat"
    intro: "Bedragen veranderen meestal op 1 januari, soms midden in het jaar. Peil legt een wijziging vast zodra de officiële tekst er is, meestal vóór de ingangsdatum. Een paar voorbeelden van nu. Op dit moment volgt Peil {n} waarden waarvoor een wijziging is aangekondigd of vastgesteld."
    gaatIn: "{land}, gaat in op"
    sinds: "Vastgelegd in Peil op"
    was: "Was"
    wordt: "Wordt"
    bron: "Bron:"
    land:
      FR: "Frankrijk"
      NL: "Nederland"
      XB: "Grensoverschrijdend"
    titels:
      "p.fr.sociaal.smic": "Minimumloon (SMIC)"
      "p.nl.zorg.eigen_risico": "Verplicht eigen risico zorgverzekering"
      "p.nl.ib.aow_leeftijd": "AOW-leeftijd in {jaar}"
      "p.fr.tva.regime_drempels": "Btw: régime simplifié vervalt"
      "p.nl.aow.bruto_partner": "AOW bruto per maand, per persoon (gehuwd of samenwonend)"
    status:
      twee_controleurs: "Vastgesteld, door twee AI-controles bevestigd"
      een_controle_akkoord: "Vastgesteld, één AI-controle en goedgekeurd door de beheerder"
      vastgesteld: "Vastgesteld in de officiële tekst"
      doorgevoerd_twee: "Ingevoerd door Peil, door twee AI-controles bevestigd"
      doorgevoerd: "Ingevoerd in Peil"
      gepubliceerd: "Gepubliceerd; het precieze percentage volgt"
    naregel:
      kop: "Ook nagelezen:"
      tekst: "sinds 1 januari 2026 heb je voor de aangifte van de Nederlandse erfbelasting ten minste twintig maanden na het overlijden, in plaats van acht; de inspecteur stelt de termijn vast (Successiewet, artikel 45). Dit is een termijn uit de wet, geen waarde in Peil."
    alle: "Alle wijzigingen met bron en controles"
    alleHref: "/peil/wijzigingen"
  domeinen:
    titel: "{n} kennisdomeinen"
    intro: "Peil is ingedeeld naar de onderwerpen waar je als Nederlander of Vlaming in Frankrijk, of als eigenaar van een tweede huis, mee te maken krijgt."
    voorop: "vastgoed"
    parameters: "parameters"
    parameter: "parameter"
    grondslagen: "berekeningsgrondslagen"
    grondslag: "berekeningsgrondslag"
    land:
      FR: "Frankrijk"
      NL: "Nederland"
      XB: "Grensoverschrijdend"
      "FR+NL": "Frankrijk en Nederland"
      "FR+XB": "Frankrijk en grensoverschrijdend"
      "NL+XB": "Nederland en grensoverschrijdend"
      "FR+NL+XB": "Frankrijk, Nederland en grensoverschrijdend"
    voorbeeld:
      inkomstenbelasting: "Onder meer CSG en CRDS op pensioen, het abattement op pensioen en de Nederlandse heffingskortingen."
      verdrag: "Onder meer bronheffing op dividend onder het verdrag, de regeling De Ruyter en de stand van het belastingverdrag NL-FR."
      erven-schenken: "Onder meer het abattement per kind, de tarieven van de droits de succession en de assurance vie."
      vastgoed: "Onder meer taxe foncière, taxe d’habitation op een tweede woning, IFI en de registratierechten bij aankoop."
      gezondheid: "Onder meer vergoedingen van de Sécurité sociale, de franchises en het eigen risico Zvw."
      ouderenzorg: "Onder meer de APA, de eigen bijdrage Wlz en de vergoeding voor mantelzorgers."
      pensioen: "Onder meer AOW-bedragen en AOW-leeftijd, het Franse basispensioen en de ASPA."
      ondernemen: "Onder meer ACRE, de CFE en de invoering van de e-facturatie."
      energie: "Onder meer de DPE-klassegrenzen, de energieprijzen en de terugleververgoeding voor zonnestroom."
      administratie: "Onder meer paspoort en ID-kaart aanvragen vanuit Frankrijk, de herroepingstermijn en de aangifte van een overlijden."
  zoeken:
    titel: "Zelf zoeken, zelf rekenen"
    intro: "Peil staat niet op zichzelf. Je zoekt er een waarde in op, je rekent ermee in de tools, en je leest de achtergrond op Infofrankrijk."
    label: "Zoek een waarde in Peil"
    placeholder: "taxe foncière, AOW, SMIC"
    knop: "Zoeken"
    uitleg: "Bij elke uitkomst staan de waarde, de officiële bron, de datum waarop de waarde is vastgesteld en, als die bekend is, de datum waarop de bron voor het laatst is nagelopen."
    frameTitel: "Zoekresultaten in Peil"
    leeswijzer:
      termen: ["fonciere"]
      tekst: "Het tarief van de taxe foncière verschilt per gemeente. Je bedrag staat op je aanslag en in je persoonlijke omgeving op impots.gouv.fr. Peil toont de landelijke grondslagen."
      linkTekst: "Lees meer over de taxe foncière op Infofrankrijk"
      href: "https://infofrankrijk.com/?s=taxe+fonci%C3%A8re"
    tools:
      titel: "Rekenen met de tools"
      voor: "Peil is gekoppeld aan"
      sterk: "{n} tools en diensten"
      na: "uit het netwerk van platforms, waaronder {namen}."
      voorkeur: ["financieel-kompas", "vastgoedtransacties-in-frankrijk", "erf-en-schenkingsrecht-nl-fr", "zorgkompas-frankrijk"]
      en: "en"
      knop: "Bekijk de tools"
      href: "/manifest/tools"
    abonnement:
      titel: "Abonnement op Infofrankrijk"
      tekst: "Op Infofrankrijk lees je wat deze bedragen voor je situatie betekenen. Abonnees kunnen daarnaast doorvragen bij Café Claude. Met een abonnement steun je ook het werk achter Peil."
      knop: "Bekijk het abonnement"
      href: "https://infofrankrijk.com/abonnement/"
  telwoorden: ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf", "dertien", "veertien", "vijftien", "zestien", "zeventien", "achttien", "negentien", "twintig"]
  voet:
    regel: "Peil {versie}, stand {stand}. Een uitgave van Communities Abroad."
    zoeken: "Zoeken in Peil"
    werken: "Hoe wij werken"
    werkenHref: "/hoe-wij-werken"
pagina:
  kop:
    titel: "Peil staat nooit stil"
    tekst: "Je kijkt hier naar de stand van vandaag. Elke nacht lopen wij de officiële bronnen na. Verandert een bedrag of regel, dan weten wij welke rekentools mee moeten, en zie je het terug in je dossier."
    tekstRegelmatig: "Peil is de datahub achter onze rekentools. Wij lopen de officiële bronnen regelmatig na. Verandert een bedrag of regel, dan weten wij welke rekentools mee moeten, en zie je het terug in je dossier."
    nagelopen: "Laatst nagelopen:"
  # Zelfde namen en volgorde als de route op dossierfrankrijk.nl. De getallen komen uit Peil, nooit met de hand invullen.
  route:
    label: "De route van officiële bron tot dossier"
    bron: { naam: "Officiële bron", tekst: "bronpagina’s, elke nacht nagelopen", tekstRegelmatig: "bronpagina’s, regelmatig nagelopen" }
    datahub: { naam: "Datahub", tekst: "vastgestelde waarden, elk met bron en datum" }
    rekentool: { naam: "Rekentool", tekst: "tools en diensten die ermee werken" }
    dossier: { naam: "Mijn dossier", tekst: "Verandert een waarde waarmee jij rekende? Dan zie je dat." }
  # Eén waarde van bron tot dossier (mock-up akkoord 20-12-2026). De bedragen, datum, bronnen en het percentage komen uit Peil;
  # levert Peil ze niet eenduidig, dan staat het onderdeel niet op de pagina. Na de ingangsdatum wisselen de teksten vanzelf.
  volg:
    parameter: "p.nl.aow.bruto_alleenstaand"
    opbouwParameter: "p.nl.aow.korting_per_niet_verzekerd_jaar"
    titel: "Volg één waarde door het netwerk"
    omhoog: "De AOW gaat op {datum} omhoog. Kijk wat er dan gebeurt."
    omlaag: "De AOW gaat op {datum} omlaag. Kijk wat er dan gebeurt."
    wasOmhoog: "De AOW ging op {datum} omhoog. Kijk wat er toen gebeurde."
    wasOmlaag: "De AOW ging op {datum} omlaag. Kijk wat er toen gebeurde."
    kies: "Kies een datum"
    vandaag: "Vandaag"
    vanaf: "Vanaf {datum}"
    tot: "Tot {datum}"
    nu: "Nu"
    geldtVanaf: "geldt vanaf {datum}"
    geldtTot: "geldt tot {datum}"
    eenheid: "bruto per maand, alleenstaand, zonder vakantiegeld"
    jarenLabel: "Jaren AOW opgebouwd:"
    jarenWaarde: "{n} van {max}"
    uitkomst: "jouw AOW, bruto per maand"
    bewaard: "Je uitkomst is bewaard"
    bewaardTekst: "{uitkomst}, met de waarde van vandaag"
    bewaardToen: "{uitkomst}, met de waarde van toen"
    gewijzigd: "Een van de waarden is gewijzigd"
    gewijzigdTekst: "Was {oud}, nu {nieuw}"
    voet: "Rekenvoorbeeld: elk verzekerd jaar telt voor {procent} procent."
  zoek:
    label: "Zoek een waarde in Peil"
    plaatshouder: "Bijvoorbeeld erfbelasting, AOW of taxe foncière"
    # Alleen onderwerpen met minstens vijf waarden; een knop met één resultaat is geen knop waard.
    tips: ["Erfbelasting", "AOW", "Taxe foncière", "Verhuur", "Meerwaarde"]
    voorbeelden: ["p.fr.succ.abattement_per_kind", "p.nl.erf.vrijstelling_kind"]
    een: "waarde"
    meer: "waarden"
    gevonden: "gevonden"
    rest: "Nog {n}. Typ een woord erbij om te verfijnen."
    niets: { FR: "Niets gevonden in het Franse recht. Probeer een ander woord, bijvoorbeeld de Franse naam.", NL: "Niets gevonden in het Nederlandse recht." }
  waarde:
    vastgesteld: "Vastgesteld op"
    nagelopen: "Bron nagelopen op"
    volgende: "Volgende controle"
    loopt: "Controle loopt sinds"
    land: { FR: "Frankrijk", NL: "Nederland", XB: "Tussen Nederland en Frankrijk" }
    soort:
      T: { naam: "Tarieven en bedragen", uitleg: "officieel vastgesteld" }
      R: { naam: "Regels en termijnen", uitleg: "voorwaarden, plichten en normen" }
      B: { naam: "Berekeningsgrondslagen", uitleg: "hoe een bedrag wordt berekend" }
      G: { naam: "Marktprijzen en gegevensbronnen", uitleg: "geen wetgeving" }
  wijzigingen:
    titel: "Dit verandert er"
    tekst: "Peil legt een wijziging vast zodra de officiële tekst er is, meestal vóór de ingangsdatum."
    vanaf: "Vanaf"
    wordt: "wordt"
    alle: "Alle wijzigingen met bron"
    alleHref: "/peil/wijzigingen"
    # Alleen parameters uit deze lijst komen op de pagina, in deze volgorde. De bedragen en datums komen uit Peil.
    toon:
      - { id: "p.fr.sociaal.smic", titel: "Minimumloon (SMIC)", eenheid: "euro bruto per uur" }
      - { id: "p.nl.aow.bruto_alleenstaand", titel: "AOW voor alleenstaanden", eenheid: "euro bruto per maand, zonder vakantiegeld" }
      - { id: "p.nl.aow.bruto_partner", titel: "AOW voor gehuwden en samenwonenden", eenheid: "euro bruto per persoon per maand, zonder vakantiegeld" }
      - { id: "p.xb.cak.woonlandfactor_fr", titel: "Woonlandfactor Frankrijk, voor de CAK-bijdrage", eenheid: "factor" }
      - { id: "p.nl.zorg.eigen_risico", titel: "Verplicht eigen risico", eenheid: "euro per jaar" }
      - { id: "p.nl.zorg.nominale_premie", titel: "Standaardpremie zorgtoeslag", eenheid: "euro per jaar" }
  domeinen:
    titel: "Blader in de datahub"
    tekst: "Kies eerst het land, dan het onderwerp. Tarieven en regels staan apart."
    alle: "Toon alle {n}"
    kiesLand: "Kies een land"
    kiesDomein: "Kies een onderwerp"
    waarden: "waarden"
    recht:
      FR: { naam: "Frans recht", bron: "Légifrance, BOFiP, Service-Public" }
      NL: { naam: "Nederlands recht", bron: "wetten.overheid.nl, Staatscourant, Belastingdienst" }
    tussen: "Tussen beide landen: belastingverdrag, CAK en Europese regels ({n})"
    volgorde: ["vastgoed", "erven-schenken", "inkomstenbelasting", "pensioen", "gezondheid", "ouderenzorg", "ondernemen", "energie", "administratie", "verdrag"]
    kort: { inkomstenbelasting: "Inkomstenbelasting", verdrag: "Belastingverdrag" }
    eerst: ["p.fr.tf.taxe_fonciere", "p.fr.th.taxe_habitation_residence_secondaire", "p.fr.koopakte.bedenktijd_koper", "p.fr.pv.exoneration_residence_principale", "p.fr.diagnostics.geldigheid_diagnostic_electrique", "p.fr.succ.abattement_per_kind", "p.fr.succ.barema_lijn_directe", "p.fr.succ.vrijstelling_echtgenoot", "p.nl.erf.vrijstelling_kind", "p.nl.erf.vrijstelling_partner", "p.nl.erf.tarieven", "p.nl.aow.bruto_alleenstaand", "p.nl.aow.bruto_partner", "p.nl.aow.pensioengerechtigde_leeftijd_per_jaar", "p.fr.retraite.wettelijke_leeftijd"]
  landgrens:
    tonen: true
    titel: "Een Nederlands tarief komt nooit in een Franse berekening"
    tekst: "En andersom ook niet. De datahub controleert dat bij elke bijwerking voor alle {n} berekeningen. Klopt er één niet, dan gaat er niets naar buiten."
    vakken:
      FR: { kop: "Franse berekeningen", nul: "Nederlandse tarieven" }
      NL: { kop: "Nederlandse berekeningen", nul: "Franse tarieven" }
    tussen: "Soms laat de wet zelf beide landen meetellen, zoals bij het belastingverdrag of de CAK-bijdrage. Dat recht staat apart, en de reden ligt vast."
    cafe: "Ook Café Claude let hierop: een nieuw antwoord krijgt pas akkoord na een tweede AI-controle, die ook kijkt of Nederlands en Frans recht door elkaar lopen."
  klopt:
    titel: "Zo weten wij dat het klopt"
    stappen:
      - { titel: "De wettekst bewaard", tekst: "Van {wetteksten} Franse wetteksten houden wij een vaste kopie. Zo zien wij precies wat er verandert." }
      - { titel: "Twee losse controles", tekst: "Voordat Peil zelf een waarde aanpast, moeten twee verschillende AI-modellen die los van elkaar in de officiële tekst terugvinden." }
      - { titel: "Een mens beslist waar nodig", tekst: "Verandert niet alleen het bedrag maar ook de regel, dan is menselijk akkoord nodig." }
    parameters: "Parameters"
    grondslagen: "Berekeningsgrondslagen"
    meter: "{vast} van de {totaal} zijn vastgesteld uit een officiële tekst."
    meterAria: "{p} procent vastgesteld"
    rest: "De overige waarden zijn geschat, voorlopig of nog zonder officiële bron. Die staan apart en presenteren wij niet als vaststaand."
    meer: "Lees hoe wij elk cijfer controleren"
    meerHref: "/zo-controleren-wij"
  tools:
    titel: "Rekentools op de datahub"
    tekst: "Het aantal waarden uit Peil per tool. Verandert een waarde, dan is bekend welke tools die gebruiken."
    alle: "Bekijk per tool welke waarden erin zitten"
    alleHref: "/manifest/tools"
  slot:
    titel: "En dan jouw dossier"
    tekst: "Bewaar je uitkomst in DossierFrankrijk. Verandert een waarde waarmee jij hebt gerekend, dan zie je dat in je dossier. Voor abonnees van Infofrankrijk."
    knop: "Zie hoe het werkt"
    href: "https://www.dossierfrankrijk.nl/login#zo-werkt-het"
  voet: { versie: "Peil", stand: "Stand", bronwacht: "Laatste bronwacht", uitgave: "Een uitgave van Communities Abroad" }
mutaties:
  titel: "Wat er verandert"
  titelKomend: "Wat er aankomt"
  tekst: "Wijzigingen die eraan komen, met de datum waarop ze ingaan. Eerst aangekondigd, dan vastgesteld, en pas daarna in gebruik in Peil."
  perDatum: "{wijzigingen} per {datum}"
  een: "wijziging"
  meer: "wijzigingen"
  alle: "Alle {n} wijzigingen, met bron en controles"
  alleHref: "/peil/wijzigingen"
  leeg: "Er staan nu geen wijzigingen met een ingangsdatum in de toekomst."
  geenGegevens: "nog geen gegevens"
  faseA: "Aangekondigd"
  faseB: "Vastgesteld"
  faseC: "In gebruik"
  datumOnbekend: "Datum nog niet bekend"
  bronOntbreekt: "Bron niet vermeld"
  bronLabel: "Bron"
  controleTwee: "door twee AI-controles bevestigd"
  controleOnder: "door één AI-controle bevestigd"
  was: "Was"
  nuKlein: "nu"
  vastgesteldEenAkkoord: "Vastgesteld, één AI-controle en goedgekeurd door de beheerder"
  controleEen: "controle bevestigd"
  controleMeer: "controles bevestigd"
  akkoord: "goedgekeurd door de beheerder"
  geenControles: "nog niet gecontroleerd"
  nu: "Nu:"
  wordt: "Wordt:"
  wordtOnbekend: "bedrag volgt"
  wordtOnbekendDatum: "datum volgt"
  nogNietDefinitief: "(nog niet definitief)"
  verwacht: "(verwacht)"
  verwachtNogNiet: "(verwacht, nog niet definitief)"
  eersteVan: "Hieronder de eerste {n}."
  bronregel: "Bron:"
  toonVolledig: "toon volledig"
  toonMinder: "toon minder"
  nieuwsbron: "nieuwsbron"
  nieuwsbericht: "nieuwsbericht overheid"
  wetsvoorstel: "wetsvoorstel, nog niet aangenomen"
  begrotingsstuk: "begrotingsstuk, niet vaststellend"
  volgensPeil: "Volgens Peil ongewijzigd."
  ongewijzigdBevestigd: "Bevestigd ongewijzigd"
  ongewijzigd: "Ongewijzigd"
  blijft: "Blijft:"
  blijftVerwacht: "Blijft naar verwachting:"
  volgensRegister: "Volgens Peil ongewijzigd, bron nog niet gelezen."
  meerOver: "Bron en controles"
  tot: "{n} wijzigingen tot en met {datum}"
  nieuwsbronUitleg: "geen officiële bron"
  ramingUitleg: "raming: verwachte waarde, nog niet wettelijk vastgesteld"
  fasen: "Aangekondigd: de wijziging is voorgesteld of aangekondigd en nog niet definitief; het bedrag in Peil is niet aangepast. Vastgesteld in de officiële tekst: de wijziging staat in de Staatscourant of het Journal officiel en Peil controleert haar nog. Wettelijk vastgesteld volgens de toelichting: de bron zegt dat de wet is vastgesteld, maar Peil heeft de officiële tekst nog niet gelezen. Vastgesteld: de wijziging is definitief en door twee AI-controles bevestigd, of door de beheerder goedgekeurd. In gebruik: Peil rekent nu met het nieuwe bedrag."
  plf: "PLF is de Franse begrotingswet van het volgende jaar (projet de loi de finances) in behandeling: nog niet aangenomen. Een bedrag met de toevoeging raming is een verwachte waarde, nog niet wettelijk vastgesteld."
alleMutaties:
  metaTitel: "Peil, alle wijzigingen met bron en controles"
  metaBeschrijving: "Alle aangekondigde, vastgestelde en ingegane wijzigingen van bedragen in Peil, met de officiële bron en de controles per wijziging."
  bovenregel: "wat er verandert"
  titel: "Alle {n} wijzigingen, met bron en controles"
  titelLeeg: "Alle wijzigingen"
  tekst: "Aangekondigd: {a}. Vastgesteld in de officiële tekst, controle door Peil loopt: {k}. Wettelijk vastgesteld volgens de toelichting, officiële tekst nog niet nagelezen: {w}. Vastgesteld: {b}. In gebruik: {c}. Ongewijzigd: {o}. Bij elke wijziging staat de bron en hoeveel controles de wijziging heeft doorstaan. Een gecorrigeerde regel toont alleen de geldende versie."
  ongewijzigdTitel: "Ongewijzigd"
  ongewijzigdTekst: "{n} regels die volgens Peil ongewijzigd blijven; bij {c} is dat door controles bevestigd. Ze tellen niet mee als wijziging."
  geenGegevens: "Nog geen gegevens."
  komend: "Eerstvolgende wijzigingen"
  legendaTitel: "Wat de statussen betekenen"
  zonderDatum: "Ingangsdatum nog niet bekend"
  voorbij: "Al ingegaan"
  terug: "Terug naar Peil"
---
