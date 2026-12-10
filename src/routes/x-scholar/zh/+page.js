import { browser } from '$app/environment';
import { redirect } from '@sveltejs/kit';
import { langRedirect, savedLang } from '$lib/x-scholar-lang.js';

// Client-side navigation skips the pre-paint script, so apply the same rule here.
export function load({ url }) {
  if (!browser) return;
  const to = langRedirect('zh', url.search, savedLang(), navigator.language);
  if (to) redirect(307, to);
}
