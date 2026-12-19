# FakeMaps

🇬🇧 English · [🇮🇹 Italiano](README.it.md)

A web map with an interface **inspired by** Google Maps, built from scratch with open data and open-source software.

## 🗺️ [Open the map → lorenzomp7.github.io/FakeMaps](https://lorenzomp7.github.io/FakeMaps/)

It runs in the browser, on desktop and mobile, with nothing to install and no account.

> ⚠️ **Personal, unofficial, non-profit project.**
> FakeMaps is a development exercise made for study and personal use.
> It is not affiliated with, endorsed by, or sponsored by Google LLC.
> **Not a single line of Google Maps code was copied.** See the [Legal notice](#legal-notice).

## What it does
- Full-screen vector map with three styles (Default, Light, Minimal) and map labels in your language
- Search with suggestions as you type
- Quick category filters (Restaurants, Hotels, Things to do, Museums, Transit, Bars, Pharmacies, Fuel, Supermarkets, Parks) with «Search this area»
- Place card with «Overview» and «Details» tabs: address, opening hours, website, phone, wheelchair accessibility, and every OSM tag in the «Details» tab
- Actions: Directions, Save, Nearby, Share, Copy coordinates, Suggest an edit (on OpenStreetMap)
- Directions by car, on foot and by bike, with alternative routes and turn-by-turn steps
- Right-click (or long press on a phone) to drop a pin
- Your location, zoom controls, scale
- Saved places and Recents (stored only in your browser), shareable links, native share sheet where available
- Menu with «About and credits», a language selector (English, Italiano) and a link to the source code
- On a phone: a bottom sheet you can drag up; on desktop: a collapsible side column

## Languages
The interface is available in **English** (default) and **Italiano**. The language is chosen from the menu, otherwise from your browser, otherwise English. Map labels, place types, search results and turn-by-turn directions follow the chosen language.

To add a language: copy `js/i18n/en.js` to `js/i18n/<code>.js`, translate the values (keep the `{placeholders}` and HTML tags), register it in `js/i18n.js` and `tools/check-i18n.mjs`, then run `npm run check:i18n`. The check fails if a key is missing, extra or untranslated.

## Privacy
No account and no tracking. Saved places and recents stay in your browser (`localStorage`). Searches, place lookups and route requests are sent to the public services listed below.

## Legal notice

**Inspiration, not copying.** FakeMaps' interface recalls Google Maps in how its elements are laid out
(search bar, filters, side panel, map controls). It was built with a *clean room* method:

- only **what anyone sees** when opening the public Google Maps page in a browser was observed:
  position and size of elements, behaviour of the panels;
- the source code (HTML, CSS, JavaScript) of Google Maps was **not** read, downloaded, decompiled or copied;
- Google APIs were **not** intercepted or used;
- **all the code in this repository was written from scratch.**

The observations made are documented in [`.craft/google-maps/spec.md`](.craft/google-maps/spec.md).

**What is not used from Google.** No trademark, product name, logo, icon, marker, proprietary font (Google Sans),
image, text, map data, search result or Google service. Icons are Material Symbols and the font is Roboto,
both released under open-source licenses (see below). Maps, search and routes come from OpenStreetMap and related services.

**Trademarks.** «Google» and «Google Maps» are trademarks of Google LLC. They are mentioned here only to name the source of
the interface's inspiration, with no connection to Google.

**Purpose.** Personal project, for study and experimentation, with no commercial aim, no advertising and no data collection.
It is not meant to replace navigation services: routes are indicative, always check road signs.

**Reports.** If you believe something in this repository infringes your rights, open an
[issue](https://github.com/lorenzomp7/FakeMaps/issues): the content will be reviewed and, if necessary, removed.

## Services used (free, no key)
| Feature | Service | Usage rules |
|---|---|---|
| Map tiles | [OpenFreeMap](https://openfreemap.org) (OpenMapTiles) | OpenStreetMap attribution required |
| Search | [Photon](https://photon.komoot.io) by komoot | moderate use |
| Details and categories | [Nominatim](https://nominatim.openstreetmap.org) | max 1 request per second, never for autocomplete |
| Categories (fallback) | [Overpass API](https://overpass-api.de) | moderate use, often overloaded |
| Routing | [OSRM by FOSSGIS](https://routing.openstreetmap.de) | moderate use |

These are shared public services, fine for personal use. Many users would need self-hosted instances or paid providers.

## Run locally
```bash
npm install
npm run build:assets   # copies MapLibre, fonts and icons into vendor/ and assets/
npm run serve          # http://localhost:4173
```
It is a static site. Every push to `main` publishes it to GitHub Pages through `.github/workflows/pages.yml`.

`npm run capture` takes screenshots of the app with Playwright, used to compare the interface with the observations in `.craft/`.

## Project structure
| Path | Content |
|---|---|
| `index.html` | page shell (search bar, panel, controls, menu) |
| `js/app.js` | interface, map, panels, state |
| `js/i18n.js`, `js/i18n/` | translations: `en.js` is the source (default and fallback), `it.js` is the Italian pack |
| `js/services.js` | Photon, Nominatim, Overpass and OSRM clients |
| `css/app.css` | styles |
| `vendor/`, `assets/` | MapLibre GL JS, Roboto font, Material Symbols icons (generated by `build:assets`) |
| `tools/` | asset build script and `check-i18n.mjs` (translation completeness check) |
| `.craft/` | interface observations, capture scripts and reference screenshots |

## Authors
- [Lorenzo Mainetti](https://github.com/lorenzomp7): idea, project direction and review
- Claude (Anthropic): code writing, under Lorenzo's guidance

## Credits and licenses
- Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL
- [MapLibre GL JS](https://maplibre.org), BSD-3-Clause (`vendor/maplibre/LICENSE.txt`)
- Roboto font, SIL Open Font License 1.1 (`assets/fonts/LICENSE-Roboto.txt`)
- Material Symbols icons, Apache 2.0 (`assets/LICENSE-MaterialSymbols.txt`)
