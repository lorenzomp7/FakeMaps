// External services, all free and based on OpenStreetMap.
// Respect their usage rules: few requests, debounced search, no bulk use.
//  - Search:    Photon (komoot)              https://photon.komoot.io
//  - Nearby:    Overpass API                 https://overpass-api.de
//  - Routes:    OSRM on routing.openstreetmap.de (FOSSGIS)
import { t, hasKey, LANG } from './i18n.js?v=7';

const PHOTON = 'https://photon.komoot.io';
const NOMINATIM = 'https://nominatim.openstreetmap.org';
// Overpass is often overloaded: servers are tried one after another, with a short timeout.
const OVERPASS = ['https://overpass-api.de/api/interpreter'];
const ROUTING = 'https://routing.openstreetmap.de';
// Photon returns local names by default; English is requested explicitly.
const photonLang = (u) => { if (LANG === 'en') u.searchParams.set('lang', 'en'); return u; };

function withTimeout(signal, ms) {
  const timer = AbortSignal.timeout(ms);
  return signal && AbortSignal.any ? AbortSignal.any([signal, timer]) : (signal || timer);
}
async function getJSON(url, { timeout = 12000, signal, ...opts } = {}) {
  const res = await fetch(url, { ...opts, signal: withTimeout(signal, timeout) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// ---------- place type labels (texts live in js/i18n/*.js as 'poi.<osm key>:<osm value>') ----------
const ICONS_BY_KEY = {
  amenity: 'location_on', tourism: 'attractions', shop: 'grocery', leisure: 'park', railway: 'train', public_transport: 'train',
  highway: 'navigation', place: 'location_on', historic: 'museum',
};
const ICONS = {
  'amenity:restaurant': 'restaurant', 'amenity:fast_food': 'restaurant', 'amenity:cafe': 'local_cafe', 'amenity:bar': 'local_bar',
  'amenity:pub': 'local_bar', 'amenity:pharmacy': 'local_pharmacy', 'amenity:fuel': 'local_gas_station', 'tourism:hotel': 'hotel',
  'tourism:guest_house': 'hotel', 'tourism:hostel': 'hotel', 'tourism:museum': 'museum', 'tourism:gallery': 'museum',
  'shop:supermarket': 'grocery', 'shop:convenience': 'grocery', 'leisure:park': 'park', 'leisure:garden': 'park',
};
const HERO = {
  restaurant: ['#ffd8b5', '#f6a96b'], local_cafe: ['#f2dcc6', '#c99f7a'], local_bar: ['#f6cde0', '#d98ab0'], hotel: ['#e3d7fb', '#b29bef'],
  museum: ['#d9e7fc', '#8fb4f2'], attractions: ['#d9e7fc', '#8fb4f2'], local_pharmacy: ['#fcd8d6', '#ef8f8a'],
  local_gas_station: ['#d6eef7', '#7fc4de'], grocery: ['#d9f0dd', '#86c995'], park: ['#d4f0d0', '#79c57a'], train: ['#dde3ea', '#9aa8b8'],
};

const pretty = (v) => { const s = String(v).replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };
export function categoryLabel(key, value) {
  if (!key) return value ? pretty(value) : t('place.generic');
  const id = `poi.${key}:${value}`;
  return hasKey(id) ? t(id) : pretty(value || key);
}
// Guess the OSM key (amenity, tourism...) from a value such as "restaurant" or "museum".
export function guessKey(value) {
  return ['amenity', 'tourism', 'shop', 'leisure', 'railway', 'historic', 'aeroway'].find((k) => hasKey(`poi.${k}:${value}`)) || null;
}
export function categoryIcon(key, value) {
  return ICONS[`${key}:${value}`] || ICONS_BY_KEY[key] || 'location_on';
}
export function heroColors(icon) { return HERO[icon] || ['#cfe0fb', '#a8c7fa']; }

// ---------- Photon ----------
function photonToPlace(f) {
  const p = f.properties || {};
  const [lng, lat] = f.geometry.coordinates;
  const street = [p.street, p.housenumber].filter(Boolean).join(' ');
  const cityLine = [p.postcode, p.city || p.town || p.village || p.district].filter(Boolean).join(' ');
  const name = p.name || street || p.city || t('place.unnamed');
  const addrParts = [street !== name ? street : '', cityLine, p.state, p.country].filter(Boolean);
  return {
    id: p.osm_type && p.osm_id ? `${p.osm_type}${p.osm_id}` : null,
    name, lat, lng,
    key: p.osm_key, value: p.osm_value,
    cat: categoryLabel(p.osm_key, p.osm_value),
    icon: categoryIcon(p.osm_key, p.osm_value),
    addr: addrParts.join(', '),
    short: [street !== name ? street : '', p.city || p.town || p.village, p.country].filter(Boolean).join(', '),
    extent: p.extent || null,
    tags: {},
  };
}

export async function search(q, { lat, lng, limit = 8, signal } = {}) {
  const u = new URL(`${PHOTON}/api/`);
  u.searchParams.set('q', q);
  u.searchParams.set('limit', String(limit));
  u.searchParams.append('osm_tag', '!boundary'); // no administrative boundaries among the suggestions
  photonLang(u);
  if (lat != null) { u.searchParams.set('lat', lat.toFixed(4)); u.searchParams.set('lon', lng.toFixed(4)); }
  const data = await getJSON(u, { signal });
  return (data.features || []).map(photonToPlace);
}

export async function reverse(lat, lng) {
  const u = new URL(`${PHOTON}/reverse`);
  u.searchParams.set('lat', lat.toFixed(6));
  u.searchParams.set('lon', lng.toFixed(6));
  photonLang(u);
  const data = await getJSON(u);
  return data.features?.[0] ? photonToPlace(data.features[0]) : null;
}

// ---------- Overpass ----------
export const CATEGORIES = [
  { id: 'restaurant', nom: 'restaurant', label: t('cat.restaurant'), icon: 'restaurant', q: 'nwr["amenity"~"^(restaurant|fast_food)$"]' },
  { id: 'hotel', nom: 'hotel', label: t('cat.hotel'), icon: 'hotel', q: 'nwr["tourism"~"^(hotel|guest_house|hostel)$"]' },
  { id: 'todo', nom: 'attraction', label: t('cat.todo'), icon: 'attractions', q: 'nwr["tourism"~"^(attraction|viewpoint)$"]' },
  { id: 'museum', nom: 'museum', label: t('cat.museum'), icon: 'museum', q: 'nwr["tourism"~"^(museum|gallery)$"]' },
  { id: 'transit', nom: 'railway station', label: t('cat.transit'), icon: 'train', q: 'nwr["railway"~"^(station|halt)$"]' },
  { id: 'bar', nom: 'bar', label: t('cat.bar'), icon: 'local_bar', q: 'nwr["amenity"~"^(bar|cafe|pub)$"]' },
  { id: 'pharmacy', nom: 'pharmacy', label: t('cat.pharmacy'), icon: 'local_pharmacy', q: 'nwr["amenity"="pharmacy"]' },
  { id: 'fuel', nom: 'fuel', label: t('cat.fuel'), icon: 'local_gas_station', q: 'nwr["amenity"="fuel"]' },
  { id: 'grocery', nom: 'supermarket', label: t('cat.grocery'), icon: 'grocery', q: 'nwr["shop"~"^(supermarket|convenience)$"]' },
  { id: 'park', nom: 'park', label: t('cat.park'), icon: 'park', q: 'nwr["leisure"="park"]["name"]' },
];

const MAIN_KEYS = ['amenity', 'tourism', 'shop', 'leisure', 'railway', 'public_transport', 'historic', 'office', 'craft', 'healthcare', 'place', 'highway', 'building'];

export function overpassToPlace(el) {
  const tg = el.tags || {};
  const key = MAIN_KEYS.find((k) => tg[k]) || null;
  const value = key ? tg[key] : null;
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  const street = [tg['addr:street'], tg['addr:housenumber']].filter(Boolean).join(' ');
  const city = [tg['addr:postcode'], tg['addr:city']].filter(Boolean).join(' ');
  return {
    id: `${el.type[0].toUpperCase()}${el.id}`,
    name: tg.name || tg.brand || categoryLabel(key, value),
    lat, lng, key, value,
    cat: categoryLabel(key, value),
    icon: categoryIcon(key, value),
    addr: [street, city].filter(Boolean).join(', '),
    short: street || '',
    tags: tg,
  };
}

async function overpass(query, signal) {
  let lastErr;
  for (const url of OVERPASS) {
    try {
      const data = await getJSON(url, { method: 'POST', body: new URLSearchParams({ data: query }), signal, timeout: 6000 });
      return (data.elements || []).filter((e) => (e.lat ?? e.center?.lat) != null);
    } catch (e) {
      if (signal?.aborted) throw e;
      lastErr = e;
    }
  }
  throw lastErr;
}

// ---------- Nominatim (fallback: at most one request per second, never for autocomplete) ----------
function nominatimToPlace(x) {
  const a = x.address || {};
  const tg = { ...(x.extratags || {}) };
  if (x.name) tg.name = x.name;
  const road = [a.road, a.pedestrian, a.square].find((r) => r && !/^[\d_]+$/.test(r)); // drop internal codes like "1_33051"
  const street = [road, road ? a.house_number : null].filter(Boolean).join(' ');
  const city = [a.postcode, a.city || a.town || a.village || a.suburb].filter(Boolean).join(' ');
  return {
    id: x.osm_type && x.osm_id ? `${x.osm_type[0].toUpperCase()}${x.osm_id}` : null,
    name: x.name || String(x.display_name || '').split(',')[0],
    lat: +x.lat, lng: +x.lon, key: x.category, value: x.type,
    cat: categoryLabel(x.category, x.type), icon: categoryIcon(x.category, x.type),
    addr: [street, city, a.state, a.country].filter(Boolean).join(', '),
    short: street || '',
    tags: tg,
  };
}
async function nominatimLookup(id, signal) {
  const u = new URL(`${NOMINATIM}/lookup`);
  u.searchParams.set('osm_ids', id);
  u.searchParams.set('format', 'jsonv2');
  u.searchParams.set('extratags', '1');
  u.searchParams.set('addressdetails', '1');
  u.searchParams.set('accept-language', LANG);
  const data = await getJSON(u, { signal, timeout: 10000 });
  return data[0] ? nominatimToPlace(data[0]) : null;
}
async function nominatimCategory(phrase, [w, s, e, n], signal) {
  const u = new URL(`${NOMINATIM}/search`);
  u.searchParams.set('q', phrase);
  u.searchParams.set('viewbox', `${w},${n},${e},${s}`);
  u.searchParams.set('bounded', '1');
  u.searchParams.set('limit', '40');
  u.searchParams.set('format', 'jsonv2');
  u.searchParams.set('addressdetails', '1');
  u.searchParams.set('extratags', '1');
  u.searchParams.set('accept-language', LANG);
  return (await getJSON(u, { signal, timeout: 10000 })).map(nominatimToPlace);
}

export async function nearbyCategory(cat, bounds, { limit = 60, signal } = {}) {
  const [w, s, e, n] = bounds;
  // Nominatim first (fast and stable, up to 40 results), then Overpass as a fallback.
  try {
    const items = await nominatimCategory(cat.nom, bounds, signal);
    if (items.length) return items;
  } catch (err) { if (signal?.aborted) throw err; }
  const q = `[out:json][timeout:15];(${cat.q}(${s},${w},${n},${e}););out center tags ${limit};`;
  return (await overpass(q, signal)).map(overpassToPlace);
}

export async function nearbyAround(lat, lng, radius = 300, { limit = 25, signal } = {}) {
  const u = new URL(`${PHOTON}/reverse`);
  u.searchParams.set('lat', lat.toFixed(6));
  u.searchParams.set('lon', lng.toFixed(6));
  u.searchParams.set('radius', String(radius / 1000));
  u.searchParams.set('limit', String(limit));
  photonLang(u);
  const data = await getJSON(u, { signal });
  return (data.features || []).filter((f) => f.properties?.name && !['highway', 'place', 'building', 'boundary'].includes(f.properties.osm_key))
    .map(photonToPlace);
}

// Fetches the full OSM tags of an element (opening hours, phone, website...).
export async function details(place, signal) {
  let q;
  if (place.id && /^[NWR]\d+$/.test(place.id)) {
    try { const p = await nominatimLookup(place.id, signal); if (p) return p; } catch (e) { if (signal?.aborted) throw e; }
    const type = { N: 'node', W: 'way', R: 'relation' }[place.id[0]];
    q = `[out:json][timeout:15];${type}(${place.id.slice(1)});out center tags;`;
  } else if (place.name) {
    // place tapped on the map: find the OSM element with the same name nearby (Photon), then its details (Nominatim)
    try {
      const near = await nearbyAround(place.lat, place.lng, 80, { limit: 10, signal });
      const hit = near.find((x) => x.id && x.name.toLowerCase() === place.name.toLowerCase());
      if (hit) { const p = await nominatimLookup(hit.id, signal); if (p) return p; }
    } catch (e) { if (signal?.aborted) throw e; }
    const name = place.name.replace(/(["\\])/g, '\\$1');
    q = `[out:json][timeout:15];nwr["name"="${name}"](around:60,${place.lat},${place.lng});out center tags 1;`;
  } else return null;
  const els = await overpass(q, signal);
  return els[0] ? overpassToPlace(els[0]) : null;
}

// ---------- Routes ----------
export const MODES = [
  { id: 'car', label: t('mode.car'), icon: 'directions_car', path: 'routed-car' },
  { id: 'foot', label: t('mode.foot'), icon: 'directions_walk', path: 'routed-foot' },
  { id: 'bike', label: t('mode.bike'), icon: 'directions_bike', path: 'routed-bike' },
];

export async function route(from, to, modeId, signal) {
  const mode = MODES.find((m) => m.id === modeId) || MODES[0];
  const coords = `${from.lng},${from.lat};${to.lng},${to.lat}`;
  const u = `${ROUTING}/${mode.path}/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true&alternatives=true`;
  const data = await getJSON(u, { signal });
  if (data.code !== 'Ok') throw new Error(data.message || data.code);
  return data.routes;
}

const TURN_KEY = { left: 'turn.left', right: 'turn.right', 'slight left': 'turn.slightLeft', 'slight right': 'turn.slightRight',
  'sharp left': 'turn.sharpLeft', 'sharp right': 'turn.sharpRight', straight: 'turn.straight', uturn: 'turn.uturn' };

// Picks "<key>.on" when the street has a name, "<key>" otherwise; whole sentences, never glued fragments.
const sentence = (key, name, params = {}) => t(name ? `${key}.on` : key, { ...params, name });

export function stepText(step) {
  const m = step.maneuver || {};
  const name = step.name || '';
  const dir = TURN_KEY[m.modifier] ? t(TURN_KEY[m.modifier]) : '';
  switch (m.type) {
    case 'depart': return sentence('step.depart', name);
    case 'arrive': return t('step.arrive');
    case 'turn': case 'end of road':
      return m.modifier === 'straight' ? sentence('step.straight', name) : sentence('step.turn', name, { dir }).replace(/\s+/g, ' ');
    case 'continue': case 'new name': return sentence('step.continue', name);
    case 'merge': return sentence('step.merge', name);
    case 'on ramp': return sentence('step.onRamp', name);
    case 'off ramp': return sentence('step.offRamp', name);
    case 'fork': return sentence('step.fork', name, { dir }).replace(/\s+/g, ' ');
    case 'roundabout': case 'rotary':
      return m.exit ? sentence('step.roundabout', name, { n: m.exit }) : sentence('step.roundaboutEnter', name);
    case 'exit roundabout': case 'exit rotary': return sentence('step.exitRoundabout', name);
    default: return sentence('step.default', name);
  }
}
export function stepIcon(step) {
  const mod = step.maneuver?.modifier || '';
  if (step.maneuver?.type === 'arrive') return 'location_on';
  if (mod.includes('left')) return 'chevron_left';
  if (mod.includes('right')) return 'chevron_right';
  return 'navigation';
}

export function fmtDuration(s) {
  const m = Math.round(s / 60);
  if (m < 60) return `${Math.max(m, 1)} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60 ? `${m % 60} min` : ''}`.trim();
}
export function fmtDistance(m) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', t('decimal'))} km`;
}
