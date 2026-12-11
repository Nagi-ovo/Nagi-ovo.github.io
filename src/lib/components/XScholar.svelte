<script module>
  // Filter state carried across the 中文 | EN switch, which swaps routes (and so remounts).
  let carry = null;
</script>

<script>
  // X Scholar: my X posts laid out as a Google Scholar profile, likes as citations.
  // Data: src/lib/data/x-scholar.json, regenerated with `bun run x-scholar` from an
  // X Creator Studio export. Metrics are computed at build time and prerendered.
  // Rendered by /x-scholar/ (lang="en") and /x-scholar/zh/ (lang="zh"); see #lib/x-scholar-lang.js.
  // Sizes, spacing and colours follow the live Scholar profile page (measured at 1440px).
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { PATHS, saveLang } from '#lib/x-scholar-lang.js';
  import posts from '#lib/data/x-scholar.json';
  import { site } from '#lib/config/site.js';
  import { icons } from '#lib/icons/index.js';

  const HANDLE = 'Nag1ovo';
  const PAGE = 20;
  // Interest tags filter the table, like Scholar's label links. `q` is what each one searches for.
  const interests = [
    { label: { en: 'Embodied AI', zh: '具身智能' }, q: 'BiGym' },
    { label: { en: 'LLM Agents', zh: 'LLM Agent' }, q: 'agent' },
    { label: { en: 'AI Tools', zh: 'AI 工具' }, q: 'Voyager' },
    { label: { en: 'Science Communication', zh: '科普' }, q: '科普' },
  ];

  /** @type {{ lang: 'en' | 'zh' }} */
  let { lang } = $props();

  // ── Language ───────────────────────────────────────────────────────────
  // Chinese chrome uses Scholar's own zh-CN strings (scholar.google.com/citations?hl=zh-CN).
  const T = {
    en: {
      docTitle: 'Zexi Zhang - X Scholar',
      description: (n, c, h) =>
        `Zexi (Jesse) Zhang's X posts as a Google Scholar profile, with likes counted as citations. ${n} posts, ${c} citations, h-index ${h}.`,
      ogDescription: 'My X posts as a Google Scholar profile: likes are citations.',
      brand: 'X Scholar',
      wordmark: 'Scholar',
      home: 'Back to homepage',
      search: 'Search posts',
      profile: 'Profile',
      affiliation: 'Imperial College London',
      verified: 'Verified handle at',
      homepage: 'Homepage',
      follow: 'Follow',
      posts: 'Posts',
      title: 'Title',
      options: 'Sort and filter',
      sortCited: 'Sort by citations',
      sortYear: 'Sort by year',
      sortTitle: 'Sort by title',
      includeReplies: 'Include replies',
      noReplies: 'no replies',
      clear: 'Clear',
      citedBy: 'Cited by',
      year: 'Year',
      media: '(media post)',
      venue: (id, y) => `X preprint X:${id}, ${y}`,
      counts: (r) => `${r.likes} likes · ${r.reposts} reposts · ${r.replies} replies`,
      empty: 'There are no articles in this profile.',
      articles: (n) => `Articles 1–${n}`,
      showMore: 'Show more',
      all: 'All',
      since: (y) => `Since ${y}`,
      citations: 'Citations',
      hIndex: 'h-index',
      i10Index: 'i10-index',
      perYear: 'Citations per year',
      postType: 'Post type',
      viewAll: 'View all',
      nReplies: (n) => `${n} ${n === 1 ? 'reply' : 'replies'}`,
      nPosts: (n) => `${n} ${n === 1 ? 'post' : 'posts'}`,
      replies: 'replies',
      postsLower: 'posts',
      basedOn: (y) => `Based on all posts since ${y}`,
      coauthors: 'Co-authors',
      data: 'Data: X Creator Studio',
      credit: 'Idea from',
    },
    zh: {
      docTitle: 'Zexi Zhang - X 学术搜索',
      description: (n, c, h) =>
        `Zexi (Jesse) Zhang 的 X 帖子，做成 Google 学术个人主页的样子，点赞即引用。共 ${n} 条帖子，${c} 次引用，h 指数 ${h}。`,
      ogDescription: '把我的 X 帖子做成 Google 学术主页：点赞就是引用。',
      brand: 'X 学术搜索',
      wordmark: '学术',
      home: '返回首页',
      search: '搜索帖子',
      profile: '个人资料',
      affiliation: '伦敦帝国理工学院',
      verified: '在',
      verifiedTail: '的账号经过验证',
      homepage: '首页',
      follow: '关注',
      posts: '帖子',
      title: '标题',
      options: '选项',
      sortCited: '按引用次数排序',
      sortYear: '按年份排序',
      sortTitle: '按标题排序',
      includeReplies: '包含回复',
      noReplies: '不含回复',
      clear: '清除',
      citedBy: '引用次数',
      year: '年份',
      media: '（媒体帖子）',
      venue: (id, y) => `X 预印本 X:${id}, ${y}`,
      counts: (r) => `${r.likes} 次点赞 · ${r.reposts} 次转发 · ${r.replies} 条回复`,
      empty: '此个人资料中没有文章。',
      articles: (n) => `文章 1–${n}`,
      showMore: '展开',
      all: '总计',
      since: (y) => `${y} 年至今`,
      citations: '引用',
      hIndex: 'h 指数',
      i10Index: 'i10 指数',
      perYear: '每年引用数',
      postType: '帖子类型',
      viewAll: '查看全部',
      nReplies: (n) => `${n} 条回复`,
      nPosts: (n) => `${n} 条帖子`,
      replies: '回复',
      postsLower: '帖子',
      basedOn: (y) => `基于 ${y} 年以来的所有帖子`,
      coauthors: '合著作者',
      data: '数据来源：X Creator Studio',
      credit: '点子来自',
    },
  };
  const t = $derived(T[lang]);

  // The switch is a pair of real links (crawlable, work without JS); with JS it records the
  // choice first, so the target route's redirect check honours it, and keeps scroll + filters.
  function switchLang(e, next) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    saveLang(next);
    carry = { sort, showReplies, query, shown };
    const q = new URLSearchParams(location.search);
    q.delete('lang');
    const rest = q.toString();
    goto(PATHS[next] + (rest ? '?' + rest : '') + location.hash, { noScroll: true, keepFocus: true });
  }

  // ── Metrics (likes = citations) ────────────────────────────────────────
  function metrics(list) {
    const likes = list.map((p) => p.likes).sort((a, b) => b - a);
    return {
      citations: likes.reduce((a, b) => a + b, 0),
      h: likes.filter((l, i) => l >= i + 1).length,
      i10: likes.filter((l) => l >= 10).length,
    };
  }

  const years = posts.map((p) => p.year);
  const firstYear = Math.min(...years);
  const lastYear = Math.max(...years);
  const all = metrics(posts);
  const recent = metrics(posts.filter((p) => p.year >= lastYear));

  // Citations per year, empty years included. Scholar's axis: four steps, each rounded
  // up to two significant figures in units of 5 (e.g. 425 → 450, 784 → 800).
  const perYear = [];
  for (let y = firstYear; y <= lastYear; y++) {
    perYear.push({ year: y, n: posts.filter((p) => p.year === y).reduce((a, p) => a + p.likes, 0) });
  }
  const peak = Math.max(...perYear.map((d) => d.n), 4);
  const unit = Math.max(1, 5 * 10 ** (Math.floor(Math.log10(peak / 4)) - 1));
  const step = Math.ceil(peak / 4 / unit) * unit;
  const axisMax = step * 4;
  const ticks = [0, 1, 2, 3, 4].map((i) => i * step);
  const CHART_H = 160;
  const PITCH = 32; // bar spacing, right-aligned like Scholar (latest year on the right)

  const replyCount = posts.filter((p) => p.isReply).length;
  const postCount = posts.length - replyCount;

  // Co-authors: accounts I reply to most (like Wenhao Chai's X Scholar), ties broken by likes.
  const coauthors = (() => {
    const seen = new Map();
    for (const p of posts) {
      if (!p.replyTo) continue;
      const key = p.replyTo.toLowerCase();
      const c = seen.get(key) ?? { handle: p.replyTo, n: 0, likes: 0 };
      c.n += 1;
      c.likes += p.likes;
      seen.set(key, c);
    }
    return [...seen.values()].sort((a, b) => b.n - a.n || b.likes - a.likes).slice(0, 5);
  })();

  // Scholar's grey default portrait, used when an avatar fails to load.
  const DEFAULT_AVATAR =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#e0e0e0"/><circle cx="16" cy="12.5" r="5.5" fill="#9e9e9e"/><path d="M5 30c1.5-6.5 6-9.5 11-9.5s9.5 3 11 9.5z" fill="#9e9e9e"/></svg>'
    );

  // ── Rows ───────────────────────────────────────────────────────────────
  function title(text) {
    const line = text.split('\n').find((l) => l.trim()) ?? '';
    // ~140 Latin characters; CJK and emoji count double so Chinese titles stay as short.
    // Iterating code points keeps emoji whole.
    let width = 0;
    let out = '';
    for (const ch of line.trim()) {
      width += ch.codePointAt(0) > 0x2e80 ? 2 : 1;
      if (width > 140) return out.trimEnd() + ' …';
      out += ch;
    }
    return out;
  }

  // "Z Zhang, @someone" — people tagged in the post become co-authors.
  function authors(text) {
    const tagged = [...new Set((text.match(/@\w{1,15}/g) ?? []).filter((h) => h.slice(1) !== HANDLE))];
    return ['Z Zhang', ...tagged.slice(0, 3)].join(', ') + (tagged.length > 3 ? ', ...' : '');
  }

  // `en` / `zh` come from x-scholar-i18n.json via the generator; the original text is the fallback.
  const rows = posts.map((p) => ({
    ...p,
    titles: { en: title(p.en ?? p.text), zh: title(p.zh ?? p.text) },
    // Search matches the original and both translations, whatever the UI language.
    hay: [p.text, p.en, p.zh].filter(Boolean).join('\n').toLowerCase(),
    authors: authors(p.text),
  }));

  const kept = carry;
  carry = null;
  let sort = $state(kept?.sort ?? 'cited'); // 'cited' | 'year' | 'title'
  let showReplies = $state(kept?.showReplies ?? true);
  let query = $state(kept?.query ?? '');
  let shown = $state(kept?.shown ?? PAGE);
  let menuOpen = $state(false);
  let menuEl = $state();
  let searchEl = $state();

  const filtered = $derived.by(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => (showReplies || !r.isReply) && (!q || r.hay.includes(q)));
    const byCited = (a, b) => b.likes - a.likes || b.date.localeCompare(a.date);
    const byYear = (a, b) => b.date.localeCompare(a.date) || b.likes - a.likes;
    const byTitle = (a, b) => a.titles[lang].localeCompare(b.titles[lang], lang === 'zh' ? 'zh-CN' : 'en');
    return list.sort(sort === 'year' ? byYear : sort === 'title' ? byTitle : byCited);
  });
  const visible = $derived(filtered.slice(0, shown));

  function sortBy(key) {
    sort = key;
    shown = PAGE;
    menuOpen = false;
  }

  function openSearch() {
    menuOpen = true;
    requestAnimationFrame(() => searchEl?.focus());
  }

  onMount(() => {
    const close = (e) => {
      if (menuOpen && menuEl && !menuEl.contains(e.target) && !e.target.closest?.('[data-opens-menu]')) menuOpen = false;
    };
    const esc = (e) => e.key === 'Escape' && (menuOpen = false);
    document.addEventListener('click', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', esc);
    };
  });
</script>

<svelte:head>
  <title>{t.docTitle}</title>
  <meta name="description" content={t.description(posts.length, all.citations, all.h)} />
  <link rel="canonical" href="https://www.nagi.fun{PATHS[lang]}" />
  <link rel="alternate" hreflang="en" href="https://www.nagi.fun{PATHS.en}" />
  <link rel="alternate" hreflang="zh-CN" href="https://www.nagi.fun{PATHS.zh}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://www.nagi.fun{PATHS[lang]}" />
  <meta property="og:title" content={t.docTitle} />
  <meta property="og:description" content={t.ogDescription} />
  <meta property="og:locale" content={lang === 'zh' ? 'zh_CN' : 'en_GB'} />
  <meta name="twitter:card" content="summary" />
</svelte:head>

<div class="xs">
  <header class="hdr">
    <a class="mnu" href="/" aria-label={t.home} title={t.home}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" /></svg>
    </a>
    <a class="lgo" href="/x-scholar/" aria-label={t.brand}>
      <span class="lgo-x" aria-hidden="true">{@html icons.x}</span><span class="lgo-w">{t.wordmark}</span>
    </a>
    <button class="hdr-srch" type="button" aria-label={t.search} title={t.search} data-opens-menu onclick={openSearch}>
      <svg viewBox="0 0 24 24" aria-hidden="true"
        ><path
          d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"
        /></svg
      >
    </button>
    <nav class="lng" aria-label="Language / 语言">
      <a href={PATHS.zh} hreflang="zh-CN" lang="zh-CN" aria-current={lang === 'zh' ? 'page' : undefined} onclick={(e) => switchLang(e, 'zh')}>中文</a>
      <span class="lng-sep" aria-hidden="true">|</span>
      <a href={PATHS.en} hreflang="en" lang="en" aria-current={lang === 'en' ? 'page' : undefined} onclick={(e) => switchLang(e, 'en')}>EN</a>
    </nav>
  </header>

  <div class="bdy">
    <div class="main">
      <section class="prf" aria-label={t.profile}>
        <img class="pup" src={site.photo} alt="" width="128" height="128" />
        <div class="prf-i">
          <h1 class="prf-in">Zexi (Jesse) Zhang</h1>
          <div class="il"><a class="ul" href="https://www.imperial.ac.uk/">{t.affiliation}</a></div>
          <div class="il">
            {t.verified} <a class="plain" href="https://x.com/{HANDLE}">x.com</a>{#if t.verifiedTail}&nbsp;{t.verifiedTail}{/if} - <a class="ul" href="/">{t.homepage}</a>
          </div>
          <div class="int">
            {#each interests as tag}
              <a href="#posts" onclick={() => ((query = tag.q), (shown = PAGE))}>{tag.label[lang]}</a>
            {/each}
          </div>
        </div>
        <a class="fol" href="https://x.com/intent/follow?screen_name={HANDLE}">
          <svg viewBox="0 0 24 24" aria-hidden="true"
            ><path
              d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h9.1A6 6 0 0 1 22 13.1V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5zM19 15v3h-3v2h3v3h2v-3h3v-2h-3v-3z"
            /></svg
          ><span>{t.follow}</span>
        </a>
      </section>

      <section class="arts" id="posts" aria-label={t.posts}>
        <table class="at">
          <colgroup><col class="c-x" /><col /><col class="c-c" /><col class="c-y" /></colgroup>
          <thead>
            <tr class="trh">
              <th class="x" aria-hidden="true"><span class="cb"></span></th>
              <th class="t" scope="col">
                <div class="th-t">
                  {#if sort === 'title'}
                    <span class="h">{t.title}</span>
                  {:else}
                    <button type="button" class="lnk h" onclick={() => sortBy('title')}>{t.title}</button>
                  {/if}
                  <span class="ico add" aria-hidden="true"
                    ><svg viewBox="0 0 24 24"
                      ><path
                        d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9h-4v4h-2v-4H9V9h4V5h2v4h4v2z"
                      /></svg
                    ></span
                  >
                  <div class="kb-w" bind:this={menuEl}>
                    <button
                      type="button"
                      class="ico kb"
                      aria-label={t.options}
                      aria-haspopup="true"
                      aria-expanded={menuOpen}
                      data-opens-menu
                      onclick={() => (menuOpen = !menuOpen)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true"
                        ><path
                          d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"
                        /></svg
                      >
                    </button>
                    {#if menuOpen}
                      <div class="md" role="menu">
                        <button type="button" role="menuitemradio" aria-checked={sort === 'cited'} class:sel={sort === 'cited'} onclick={() => sortBy('cited')}>{t.sortCited}</button>
                        <button type="button" role="menuitemradio" aria-checked={sort === 'year'} class:sel={sort === 'year'} onclick={() => sortBy('year')}>{t.sortYear}</button>
                        <button type="button" role="menuitemradio" aria-checked={sort === 'title'} class:sel={sort === 'title'} onclick={() => sortBy('title')}>{t.sortTitle}</button>
                        <div class="md-sep"></div>
                        <label class="md-chk">
                          <input type="checkbox" name="replies" bind:checked={showReplies} onchange={() => (shown = PAGE)} />
                          {t.includeReplies}
                        </label>
                        <input
                          class="md-q"
                          type="search"
                          name="q"
                          placeholder={t.search}
                          aria-label={t.search}
                          bind:this={searchEl}
                          bind:value={query}
                          oninput={() => (shown = PAGE)}
                        />
                      </div>
                    {/if}
                  </div>
                  {#if query || !showReplies}
                    <span class="flt">
                      {#if query}“{query}”{/if}{#if query && !showReplies}{lang === 'zh' ? '，' : ', '}{/if}{#if !showReplies}{t.noReplies}{/if}
                      <button type="button" class="lnk" onclick={() => ((query = ''), (showReplies = true), (shown = PAGE))}>{t.clear}</button>
                    </span>
                  {/if}
                </div>
              </th>
              <th class="c" scope="col" aria-sort={sort === 'cited' ? 'descending' : 'none'}>
                {#if sort === 'cited'}
                  <span class="h">{t.citedBy}</span>
                {:else}
                  <button type="button" class="lnk h" onclick={() => sortBy('cited')}>{t.citedBy}</button>
                {/if}
              </th>
              <th class="y" scope="col" aria-sort={sort === 'year' ? 'descending' : 'none'}>
                {#if sort === 'year'}
                  <span class="h">{t.year}</span>
                {:else}
                  <button type="button" class="lnk h" onclick={() => sortBy('year')}>{t.year}</button>
                {/if}
              </th>
            </tr>
          </thead>
          <tbody>
            {#each visible as r (r.id)}
              <tr class="tr">
                <td class="x" aria-hidden="true"><span class="cb"></span></td>
                <td class="t">
                  <a class="at-t" href={r.url} lang={lang === 'zh' ? 'zh-CN' : 'en'}>{r.titles[lang] || t.media}</a>
                  <div class="gray">{r.authors}</div>
                  <div class="gray">{t.venue(r.id, r.year)}</div>
                </td>
                <td class="c"><a class="ac" href={r.url} title={t.counts(r)}>{r.likes}</a></td>
                <td class="y"><span class="hc">{r.year}</span></td>
              </tr>
            {:else}
              <tr><td colspan="4" class="empty">{t.empty}</td></tr>
            {/each}
          </tbody>
        </table>

        <div class="lwp">
          <span class="nn">{t.articles(visible.length)}</span>
          <button type="button" class="more" disabled={shown >= filtered.length} onclick={() => (shown += PAGE)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z" /></svg>
            <span>{t.showMore}</span>
          </button>
        </div>
      </section>
    </div>

    <aside class="rsb">
      <section class="rs cit" aria-labelledby="cit-h">
        <h2 class="rh" id="cit-h">{t.citedBy}</h2>
        <table class="st">
          <thead>
            <tr><th></th><th>{t.all}</th><th>{t.since(lastYear)}</th></tr>
          </thead>
          <tbody>
            <tr><td>{t.citations}</td><td>{all.citations}</td><td>{recent.citations}</td></tr>
            <tr><td>{t.hIndex}</td><td>{all.h}</td><td>{recent.h}</td></tr>
            <tr><td>{t.i10Index}</td><td>{all.i10}</td><td>{recent.i10}</td></tr>
          </tbody>
        </table>

        <div class="hist" role="img" aria-label="{t.perYear}{lang === 'zh' ? '：' : ': '}{perYear.map((d) => `${d.year}: ${d.n}`).join(', ')}">
          <div class="hist-x">
            {#each ticks as t}
              <div class="xt" style="top: {CHART_H - (t / axisMax) * CHART_H}px"></div>
              <div class="xtl" style="top: {CHART_H - (t / axisMax) * CHART_H - 7}px">{t}</div>
            {/each}
          </div>
          <div class="hist-b">
            {#each perYear as d, i}
              {@const right = (perYear.length - 1 - i) * PITCH}
              {@const h = Math.round((d.n / axisMax) * CHART_H)}
              <span class="g-t" style="right: {right + 3}px">{d.year}</span>
              <span class="g-a" style="right: {right + 8}px; top: {CHART_H - h}px; height: {h}px; z-index: {perYear.length - i}"
                ><span class="g-al">{d.n}</span></span
              >
            {/each}
          </div>
        </div>
      </section>

      <section class="rs pt" aria-labelledby="pt-h">
        <div class="rh rh-a">
          <h2 id="pt-h">{t.postType}</h2>
          <a href="https://x.com/{HANDLE}/with_replies">{t.viewAll}</a>
        </div>
        <div class="m">
          <div class="m-row"><span class="na">{t.nReplies(replyCount)}</span><span class="ok">{t.nPosts(postCount)}</span></div>
          <div class="m-bar"><div class="m-bar-na" style="width: {(replyCount / posts.length) * 100}%"></div></div>
          <div class="m-row"><span class="na">{t.replies}</span><span class="ok">{t.postsLower}</span></div>
          <div class="m-desc">{t.basedOn(firstYear)}</div>
        </div>
      </section>

      <section class="rs co" aria-labelledby="co-h">
        <div class="rh rh-a">
          <h2 id="co-h">{t.coauthors}</h2>
          <a href="https://x.com/{HANDLE}/following">{t.viewAll}</a>
        </div>
        <ul class="ca">
          {#each coauthors as c}
            <li>
              <a class="caa" href="https://x.com/{c.handle}">
                <img
                  src="https://unavatar.io/x/{c.handle}?fallback=false"
                  alt=""
                  width="32"
                  height="32"
                  loading="lazy"
                  onerror={(e) => {
                    if (e.currentTarget.src !== DEFAULT_AVATAR) e.currentTarget.src = DEFAULT_AVATAR;
                  }}
                />
                <span class="ca-d">
                  <span class="ca-n">@{c.handle}</span>
                  <span class="ca-e">{t.nReplies(c.n)}</span>
                </span>
                <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" /></svg>
              </a>
            </li>
          {/each}
        </ul>
      </section>
    </aside>
  </div>

  <footer class="ftr">
    <a href="/">{t.homepage}</a>
    <a href="https://x.com/{HANDLE}">X</a>
    <span>{t.data}</span>
    <span>{t.credit} <a href="https://wenhaochai.com/pages/x-scholar.html">Wenhao Chai</a></span>
  </footer>
</div>

<style>
  /* Scholar's palette, as variables so dark mode can swap them (ThemeToggle / app.css). */
  .xs {
    --gs-text: #222;
    --gs-gray: #777;
    --gs-link: #1a0dab;
    --gs-hdr: #f5f5f5;
    --gs-hdr-line: #e5e5e5;
    --gs-band: #f5f5f5;
    --gs-rule: #e5e5e5;
    --gs-vline: #eee;
    --gs-grid: #eee;
    --gs-bar: #777;
    --gs-ico: rgba(0, 0, 0, 0.55);
    --gs-blue: #4d90fe;
    --gs-on-blue: #fff;
    --gs-green: #006621;
    --gs-bg: #fff;
    --gs-menu: #fff;
    --gs-hover: rgba(0, 0, 0, 0.05);
    --gs-disabled: #b8b8b8;
    --gs-cb: #c6c6c6;

    display: flex;
    flex-direction: column;
    min-height: 100vh;
    font-family: Arial, sans-serif;
    font-size: 13px;
    line-height: 1.24;
    color: var(--gs-text);
    background: var(--gs-bg);
  }

  :global(:root[data-theme='dark']) .xs {
    --gs-text: #e3e3e3;
    --gs-gray: #9aa0a6;
    --gs-link: #8ab4f8;
    --gs-hdr: #1f1f1f;
    --gs-hdr-line: #2e2e2e;
    --gs-band: #202124;
    --gs-rule: #333;
    --gs-vline: #2a2a2a;
    --gs-grid: #2a2a2a;
    --gs-bar: #9aa0a6;
    --gs-ico: rgba(255, 255, 255, 0.6);
    --gs-blue: #8ab4f8;
    --gs-on-blue: #202124;
    --gs-green: #81c995;
    --gs-bg: #141414;
    --gs-menu: #262626;
    --gs-hover: rgba(255, 255, 255, 0.07);
    --gs-disabled: #5f6368;
    --gs-cb: #5f6368;
  }

  @media (prefers-color-scheme: dark) {
    :global(:root:not([data-theme='light'])) .xs {
      --gs-text: #e3e3e3;
      --gs-gray: #9aa0a6;
      --gs-link: #8ab4f8;
      --gs-hdr: #1f1f1f;
      --gs-hdr-line: #2e2e2e;
      --gs-band: #202124;
      --gs-rule: #333;
      --gs-vline: #2a2a2a;
      --gs-grid: #2a2a2a;
      --gs-bar: #9aa0a6;
      --gs-ico: rgba(255, 255, 255, 0.6);
      --gs-blue: #8ab4f8;
      --gs-on-blue: #202124;
      --gs-green: #81c995;
      --gs-bg: #141414;
      --gs-menu: #262626;
      --gs-hover: rgba(255, 255, 255, 0.07);
      --gs-disabled: #5f6368;
    --gs-cb: #5f6368;
    }
  }

  .xs a {
    color: var(--gs-link);
    text-decoration: none;
  }

  .xs a:hover {
    text-decoration: underline;
  }

  .xs a:focus-visible,
  .xs button:focus-visible {
    outline: 2px solid var(--gs-blue);
    outline-offset: 1px;
  }

  button {
    font: inherit;
    color: inherit;
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
  }

  .lnk {
    color: var(--gs-link);
  }

  .lnk:hover {
    text-decoration: underline;
  }

  /* ── Header (#gs_hdr: 63px + 1px rule, #f5f5f5) ── */
  .hdr {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    height: 64px;
    padding-right: 72px; /* room for the site's theme toggle, where Scholar has SIGN IN */
    background: var(--gs-hdr);
    border-bottom: 1px solid var(--gs-hdr-line);
  }

  .mnu {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 55px;
    height: 63px;
    margin-right: 1px;
  }

  .mnu svg,
  .hdr-srch svg {
    width: 24px;
    height: 24px;
    fill: var(--gs-ico);
  }

  .lgo {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 63px;
    text-decoration: none !important;
  }

  .lgo-x :global(svg) {
    display: block;
    width: 21px;
    height: 21px;
    fill: var(--gs-text);
  }

  .lgo-w {
    font-family: 'Product Sans', 'Google Sans', Arial, sans-serif;
    font-size: 22px;
    letter-spacing: -0.1px;
    color: var(--gs-gray);
  }

  .hdr-srch {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    margin-left: auto;
    border-radius: 50%;
  }

  .hdr-srch:hover {
    background: var(--gs-hover);
  }

  /* 中文 | EN: the current language reads as plain text, the other as a link. */
  .lng {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    margin-left: 4px;
    font-size: 13px;
    white-space: nowrap;
    color: var(--gs-gray);
  }

  .xs .lng a {
    display: inline-flex;
    align-items: center;
    min-height: 36px;
    padding: 0 4px;
    color: var(--gs-link);
  }

  .xs .lng a[aria-current='page'] {
    color: var(--gs-text);
    cursor: default;
    text-decoration: none;
  }

  .lng-sep {
    padding: 0 2px;
    color: var(--gs-cb);
  }

  /* ── Body (#gsc_bdy: 1200px; main 850 + 32 gap + 318 sidebar with a hairline) ── */
  .bdy {
    position: relative;
    display: flex;
    align-items: flex-start;
    width: 100%;
    max-width: 1200px;
    margin: 0 auto;
    flex: 1 0 auto;
  }

  .main {
    flex: 0 1 850px;
    min-width: 0;
  }

  .rsb {
    flex: 0 0 318px;
    margin: 32px 0 0 32px;
    border-left: 1px solid var(--gs-vline);
  }

  /* ── Profile ── */
  .prf {
    position: relative;
    display: flex;
    padding: 32px 0;
  }

  .pup {
    width: 128px;
    height: 128px;
    flex-shrink: 0;
    border-radius: 50%;
    object-fit: cover;
  }

  .prf-i {
    min-width: 0;
    margin: 0 16px 0 32px;
    padding-right: 100px; /* clears the Follow button */
  }

  .prf-in {
    margin: 0;
    padding: 3px 0 4px;
    font-size: 24px;
    font-weight: 400;
    line-height: 24px;
    color: var(--gs-text);
  }

  .il {
    padding: 1px 0;
    font-size: 15px;
    line-height: 18px;
    color: var(--gs-text);
  }

  .prf-in + .il {
    margin-top: 8px;
  }

  .xs a.ul {
    color: var(--gs-text);
    text-decoration: underline;
  }

  .xs a.plain {
    color: var(--gs-text);
  }

  .int {
    margin-top: 5px;
    padding: 1px 0;
    font-size: 15px;
    line-height: 18px;
  }

  .int a {
    display: inline-block;
    margin-right: 16px;
  }

  .xs .fol {
    position: absolute;
    top: 35px;
    right: 0;
    display: flex;
    align-items: center;
    height: 29px;
    padding: 0 8px;
    border-radius: 2px;
    background: var(--gs-blue);
    color: var(--gs-on-blue);
    font-size: 11px;
    text-transform: uppercase;
    text-decoration: none;
  }

  .xs .fol:hover {
    text-decoration: none;
    filter: brightness(1.06);
    box-shadow: 0 1px 1px rgba(0, 0, 0, 0.1);
  }

  .fol svg {
    width: 21px;
    height: 21px;
    fill: currentColor;
  }

  .fol span {
    padding: 0 4px;
  }

  /* ── Articles table (#gsc_a_t) ── */
  .at {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
  }

  .c-x {
    width: 44px;
  }

  .c-c {
    width: 64px;
  }

  .c-y {
    width: 88px;
  }

  .trh {
    height: 42px;
    background: var(--gs-band);
  }

  .trh th {
    font-weight: 400;
    text-transform: uppercase;
    vertical-align: middle;
    white-space: nowrap;
  }

  .trh .h {
    display: inline-block;
    padding: 8px 0;
    text-transform: uppercase;
    color: var(--gs-text);
  }

  .trh .lnk.h {
    color: var(--gs-link);
  }

  th.x,
  td.x {
    padding: 0 0 0 15px;
    text-align: left;
  }

  .cb {
    display: block;
    width: 13px;
    height: 13px;
    border: 1px solid var(--gs-cb);
    border-radius: 1px;
    background: var(--gs-bg);
  }

  .trh th.t {
    padding: 0;
    text-align: left;
  }

  .th-t {
    position: relative;
    display: flex;
    align-items: center;
  }

  .ico {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
  }

  .ico svg {
    width: 21px;
    height: 21px;
    fill: var(--gs-ico);
  }

  .add {
    margin-left: 24px;
  }

  .kb {
    margin-left: 13px;
  }

  .kb:hover,
  .kb[aria-expanded='true'] {
    background: var(--gs-hover);
  }

  .kb-w {
    position: relative;
  }

  .flt {
    margin-left: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    text-transform: none;
    color: var(--gs-gray);
  }

  .flt .lnk {
    margin-left: 6px;
    text-transform: uppercase;
  }

  /* Scholar dropdown (.gs_md_d) */
  .md {
    position: absolute;
    top: 38px;
    left: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    min-width: 220px;
    padding: 8px 0;
    text-align: left;
    text-transform: none;
    white-space: normal;
    background: var(--gs-menu);
    border: 1px solid rgba(0, 0, 0, 0.2);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  }

  .md > button {
    padding: 8px 16px;
    text-align: left;
    line-height: 16px;
    color: var(--gs-text);
  }

  .md > button:hover {
    background: var(--gs-hover);
  }

  .md > button.sel {
    color: var(--gs-link);
  }

  .md-sep {
    margin: 8px 0;
    border-top: 1px solid var(--gs-rule);
  }

  .md-chk {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 16px;
    cursor: pointer;
  }

  .md-chk input {
    margin: 0;
    accent-color: var(--gs-blue);
  }

  .md-q {
    margin: 6px 16px 4px;
    height: 30px;
    padding: 0 8px;
    font: inherit;
    color: var(--gs-text);
    background: var(--gs-bg);
    border: 1px solid var(--gs-cb);
    border-radius: 2px;
  }

  .md-q:focus {
    outline: none;
    border-color: var(--gs-blue);
  }

  .trh th.c {
    padding: 0 8px;
    text-align: right;
  }

  .trh th.y {
    padding: 0 16px;
    text-align: right;
  }

  /* Rows: no rules between them, just Scholar's spacing. */
  .tr td {
    padding-top: 16px;
    padding-bottom: 0;
    vertical-align: top;
  }

  .tr td.x {
    padding-top: 19px;
  }

  .tr td.t {
    padding-right: 16px;
  }

  .at-t {
    font-size: 16px;
    line-height: 19.84px;
    overflow-wrap: anywhere;
  }

  .gray {
    font-size: 13px;
    line-height: 16.12px;
    color: var(--gs-gray);
    overflow-wrap: anywhere;
  }

  .tr td.c {
    padding-left: 8px;
    padding-right: 8px;
    text-align: right;
  }

  .ac,
  .hc {
    display: inline-block;
    margin-top: 3px;
    line-height: 16.12px;
  }

  .tr td.y {
    padding-left: 16px;
    padding-right: 16px;
    text-align: right;
  }

  .empty {
    padding: 24px 16px;
    color: var(--gs-gray);
  }

  /* "Articles 1–20   ⌄ SHOW MORE" (#gsc_lwp) */
  .lwp {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 24px 0;
  }

  .nn {
    padding-right: 16px;
  }

  .more {
    display: inline-flex;
    align-items: center;
    height: 41px;
    padding: 0 9px;
    border: 1px solid transparent;
    border-radius: 3px;
    color: var(--gs-text);
    text-transform: uppercase;
  }

  .more svg {
    width: 21px;
    height: 21px;
    margin-right: 4px;
    fill: currentColor;
    opacity: 0.55;
  }

  .more:hover:not(:disabled) {
    background: var(--gs-hover);
  }

  .more:disabled {
    color: var(--gs-disabled);
    cursor: default;
  }

  .more:disabled svg {
    opacity: 0.5;
  }

  /* ── Sidebar ── */
  .rs {
    margin: 0 0 48px 16px;
  }

  .rh,
  .rh h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 400;
    line-height: 18.6px;
    color: var(--gs-text);
  }

  .rh {
    padding: 8px 8px 12px;
    border-bottom: 1px solid var(--gs-rule);
  }

  .rh-a {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 0;
    padding-bottom: 0;
    height: 40px;
  }

  .rh-a h2 {
    padding: 0;
  }

  .rh-a a {
    font-size: 13px;
    text-transform: uppercase;
  }

  .st {
    width: 100%;
    border-collapse: collapse;
  }

  .st th {
    padding: 8px 8px 8px 0;
    font-weight: 400;
    text-align: right;
    border-bottom: 1px solid var(--gs-rule);
  }

  .st th:nth-child(2),
  .st td:nth-child(2) {
    width: 1px;
    white-space: nowrap;
  }

  .st th:first-child {
    width: 126px;
  }

  .st tbody tr:first-child td {
    padding-top: 9px;
  }

  .st tbody tr:first-child td:first-child {
    padding-top: 10px;
  }

  .st tbody tr:last-child td {
    padding-bottom: 9px;
  }

  .st tbody tr:last-child td:first-child {
    padding-bottom: 10px;
  }

  .st td {
    padding: 1px 8px 1px 1px;
    text-align: right;
  }

  .st td:first-child {
    padding: 2px 8px;
    text-align: left;
  }

  /* Citations-per-year histogram (.gsc_g_hist_wrp) */
  .hist {
    position: relative;
    height: 174px;
    margin-top: 32px;
  }

  .hist-x {
    position: absolute;
    inset: 0 45px 0 0;
  }

  .xt {
    position: absolute;
    left: 0;
    right: 0;
    border-bottom: 1px solid var(--gs-grid);
  }

  .xtl {
    position: absolute;
    right: -37px;
    width: 37px;
    text-align: right;
    line-height: 16px;
    color: var(--gs-text);
  }

  .hist-b {
    position: absolute;
    top: 0;
    left: 0;
    width: 258px;
    height: 174px;
  }

  .g-t {
    position: absolute;
    top: 161px;
    font-size: 11px;
    line-height: 13.64px;
    color: var(--gs-gray);
  }

  .g-a {
    position: absolute;
    width: 15px;
    background: var(--gs-bar);
  }

  .g-al {
    position: absolute;
    bottom: calc(100% + 2px);
    left: 50%;
    display: none;
    padding: 1px 3px;
    font-size: 11px;
    line-height: 13.64px;
    white-space: nowrap;
    color: var(--gs-text);
    background: var(--gs-bg);
    border: 1px solid var(--gs-bar);
    border-radius: 1px;
    transform: translateX(-50%);
  }

  .g-a:hover .g-al {
    display: block;
  }

  /* Post type, drawn like Scholar's "Public access" panel */
  .m {
    padding: 8px;
  }

  .m-row {
    display: flex;
    justify-content: space-between;
    line-height: 16.12px;
  }

  .na {
    color: var(--gs-gray);
  }

  .ok {
    color: var(--gs-green);
  }

  .m-bar {
    height: 4px;
    margin: 8px 0;
    background: var(--gs-green);
  }

  .m-bar-na {
    height: 100%;
    background: var(--gs-rule);
  }

  .m-desc {
    margin-top: 16px;
    color: var(--gs-gray);
  }

  /* Co-authors (.gsc_rsb_a) */
  .ca {
    margin: 0;
    padding: 8px 0 0;
    list-style: none;
  }

  .xs .caa {
    position: relative;
    display: block;
    min-height: 48px;
    padding: 8px;
    color: var(--gs-text);
    text-decoration: none;
  }

  .caa:hover {
    background: var(--gs-hover);
  }

  .caa img {
    position: absolute;
    top: 8px;
    left: 8px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    object-fit: cover;
    background: #e0e0e0;
  }

  .ca-d {
    display: block;
    margin: 0 33px 0 48px;
  }

  .ca-n,
  .ca-e {
    display: block;
    overflow: hidden;
    line-height: 15px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .ca-e {
    color: var(--gs-gray);
  }

  .chev {
    position: absolute;
    top: 13px;
    right: 2px;
    width: 21px;
    height: 21px;
    fill: var(--gs-ico);
  }

  /* Footer strip, like Scholar's Privacy / Terms / Help */
  .ftr {
    display: flex;
    justify-content: flex-end;
    gap: 24px;
    margin-top: 32px;
    padding: 12px 24px;
    background: var(--gs-hdr);
    border-top: 1px solid var(--gs-hdr-line);
    color: var(--gs-gray);
  }

  .xs .ftr a {
    color: var(--gs-gray);
  }

  /* ── Narrow screens: one column. Profile, Cited by, articles, then the rest. ── */
  @media (max-width: 1000px) {
    .bdy,
    .main,
    .rsb {
      display: contents;
    }

    .bdy {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      padding: 0 16px;
    }

    .prf {
      order: 1;
    }

    .cit {
      order: 2;
    }

    .arts {
      order: 3;
    }

    .pt {
      order: 4;
    }

    .co {
      order: 5;
    }

    .rs {
      margin: 0 0 32px;
    }

    .hist-b {
      left: auto;
      right: 45px;
      width: 258px;
    }
  }

  @media (max-width: 600px) {
    .hdr {
      height: 55px;
    }

    .mnu,
    .lgo {
      height: 55px;
    }

    .mnu {
      width: 48px;
    }

    .lgo-w {
      font-size: 20px;
    }

    .prf {
      flex-wrap: wrap;
      padding: 20px 0 24px;
    }

    .pup {
      width: 72px;
      height: 72px;
    }

    .prf-i {
      flex: 1 1 calc(100% - 88px);
      margin: 0 0 0 16px;
      padding-right: 0;
    }

    .prf-in {
      font-size: 22px;
    }

    .il,
    .int {
      font-size: 14px;
    }

    .xs .fol {
      position: static;
      margin: 16px 0 0 88px;
    }

    .bdy {
      padding: 0 16px;
    }

    .c-x {
      width: 0;
    }

    th.x,
    td.x {
      padding: 0;
    }

    .cb,
    .add {
      display: none;
    }

    .c-c {
      width: 60px;
    }

    .c-y {
      width: 46px;
    }

    .trh th {
      font-size: 11px;
    }

    .trh th.y,
    .tr td.y {
      padding-left: 4px;
      padding-right: 4px;
    }

    .trh th.c,
    .tr td.c {
      padding-left: 4px;
      padding-right: 4px;
    }

    .trh th.t {
      padding-left: 8px;
    }

    .tr td.t {
      padding-left: 8px;
      padding-right: 8px;
    }

    .at-t {
      font-size: 15px;
    }

    .kb {
      margin-left: 4px;
    }

    .md {
      left: -42px;
    }
  }
</style>
