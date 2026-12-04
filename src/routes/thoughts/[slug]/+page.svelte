<script lang="ts">
	import { formatDate } from '$lib/posts';
	import { onMount } from 'svelte';
	import { browser } from '$app/environment';

	let { data } = $props();
	const Content = $derived(data.content);

	// The header sticks to the top of the scroller; as the long title is
	// about to slide under it, the title shrinks down and stays readable.
	let stuck = $state(false);

	onMount(() => {
		if (!browser) return;
		const sentinel = document.getElementById('post-header-sentinel');
		if (!sentinel) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				stuck = !entry.isIntersecting;
			},
			{ threshold: [1] }
		);
		observer.observe(sentinel);
		return () => observer.disconnect();
	});
</script>

<svelte:head>
	<title>{data.meta.title} · Mohanasundaram</title>
	<meta name="description" content={data.meta.summary} />
	<link rel="alternate" type="text/markdown" href="{data.meta.slug}.md" title="Markdown version" />
</svelte:head>

<!--
	position: sticky pins only while the element's *parent* box still
	covers the scroll position, so the header and the whole post body live
	in one column whose height is the full content height. A lone header
	wrapper sized to its own height (as flex items are) lets the header
	slide away with it.
-->
<div class="flex w-full max-w-full flex-col gap-6 pb-16">
	<header
		class="post-header sticky top-0 z-40 flex flex-col gap-2 px-2 py-3"
	>
		<a href="/thoughts" class="text-sm opacity-60 hover:underline">← all thoughts</a>
		<h1
			class="font-array leading-tight transition-all duration-300 {stuck
				? 'text-xl'
				: 'text-4xl'}"
		>
			{data.meta.title}
		</h1>
		<span class="text-sm opacity-60">
			{formatDate(data.meta.date)} {#if data.meta.updated}&nbsp;- &nbsp;updated {formatDate(data.meta.updated)}{/if}
		</span>
	</header>

	<!-- When this scrolls out of view, the header is stuck: shrink the title. -->
	<div id="post-header-sentinel" class="h-px" aria-hidden="true"></div>

	<div class="post-body flex flex-col gap-4 text-lg leading-relaxed">
		<Content />
	</div>

	<footer class="post-footer flex flex-col gap-2 px-2 pt-6 text-sm opacity-60">
		<hr class="post-footer-rule" />
		<p>
			Written and ridden by Mohanasundaram.
			{#if data.meta.updated}
				First published {formatDate(data.meta.date)}; last updated {formatDate(data.meta.updated)} — corrections and new evidence land as they are verified on the bike.
			{:else}
				Published {formatDate(data.meta.date)}.
			{/if}
		</p>
		<p>
			The claims in this post are backed by captures and photographs in the
			<a href="https://github.com/iammohan01/xpulse">xpulse repo</a>; anything marked an inference is exactly that. Spotted something your own cluster renders differently? The dev screen's token sweep turns it into evidence in five minutes — I'd love to hear about it.
		</p>
	</footer>
</div>

<style>
	.post-header {
		background-color: var(--bg-color);
	}
	.post-body :global(a) {
		text-decoration: underline dotted;
		text-underline-offset: 3px;
	}
	.post-body :global(a:hover) {
		opacity: 0.7;
	}
	.post-body :global(code) {
		font-family: monospace;
		font-size: 0.9em;
		padding: 0.1em 0.35em;
		border: 1px solid currentColor;
		border-radius: 4px;
		opacity: 0.9;
	}
	.post-body :global(h2) {
		font-weight: 700;
		font-size: 1.35em;
		margin-top: 0.75em;
	}
	.post-body :global(strong) {
		font-weight: 600;
	}
	.post-body :global(blockquote) {
		border-left: 3px solid color-mix(in srgb, currentColor 40%, transparent);
		background-color: color-mix(in srgb, currentColor 7%, transparent);
		border-radius: 0 8px 8px 0;
		padding: 0.7em 1em;
		margin: 1em 0;
	}
	.post-body :global(blockquote p) {
		margin: 0;
	}
	/* Tables: bordered, compact, and horizontally scrollable rather than
	   squeezed into unreadable columns on narrow widths. */
	.post-body :global(table) {
		border-collapse: collapse;
		width: 100%;
		font-size: 0.92em;
		display: block;
		overflow-x: auto;
	}
	.post-body :global(th),
	.post-body :global(td) {
		border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
		padding: 0.45em 0.7em;
		text-align: left;
		vertical-align: top;
	}
	.post-body :global(th) {
		font-weight: 600;
		opacity: 0.85;
		white-space: nowrap;
	}
	.post-body :global(tbody tr:nth-child(even)) {
		background-color: color-mix(in srgb, currentColor 6%, transparent);
	}
	.post-body :global(td code) {
		white-space: nowrap;
	}
	/* The navigation frame diagram: boxes for each field, a clean
	   definition list underneath — replaces the ASCII art. */
	.post-body :global(.frame-diagram) {
		display: flex;
		flex-direction: column;
		gap: 1em;
		overflow-x: auto;
		padding: 0.5em 0;
	}
	.post-body :global(.frame-row) {
		display: flex;
		font-family: monospace;
		font-size: 0.9em;
	}
	.post-body :global(.frame-row .f) {
		border: 1px solid color-mix(in srgb, currentColor 45%, transparent);
		border-left-width: 0;
		padding: 0.4em 0.6em;
		white-space: nowrap;
		text-align: center;
	}
	.post-body :global(.frame-row .f:first-child) {
		border-left-width: 1px;
		border-radius: 6px 0 0 6px;
	}
	.post-body :global(.frame-row .f:last-child) {
		border-radius: 0 6px 6px 0;
	}
	.post-body :global(.frame-row .f.op) {
		font-weight: 700;
		background-color: color-mix(in srgb, currentColor 10%, transparent);
	}
	.post-body :global(.frame-row .f.ext) {
		opacity: 0.65;
		border-style: dashed;
	}
	.post-body :global(.frame-row .f.grow) {
		flex: 1;
	}
	.post-body :global(.frame-legend) {
		display: flex;
		flex-direction: column;
		gap: 0.35em;
		margin: 0;
		font-size: 0.92em;
	}
	.post-body :global(.frame-legend div) {
		display: flex;
		gap: 0.8em;
		align-items: baseline;
	}
	.post-body :global(.frame-legend dt) {
		font-family: monospace;
		font-weight: 600;
		white-space: nowrap;
		min-width: 8em;
		max-width: 8em;
		overflow: hidden;
		text-overflow: ellipsis;
		text-align: right;
		opacity: 0.9;
	}
	.post-body :global(.frame-legend dd) {
		margin: 0;
		opacity: 0.85;
	}
	.post-body :global(img) {
		max-width: 100%;
		height: auto;
		border-radius: 8px;
		border: 1px solid currentColor;
		opacity: 0.96;
	}
	/* Phone screenshots are tall; cap them so one fits the viewport
	   alongside the text around it. */
	.post-body :global(img.phone-shot) {
		display: block;
		margin-left: auto;
		margin-right: auto;
		max-width: 320px;
		max-height: 70vh;
		width: auto;
	}
	/* Paired screenshots sit two to a row, shrinking to share the line. */
	.post-body :global(.shot-row) {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
		margin: 0.5em 0;
	}
	.post-body :global(.shot-row img.phone-shot) {
		flex: 1 1 200px;
		min-width: 0;
		max-width: 300px;
		margin: 0;
	}
	.post-body :global(img.cluster-shot) {
		max-height: 80vh;
		width: auto;
	}
	.post-body :global(p:has(> img:only-child)) {
		margin: 0.5em 0;
	}
	/* Struck-through corrections stay readable but visibly retired. */
	.post-body :global(del) {
		opacity: 0.55;
	}
	.post-footer-rule {
		border: none;
		border-top: 1px solid color-mix(in srgb, currentColor 25%, transparent);
		margin: 0;
	}
	.post-footer a {
		text-decoration: underline dotted;
		text-underline-offset: 3px;
	}
	.post-footer a:hover {
		opacity: 0.7;
	}
</style>
