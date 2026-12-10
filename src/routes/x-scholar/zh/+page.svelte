<script>
  import XScholar from '$lib/components/XScholar.svelte';
  import { prePaintScript } from '$lib/x-scholar-lang.js';
</script>

<svelte:head>
  <!-- Before first paint: only ?lang=en or a saved 'en' leaves this explicit Chinese URL. -->
  {@html prePaintScript('zh')}
</svelte:head>

<XScholar lang="zh" />
