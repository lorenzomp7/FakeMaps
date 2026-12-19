# Craft spec: map interface (reference: Google Maps web)

Study made on 24/11/2026, only on what is visible on the public page `google.com/maps/@...` (allowed by robots.txt), at 1024 px (desktop) and 375 px (phone). No source code was read. What is taken from it are **interface patterns**, not graphics: no logo, icons, brand colors, text or images from Google.

## Observed patterns

### Desktop (≥ 768 px)
- **Full-screen map** as the background; everything else floats above it.
- **Narrow side rail on the left** (~72 px): icons + small label (Saved, Recent), with an isolated item at the bottom.
- **Floating search bar** at the top left: ~392 × 48 px, fully rounded corners (24 px radius), light shadow, search icon + a secondary action on the right.
- **Filter chips** in a row next to the search bar (32–48 px high), horizontally scrollable.
- **Detail panel on the left** when an item is selected: fixed width ~408 px, full height, collapsible with a tab on its right edge. Content, from the top:
  1. image/preview
  2. title (22 px, regular weight) + a row of metadata
  3. tabs (Overview / Reviews / About), 48 px high
  4. **action row**: 5 round buttons with an icon and a label underneath, 72 px wide each; the first one filled (primary action), the others outlined
  5. **info list**: one row per data point, icon on the left + text
- **Map controls at the bottom right**, grouped in a narrow column (~29 px): location, and zoom + and − joined in a single block (rounded corners only at the top and bottom).
- **Layer switcher** at the bottom left: square thumbnail with a label.

### Phone (375 px)
- **Full-width** search bar (8 px margins), 48 px high, pill-shaped; menu on the left, avatar on the right.
- **Bottom sheet** panel, full width, rounded top corners (10 px), with a handle at the top; it starts "ajar" so the map stays visible and is dragged upwards.
- Main actions in the panel as **48 px circles** with a label underneath.
- **"Your location" button**, pill-shaped, floating just above the panel.
- The desktop detail panel becomes this same bottom sheet.

### Measurements to reuse
- 8 px spacing scale (8 / 16 / 24 / 48).
- Minimum height of touch targets: 48 px on phones.
- Light, short shadows on floating elements (2–4 px blur).

## Proposed adaptation for BoatRadar
| Google Maps | BoatRadar |
|---|---|
| Place search | Search a boat by name / MMSI / port |
| Category chips (Restaurants, Hotels…) | Vessel type chips (Passenger, Cargo, Fishing, Pleasure…) |
| Place card on the left / bottom sheet | Boat card: name, flag, type, speed, course, last position, destination |
| Actions Directions / Save / Share | Follow on the map / Save / Show route / Share |
| Zoom and location controls | Same controls, grouped at the bottom right |
| Layer switcher | Layers: map / satellite / nautical chart (if available) |

## What we do NOT take
Google's logo and name, proprietary icons, the red marker, the brand's palette and fonts, text, images. BoatRadar keeps its own colors, fonts and icons (or open-source sets such as Material Symbols).
