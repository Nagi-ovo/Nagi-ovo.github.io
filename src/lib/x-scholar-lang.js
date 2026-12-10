// Language routing for X Scholar: /x-scholar/ is English, /x-scholar/zh/ is Chinese, both
// prerendered. One rule decides which a visitor should see, run twice: inlined into <head>
// so a full page load redirects before first paint, and in each route's load() so
// client-side navigation (e.g. the homepage link) lands on the same answer.

export const LANG_KEY = 'x-scholar-lang';
export const PATHS = { en: '/x-scholar/', zh: '/x-scholar/zh/' };

// Where to send a visitor on page `here`, or null to stay. Precedence: ?lang= → saved
// choice → browser language. An explicit /zh/ URL only yields to ?lang=en or a saved 'en'.
// Self-contained on purpose: its source is inlined into the pre-paint script.
export function langRedirect(here, search, saved, navLang) {
  var q = new URLSearchParams(search);
  var asked = q.get('lang');
  q.delete('lang');
  var want;
  if (asked === 'en' || asked === 'zh') want = asked;
  else if (here === 'en') want = saved === 'zh' || (!saved && /^zh/i.test(navLang || '')) ? 'zh' : 'en';
  else want = saved === 'en' ? 'en' : 'zh';
  if (want === here) return null;
  var rest = q.toString();
  return (want === 'zh' ? '/x-scholar/zh/' : '/x-scholar/') + (rest ? '?' + rest : '');
}

// The switch's choice also lives here, so it holds when storage is blocked (private mode).
let chosen = null;

export function savedLang() {
  try {
    return localStorage.getItem(LANG_KEY) ?? chosen;
  } catch {
    return chosen;
  }
}

export function saveLang(lang) {
  chosen = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Storage blocked: `chosen` covers this tab.
  }
}

// Blocking <head> script for page `here`: runs before the body is parsed, so a visitor bound
// for the other language never sees this one paint.
export function prePaintScript(here) {
  return (
    '<script>try{var s=null;try{s=localStorage.getItem(' +
    JSON.stringify(LANG_KEY) +
    ')}catch(e){}var u=(' +
    langRedirect.toString() +
    ')(' +
    JSON.stringify(here) +
    ',location.search,s,navigator.language);if(u)location.replace(u+location.hash)}catch(e){}</script>'
  );
}
