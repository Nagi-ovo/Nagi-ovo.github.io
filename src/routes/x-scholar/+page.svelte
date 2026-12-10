<script>
  import XScholar from '$lib/components/XScholar.svelte';
  import { prePaintScript } from '$lib/x-scholar-lang.js';
</script>

<svelte:head>
  <!-- Before first paint: send Chinese readers (?lang=zh, saved choice, browser language) to /x-scholar/zh/. -->
  {@html prePaintScript('en')}
</svelte:head>

<XScholar lang="en" />
