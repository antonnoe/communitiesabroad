# CommunitiesAbroad

Corporate website voor communitiesabroad.com.

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Taal**: TypeScript (strict mode)
- **Styling**: Tailwind CSS v4 (CSS-based config via `@theme inline` in `globals.css`)
- **Linting**: ESLint met `eslint-config-next`
- **Package Manager**: npm

## Huisstijl

- **Primaire kleur**: `#800000` (maroon) — gebruik Tailwind's opacity modifier: `bg-primary`, `bg-primary/10`, `text-primary/80`, etc.
- **Lettertypen**: Poppins (h1, h2, h3) en Mulish (body tekst) via Google Fonts `<link>`
- **Regelafstand**: 1.8em voor body tekst, 1.3em voor headings
- **Taal**: Nederlands (`lang="nl"`)

## Project Structuur

```
content/              # Markdown content (YAML frontmatter)
├── home.md           # Homepage content (incl. 'uitgelicht': blokken met telefoonkader, screens met optionele live-iframe)
├── diensten.md       # Diensten pagina content
├── over-ons.md       # Over Ons pagina content
├── contact.md        # Contact pagina content
├── hoe-wij-werken.md # Hoe wij werken pagina content
├── partners.md       # Partners pagina content
├── peil.md           # Peil pagina content
├── toolkaart.md      # Teksten van de toolkaarten onder /manifest
├── footer.md         # Footer content
└── legal/            # Juridische HTML-documenten (eigen styling)
    ├── privacyverklaring.html
    └── algemene-voorwaarden.html
src/
├── app/              # App Router pagina's en layouts
│   ├── layout.tsx    # Root layout (Header + Footer + fonts)
│   ├── page.tsx      # Homepage
│   ├── over-ons/     # Over Ons pagina
│   ├── diensten/     # Diensten pagina
│   ├── hoe-wij-werken/  # Hoe wij werken pagina
│   ├── partners/     # Partners pagina
│   ├── peil/         # Peil, openbare pagina (zoeken, wijzigingen, bladeren per domein, controles, tools; getallen uit public/manifest/peil-werving.json en peil-pagina.json, teksten uit content/peil.md onder `pagina`) (+ /peil/wijzigingen)
│   ├── manifest/     # /manifest/tools (overzicht) en /manifest/tool/[slug] (toolkaart)
│   ├── api/peil-melding/  # POST-route voor een melding bij een toolkaart
│   ├── contact/      # Contact pagina
│   ├── privacyverklaring/     # Privacyverklaring (uit content/legal/)
│   └── algemene-voorwaarden/  # Algemene Voorwaarden (uit content/legal/)
├── components/       # Gedeelde React componenten
│   ├── header.tsx    # Site header met navigatie
│   ├── footer.tsx    # Site footer (content uit footer.md)
│   ├── melding-formulier.tsx, kopieer-bronregel.tsx, open-bij-anker.tsx, peil-zoek-frame.tsx
├── lib/              # Utilities
│   ├── content.ts    # Markdown/frontmatter parser (gray-matter)
│   ├── legal.ts      # Leest de juridische HTML-documenten uit content/legal/
│   └── toolkaart.ts  # Leest de toolkaart-data uit public/manifest/
public/
├── beeld/            # Afbeeldingen (peil-kop, screen-*.webp: schermafbeeldingen 390x844 @2x voor de telefoonkaders)
├── logo/             # Logo's en pictogrammen
├── manifest/         # Peil-data (peil-zoek.json, tools/*.json), peil-zoek.html en kennispiramide.html (door Infofrankrijk in een iframe getoond)
└── manifest.webmanifest
scripts/              # peil-export.mjs (maakt de Peil-data), peil-export.test.mjs, peil-trefwoorden.mjs
```

## Content Beheer

Alle paginateksten staan in `content/*.md` als YAML frontmatter. Bewerk een `.md`-bestand in de GitHub web interface en commit — Vercel rebuildt automatisch.

De utility `src/lib/content.ts` leest en parsed de markdown-bestanden met `gray-matter`.

## Commando's

```bash
npm run dev       # Start dev server (Turbopack)
npm run build     # Productie build
npm run start     # Start productie server
npm run lint      # ESLint draaien
npm run test:peil # Test van scripts/peil-export.mjs
```

## Live adres en hoe het live gaat

- Live: https://communitiesabroad.com. Er is geen `vercel.json`; Vercel bouwt na elke commit op de hoofdtak automatisch.
- `next.config.ts` bevat een permanente redirect van `/manifest/tool/infopoche` naar `/manifest/tool/energieportaal`.

## Peil, toolkaarten en externe diensten

- De Peil-data (`public/manifest/peil-zoek.json` en `public/manifest/tools/*.json`) komt uit `scripts/peil-export.mjs` (zie README, onderdeel Peil-export). De pagina's `/manifest/tools` en `/manifest/tool/<slug>` worden bij de build uit die JSON gemaakt.
- Open keuken van `/peil`: `peil-open.json` (tellers), `peil-mutaties.json` (mutatierapport uit data/mutaties.json van Peil), `peil-waarschuwer.json` (peil/waarschuwer.json, terugval peil/bewaking.json), allemaal door `scripts/peil-export.mjs`; ontbrekende invoer geeft stand `geen_invoer`. Helpers in `src/lib/peil-open.ts`.
- Strikte scheiding Frankrijk en Nederland (19-12-2026): `/peil` toont land, dan onderwerp, dan soort (tarieven, regels, berekeningsgrondslagen, marktprijzen; `scripts/peil-soort.json`). `scripts/peil-landgrens.mjs` laat de export stoppen als een Franse berekeningsgrondslag een Nederlandse waarde gebruikt of andersom; recht tussen beide landen (XB) mag alleen via `KRUISPUNTEN`, met een reden per regel. Het onderdeel "landgrens" op `/peil` staat aan sinds 20-12-2026 (`tonen` in `content/peil.md`). Werknotities en interne codes uit Peil gaan niet mee naar buiten (`zonderWerknotitie`, `zonderInterneCodes`, test in `peil-export.test.mjs`).
- "Volg één waarde door het netwerk" op `/peil` (mock-up akkoord 20-12-2026): `src/lib/peil-volg.mjs` (puur, getest) kiest de eerstvolgende wijziging van de parameter in `content/peil.md` (`pagina.volg`), en na de ingangsdatum de laatste; `src/components/peil-volg.tsx` toont haar. Geen bedrag in code of tekst. Is iets niet eenduidig, dan vervalt het onderdeel. De kop belooft alleen dat wij weten welke rekentools mee moeten: nog niet elke tool wordt door Peil automatisch bijgewerkt. Pas die tekst pas aan als dat wel zo is.
- `POST /api/peil-melding` (`src/app/api/peil-melding/route.ts`) stuurt een melding bij een toolkaart door naar de intake van de cockpit (antonnoe-antons-cockpit-private.vercel.app, pad `/api/intake/melding`). Honingpot en een rem van 5 meldingen per uur per IP, in het geheugen.
- Google Fonts (Poppins, Mulish) worden in `layout.tsx` geladen. De repo gebruikt geen omgevingsvariabelen.

## Conventies

- Gebruik de App Router (`src/app/`) voor alle pagina's — gebruik niet de Pages Router.
- Componenten zijn standaard server components. Voeg `"use client"` alleen toe bij client interactiviteit.
- Gebruik de `@/*` path alias om te importeren vanuit `src/`.
- Tailwind v4 theme tokens zijn gedefinieerd in `src/app/globals.css` via `@theme inline`.
- Kleurvariaties via Tailwind opacity modifiers: `bg-primary/5`, `bg-primary/10`, `text-primary/80`, etc.
- Alle pagina's exporteren `Metadata` voor SEO.
- Componenten in `src/components/`. Gebruik lowercase bestandsnamen met koppeltekens.
- URL-paden zijn Nederlandstalig: `/over-ons`, `/diensten`, `/contact`.
- Geen hardcoded teksten in componenten — content komt uit `content/*.md`.
- Juridische pagina's (`/privacyverklaring`, `/algemene-voorwaarden`) hebben eigen inline CSS en worden niet aangestuurd vanuit markdown.

Laatst nagelopen: 5 november 2026
