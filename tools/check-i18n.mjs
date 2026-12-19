// Completeness gate for translations: run with `npm run check:i18n` (exit code 1 on any failure).
// English (js/i18n/en.js) is the source; every other pack must match it exactly.
import { readFileSync, readdirSync } from 'node:fs';
import en from '../js/i18n/en.js';
import it from '../js/i18n/it.js';

const PACKS = { it };
// values that legitimately stay identical to English (brand names, true cognates)
const ALLOW_IDENTICAL = { it: new Set(['menu', 'pin.cat', 'style.positron', 'poi.amenity:fast_food', 'poi.amenity:bar', 'poi.amenity:pub',
  'poi.tourism:hotel', 'poi.amenity:cinema', 'cat.hotel', 'cat.bar', 'about.softwareTitle', 'about.privacyTitle', 'dir.via',
  'poi.amenity:atm', 'poi.amenity:cafe']) };

const fails = [];
const fail = (check, lang, key, why) => fails.push(`FAIL ${check} ${lang} ${key}: ${why}`);
const placeholders = (v) => [...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
const tags = (v) => [...v.matchAll(/<\/?[a-z]+/gi)].map((m) => m[0].toLowerCase()).sort().join(',');

for (const [lang, pack] of Object.entries(PACKS)) {
  for (const k of Object.keys(en)) if (!(k in pack)) fail('parity', lang, k, 'missing key');
  for (const k of Object.keys(pack)) if (!(k in en)) fail('parity', lang, k, 'extra key (typo?)');
  for (const [k, v] of Object.entries(pack)) {
    if (!(k in en)) continue;
    if (!String(v).trim()) fail('empty', lang, k, 'empty value');
    if (placeholders(v) !== placeholders(en[k])) fail('placeholders', lang, k, `{${placeholders(en[k])}} expected, {${placeholders(v)}} found`);
    if (tags(v) !== tags(en[k])) fail('markup', lang, k, 'HTML tags differ from the English source');
    if (v === en[k] && !ALLOW_IDENTICAL[lang]?.has(k) && /[a-z]{3}/i.test(v)) fail('untranslated', lang, k, 'identical to English');
  }
}

// every key used in the code must exist in the source pack
const files = ['index.html', ...readdirSync('js').filter((f) => f.endsWith('.js') && f !== 'i18n.js').map((f) => `js/${f}`)];
const used = new Set();
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\bt\('([^']+)'/g)) used.add(m[1]);
  for (const m of src.matchAll(/data-i18n="([^"]+)"/g)) used.add(m[1]);
  for (const m of src.matchAll(/data-i18n-attr="([^"]+)"/g)) m[1].split(',').forEach((p) => used.add(p.split(':')[1].trim()));
}
for (const k of used) if (!(k in en)) fail('used-key', 'en', k, 'used in the code but not defined');

// dynamic keys: category filters, transport modes, map styles, turn directions, steps
const services = readFileSync('js/services.js', 'utf8');
const dyn = [
  ...[...services.matchAll(/t\('(cat\.[a-z]+)'\)/g)].map((m) => m[1]),
  ...['car', 'foot', 'bike'].map((m) => `mode.${m}`),
  ...['liberty', 'bright', 'positron'].map((m) => `style.${m}`),
  ...[...services.matchAll(/'(turn\.[A-Za-z]+)'/g)].map((m) => m[1]),
  ...[...services.matchAll(/sentence\('(step\.[A-Za-z]+)'/g)].flatMap((m) => [m[1], `${m[1]}.on`]),
];
for (const k of dyn) if (!(k in en)) fail('dynamic-key', 'en', k, 'needed by the code but not defined');

console.log(fails.join('\n') || 'i18n OK');
console.log(`${Object.keys(en).length} keys, languages: en, ${Object.keys(PACKS).join(', ')}; ${used.size} static keys used in code`);
process.exit(fails.length ? 1 : 0);
