// Turn an X Creator Studio content export (Analytics → Content → Download CSV)
// into src/lib/data/x-scholar.json for the /x-scholar/ page.
// Only public-facing numbers are kept; the raw CSV stays in data/ (gitignored).
//
//   node scripts/x-scholar.mjs [path/to/export.csv]
//   (default: the newest data/x/*.csv)

import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outFile = join(root, 'src/lib/data/x-scholar.json');

function newestCsv() {
  const dir = join(root, 'data/x');
  let files;
  try {
    files = readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.csv'));
  } catch {
    files = [];
  }
  if (!files.length) throw new Error(`No CSV found in ${relative(root, dir)}/ — pass a path.`);
  return files.map((f) => join(dir, f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
}

// RFC 4180-ish: quoted fields may hold commas, newlines and "" escapes.
function parseCsv(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((v) => v.trim() !== ''));
}

const csvPath = process.argv[2] || newestCsv();
const [header, ...records] = parseCsv(readFileSync(csvPath, 'utf8'));
const col = (name) => {
  const i = header.indexOf(name);
  if (i < 0) throw new Error(`Column "${name}" missing from ${csvPath}`);
  return i;
};
const C = {
  id: col('Post id'),
  date: col('Date'),
  text: col('Post text'),
  url: col('Post Link'),
  views: col('Impressions'),
  likes: col('Likes'),
  bookmarks: col('Bookmarks'),
  replies: col('Replies'),
  reposts: col('Reposts'),
};
const num = (v) => {
  const n = Number(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};
// "Sat, Nov 21, 2026" → "2026-11-21" (built from parts so the timezone can't shift the day)
const MONTHS = { Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12 };
function isoDate(s) {
  const m = /([A-Z][a-z]{2})\s+(\d{1,2}),\s*(\d{4})/.exec(s);
  if (!m) throw new Error(`Unparseable date: ${s}`);
  return `${m[3]}-${String(MONTHS[m[1]]).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}

// Reply targets: the CSV strips the leading "@handle" X adds to replies, so who a
// post replies to comes from a scrape of the X search `from:Nag1ovo filter:replies`
// saved as data/x/replies.json ({ "<id>": { "to": ["handle", ...] } }).
// Self-replies (thread continuations) count as posts, not replies.
const SELF = 'nag1ovo';
let replyMap = {};
try {
  replyMap = JSON.parse(readFileSync(join(root, 'data/x/replies.json'), 'utf8'));
} catch {
  console.warn('x-scholar: data/x/replies.json missing — falling back to "@"-prefix reply detection');
}
const hasReplyMap = Object.keys(replyMap).length > 0;

// Translations for the page's 中文 | EN switch, written by hand (no API calls) in
// src/lib/data/x-scholar-i18n.json: { "<id>": { "en": "...", "zh": "..." } }, where the
// original language keeps the original text verbatim. New posts get warned about below;
// translate just those and rerun.
const i18nFile = join(root, 'src/lib/data/x-scholar-i18n.json');
let i18n = {};
try {
  i18n = JSON.parse(readFileSync(i18nFile, 'utf8'));
} catch {
  console.warn(`x-scholar: ${relative(root, i18nFile)} missing — titles show untranslated`);
}

const posts = records
  .map((r) => {
    const date = isoDate(r[C.date]);
    const text = (r[C.text] ?? '').trim();
    return {
      id: r[C.id],
      date,
      year: Number(date.slice(0, 4)),
      text,
      url: r[C.url] || `https://x.com/Nag1ovo/status/${r[C.id]}`,
      likes: num(r[C.likes]),
      reposts: num(r[C.reposts]),
      replies: num(r[C.replies]),
      bookmarks: num(r[C.bookmarks]),
      views: num(r[C.views]),
      ...(() => {
        const to = replyMap[r[C.id]]?.to?.[0] ?? null;
        if (!hasReplyMap) return { isReply: text.startsWith('@'), replyTo: null };
        const isReply = r[C.id] in replyMap && to?.toLowerCase() !== SELF;
        return { isReply, replyTo: isReply ? to : null };
      })(),
      ...(i18n[r[C.id]]?.en && i18n[r[C.id]]?.zh ? { en: i18n[r[C.id]].en, zh: i18n[r[C.id]].zh } : {}),
    };
  })
  .sort((a, b) => b.likes - a.likes || b.date.localeCompare(a.date));

const untranslated = posts.filter((p) => p.text && !p.en);
if (untranslated.length) {
  console.warn(
    `x-scholar: ${untranslated.length} post(s) lack an en+zh entry in ${relative(root, i18nFile)}:\n` +
      untranslated.map((p) => `  ${p.id}  ${p.text.slice(0, 60).replace(/\s+/g, ' ')}`).join('\n')
  );
}

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, JSON.stringify(posts, null, 1) + '\n');

// Summary, so a regeneration can be sanity-checked at a glance.
const likes = posts.map((p) => p.likes);
const h = likes.filter((l, i) => l >= i + 1).length;
const i10 = likes.filter((l) => l >= 10).length;
const total = likes.reduce((a, b) => a + b, 0);
console.log(
  `x-scholar: ${posts.length} posts (${posts.filter((p) => p.isReply).length} replies), ` +
    `${total} likes, h-index ${h}, i10-index ${i10} → ${relative(root, outFile)}`
);
