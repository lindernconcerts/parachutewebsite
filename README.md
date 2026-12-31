# Parachute Festival Lindern – Website

Offizielle Website des Parachute Festivals Lindern.
Gebaut mit [Astro](https://astro.build) · Gehostet auf [Cloudflare Pages](https://pages.cloudflare.com) · Quellcode auf GitHub.

**Stack:** Astro 5 · Tailwind CSS 3 · Motion (Scroll-Animationen) · Fuse.js (Band-Suche)

---

## Lokale Entwicklung

```bash
npm install        # Abhängigkeiten installieren (einmalig)
npm run dev        # Dev-Server starten → http://localhost:4321
npm run build      # Produktions-Build erstellen → /dist
npm run preview    # Build lokal vorschauen
```

Nach jedem `git push` auf den Hauptbranch wird die Website automatisch über Cloudflare Pages deployed.

---

## Jährliche Aufgaben – Festivaljahr wechseln

Grobe Reihenfolge: erst alles vorbereiten und testen, dann deployen wenn der Vorverkauf startet.

---

### 1. Festivaldatum, Ort & Ticketstatus

**Datei:** `src/data/site.json`

Hier startet jede Vorbereitung. Kopfzeile, Startseite, Tickets, Historie, Anreise und die Eventdaten für Google lesen ihre Angaben aus `nextEdition`.

```json
"nextEdition": {
  "year": 2027,
  "date": "2027-04-24T17:00:00+02:00",
  "endDate": "2027-04-25T02:00:00+02:00",
  "dateDisplay": "24. April 2027",
  "location": "Schützenplatz, Lindern (Oldenburg)",
  "ticketStatus": "soon",
  "ticketsUrl": null,
  "presaleStart": null,
  "doors": null,
  "pricePresale": null,
  "priceDoor": null,
  "lineup": []
}
```

| Feld | Bedeutung |
|---|---|
| `date`, `endDate` | Beginn und Ende mit Uhrzeit (Sommerzeit = `+02:00`) |
| `ticketStatus` | `"soon"` = VVK noch nicht gestartet, `"open"` = VVK läuft, `"soldout"` = ausverkauft. Steuert alle Ticket-Knöpfe und Hinweise |
| `ticketsUrl` | Link zu Eventfrog, zum Beispiel `"https://eventfrog.de/..."` |
| `presaleStart` | VVK-Start als Text, zum Beispiel `"1. Februar 2027"`. Erscheint sofort auf Startseite und Ticketseite |
| `doors` | Einlass als Text, zum Beispiel `"17 Uhr"` |
| `pricePresale`, `priceDoor` | Preise in Euro als Zahl, zum Beispiel `15` |
| `lineup` | Band-IDs aus `bands.json`, Headliner zuerst |

Was noch nicht feststeht, bleibt `null`. Dann erscheint es nicht auf der Seite. Der Tageszähler („Noch 114 Tage“) rechnet sich selbst aus.

**Location wechseln:** Falls das Festival an einem neuen Ort stattfindet, zusätzlich anpassen:

```json
"maps": {
  "embedUrl":          "...",   ← Neuen Google Maps Einbettungs-Link eintragen
  "directionsUrl":     "...",   ← Neuen Directions-Link eintragen
  "address":           "Neue Adresse, 12345 Ort",
  "parkingEmbedUrl":   "...",   ← Parkplatz-Karte anpassen
  "parkingDirectionsUrl": "..."
}
```

Zusätzlich die Anreise-Seite prüfen: `src/pages/anreise.astro` – dort sind Parkplatz-Beschreibungen und ggf. Taxi-Nummern als Text hinterlegt, die manuell angepasst werden müssen. Fest eingetragen ist der Schützenplatz außerdem im Kopfbild (`src/components/home/PosterHero.astro`), in den Eventdaten für Google (`src/lib/season.ts`, Adresse und Koordinaten) und in der Fußzeile (`src/components/layout/Footer.astro`).

---

### 2. CI-Farben, Logo & Favicon

**Farben** – nur in einer Datei: `src/styles/theme.css`

```css
--color-primary:   #c5138d;   /* Akzentfarbe (Buttons, Badges, Glow) */
--color-secondary: #6fc29d;   /* Sekundärfarbe (Announcement-Bar, Filter) */
--color-primary-text: #f07acc; /* Farbige SCHRIFT auf Dunkel: hellere Variante der Primary */
--color-dark:      #2c282a;   /* Dunkler Hintergrund (Header, Sections) */
--color-black:     #000000;   /* Seitenhintergrund */
```

Beim jährlichen CI-Tausch `--color-primary-text` immer mitanpassen: Der Wert muss auf `--color-black` und `--color-dark` mindestens 4.5:1 Kontrast erreichen (WCAG AA). `--color-primary` selbst ist nur für Flächen mit weißer Schrift da.

**Logo:** Zwei Dateien ersetzen: `src/assets/images/logo.png` (Kopfzeile, Startseite, Fußzeile, ohne Rand zugeschnitten) und `public/images/Logo.png` (Google). App-Symbole: `public/images/icon-192.png` und `icon-512.png`.

**Vorschaubild für geteilte Links** (WhatsApp, Instagram, Facebook): jedes Jahr neu als `public/images/og-{jahr}.jpg`, genau 1200 × 630 Pixel, höchstens 300 KB, mit Name, Datum und Ort. Das Jahr kommt aus `nextEdition.year`. Fehlt die Datei, schlägt `tests/site.test.mjs` an.

**Favicon:** `public/favicon.svg` ist das primäre Icon (Vektorformat, vom Browser bevorzugt). Zusätzlich `public/favicon.ico` als Fallback für ältere Browser ersetzen. Beide müssen gleich aussehen.

**Placeholder-Bilder ersetzen** – falls ein neues CI auch neue Platzhaltergrafiken braucht:

| Datei | Verwendet für |
|---|---|
| `src/assets/images/bands/placeholder.jpg` | Bands ohne Foto in der Band Library |

Partner ohne Logo erscheinen automatisch als Schriftzug.

**Fonts wechseln** – Fonts sind selbst-gehostet:
1. Neue woff2-Dateien unter `public/fonts/` ablegen (je Font: latin + latin-ext)
2. `@font-face`-Blöcke am Ende von `src/styles/theme.css` anpassen
3. `--font-heading` / `--font-body` CSS-Variablen in `theme.css` anpassen
4. `<link rel="preload">` Pfade in `src/layouts/BaseLayout.astro` aktualisieren
5. Falls Tailwind Font-Namen sich ändern: `tailwind.config.mjs` anpassen

---

### 3. Lineup veröffentlichen

1. Bands in `src/data/bands.json` anlegen (siehe Abschnitt 4).
2. Ihre IDs in `src/data/site.json` bei `nextEdition.lineup` eintragen, Headliner zuerst: `"lineup": ["band-1", "band-2"]`

Die Startseite und die Eventdaten für Google aktualisieren sich damit.

---

### 4. Band Library aktualisieren

**Datei:** `src/data/bands.json`

Neue Bands als Eintrag hinzufügen:

```json
{
  "id": "band-slug",
  "name": "Bandname",
  "genre": ["Rock", "Punk"],
  "image": "/images/bands/band-slug.jpg",
  "bio": "Kurze Beschreibung der Band.",
  "links": {
    "website":   "https://...",
    "spotify":   "https://open.spotify.com/artist/...",
    "instagram": "https://www.instagram.com/...",
    "facebook":  "https://www.facebook.com/..."
  },
  "parachuteFestivals": [2027],
  "headliner": false,
  "active": true
}
```

Bands, die wieder spielen – einfach das neue Jahr ergänzen:
```json
"parachuteFestivals": [2024, 2027]
```

**Bandbilder** unter `src/assets/images/bands/{band-slug}.jpg` ablegen, gern in voller Größe: Beim Build werden sie automatisch verkleinert. Im JSON bleibt der Pfad `/images/bands/...`.
Die Suche und der Jahresfilter aktualisieren sich automatisch.

---

### 5. Vorverkauf öffnen

In `src/data/site.json` bei `nextEdition`:

1. `ticketsUrl` mit dem Eventfrog-Link füllen
2. `pricePresale` und `priceDoor` eintragen
3. `ticketStatus` auf `"open"` setzen

Alle Knöpfe heißen dann „Tickets sichern“. Fehlt der Link bei `"open"`, bricht der Build mit einem Hinweis ab. Wenn alles weg ist: `"soldout"`.

**Am Tag nach dem Festival** schaltet nur der Tageszähler selbst um („Danke, das war 2027!“). Möglichst bald `nextEdition` auf das neue Jahr setzen (Abschnitt 1) und den Jahrgang in `historie.json` abschließen (Abschnitt 6). „So war …“ auf der Startseite nimmt dann das erste Foto aus `gallery.json`.

---

### 6. Festival Historie aktualisieren

**Datei:** `src/data/historie.json`

**Vor dem Festival** – neuen Eintrag ganz oben einfügen:
```json
{
  "year": 2027,
  "name": "Parachute Festival 2027",
  "era": "parachute",
  "location": "Schützenplatz, Lindern (Oldenburg)",
  "date": "24. April 2027",
  "poster": "/images/historie/2027.jpg",
  "description": "",
  "bands": [],
  "missing": false,
  "cancelled": false,
  "upcoming": true
}
```

**Nach dem Festival** – den abgelaufenen Eintrag vervollständigen:
```json
{
  "year": 2026,
  "upcoming": false,
  "description": "Kurze Beschreibung der Edition.",
  "bands": ["band-slug-1", "band-slug-2"]
}
```

Plakatbild unter `src/assets/images/historie/2027.jpg` (oder `.png`) ablegen.

Sobald ein vergangener Jahrgang Bands hat, bekommt er von selbst eine eigene Seite, zum Beispiel `/historie/2027/`, mit Plakat, Bands und den Fotos aus `gallery.json`.

---

### 7. AGB, Jugendschutz & Awareness prüfen

Diese Seiten enthalten rechtlich relevante Texte und müssen vor jedem Festival auf Aktualität geprüft werden. Es gibt keine zentralen Datendateien – alle Änderungen direkt in der jeweiligen `.astro`-Datei vornehmen.

| Seite | Datei | Was prüfen |
|---|---|---|
| AGB | `src/pages/agb.astro` | Datum, Veranstalter, Eventfrog-Konditionen, Ticketpreise |
| Jugendschutz | `src/pages/jugendschutz.astro` | Alkohol-/Tabakregeln, Bändchen-System, Kontaktdaten |
| Awareness | `src/pages/awareness.astro` | Awareness-Wort eintragen, Kontaktmöglichkeiten, Teamstruktur |

**Awareness-Wort** setzen (jährlich neu):
```html
<!-- In src/pages/awareness.astro den Platzhalter ersetzen: -->
<p class="font-heading text-2xl text-primary-text mb-2">Euer Awareness-Wort 2027</p>
```

---

### 8. Partner aktualisieren

**Datei:** `src/data/partners.json`

- Neue Partner hinzufügen (`"tier": "kooperation"` oder `"tier": "partner"`)
- Nicht mehr aktive Partner entfernen oder auf inaktiv setzen
- Logos unter `src/assets/images/partners/{id}.jpg` ablegen

---

### 9. FAQ aktualisieren

**Datei:** `src/data/faq.json`

- Datum in der Antwort auf "Wann findet das Festival statt?" aktualisieren
- Neue Fragen zu Änderungen (neue Location, neues Ticketing, etc.) ergänzen
- Veraltete Antworten korrigieren

---

### 10. Galerie ergänzen (nach dem Festival)

**Datei:** `src/data/gallery.json`

```json
{
  "year": 2027,
  "title": "Parachute Festival 2027",
  "googlePhotosUrl": "https://photos.app.goo.gl/...",
  "description": "Kurze Beschreibung der Edition.",
  "previews": [
    "/images/gallery/2027/1.jpg",
    "/images/gallery/2027/2.jpg"
  ]
}
```

Vorschaubilder unter `src/assets/images/gallery/2027/1.jpg` und `2.jpg` ablegen.

---

### 11. SEO & AI-Dateien aktualisieren

Nach dem Festivalwechsel diese Dateien prüfen:

| Datei | Was aktualisieren |
|---|---|
| `public/llms.txt` | Lineup, Datum, nächste Edition |
| `public/llms-full.txt` | Vergangene und nächste Edition, technische Infos |
| `public/ai.txt` | `Updated`-Datum auf aktuelles Datum setzen |
| `public/.well-known/security.txt` | `Expires`-Datum um ein Jahr verlängern |
| `src/layouts/BaseLayout.astro` | Organization-Schema: nur bei Adress- oder Kontaktänderungen |

---

## Technischer Überblick

```
public/                  Statische Dateien (werden 1:1 deployed)
├── fonts/               Selbst-gehostete Webfonts (woff2, latin + latin-ext)
├── images/              Logo, App-Symbole, Vorschaubild
├── _headers             Cloudflare Security- & Cache-Header
├── _redirects           URL-Weiterleitungen
├── robots.txt           Crawler-Regeln (inkl. AI-Crawler)
├── manifest.json        Web App Manifest
├── llms.txt             KI-Suchoptimierung (kompakt)
├── llms-full.txt        Erweiterte KI-Informationen (vollständig)
├── ai.txt               AI-Crawler-Richtlinien
├── humans.txt           Team-Infos
└── .well-known/
    └── security.txt     Sicherheitskontakt

src/
├── assets/images/       Alle übrigen Bilder, werden beim Build verkleinert
│   ├── bands/           Bandfotos: {band-id}.jpg
│   ├── partners/        Partner-Logos: {partner-id}.jpg/.png
│   ├── gallery/         Galerie-Vorschaubilder: {jahr}/1.jpg, 2.jpg
│   └── historie/        Festival-Plakate: {jahr}.jpg oder {jahr}.png
├── components/
│   ├── home/            PosterHero (Kopfbild), PosterWall (letzte Plakate), DaysLeft (Tageszähler)
│   ├── layout/          Header (animiertes Mobile-Menü), Footer
│   ├── bands/           BandCard
│   └── ui/              Picture (Bilder), FactList, SectionHeading, SocialLinks, BackToTop, Logo
├── data/                Inhalte (JSON) – hier werden die meisten Änderungen gemacht
│   ├── site.json        Festivaldatum, Ort, Social Links, Maps
│   ├── bands.json       Band Library
│   ├── partners.json    Partner & Sponsoren
│   ├── faq.json         FAQ-Fragen & Antworten
│   ├── gallery.json     Galerie-Links
│   └── historie.json    Festival-Timeline
├── styles/
│   ├── theme.css        ⭐ CI-Datei – Farben, Fonts (@font-face), Gradienten
│   └── global.css       Basis-Styles, Button-Klassen, Animationen
├── scripts/
│   └── scroll-animations.ts  Scroll-Entrances via IntersectionObserver + Motion
├── layouts/
│   ├── BaseLayout.astro HTML-Shell, Preload-Links, Meta-Tags, JSON-LD
│   └── PageLayout.astro Wrapper mit Header, Footer und Back-to-Top
├── lib/
│   ├── images.ts        Findet Bilder zu den Pfaden aus den JSON-Dateien
│   └── season.ts        Tageszähler, Ticket-Texte und Eventdaten aus site.json
└── pages/               Eine .astro Datei pro Seite

tests/                   Prüfungen (ab Node 22.18): erst bauen, dann node --test tests/season.test.mjs tests/site.test.mjs
```

---

## Cloudflare Pages – Einstellungen

| Einstellung | Wert |
|---|---|
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Node Version | `20` |

**Environment Variables:**

| Variable | Beschreibung |
|---|---|
| `PUBLIC_WEB3FORMS_KEY` | Web3Forms Access Key für das Kontaktformular |
| `NODE_VERSION` | `20` |

---

## Kontakt & Support

**Parachute Festival Lindern**
Teestube Lindern e.V. & Projektunterstützungsverein Lindern e.V.
📧 lindernconcerts@gmail.com
🌐 parachutefestival.de
