<script lang="ts">
	import { formatDate } from '$lib/posts';

	let { data } = $props();
</script>

<svelte:head>
	<title>Thoughts · Mohanasundaram</title>
	<meta name="description" content="Occasional writing by Mohanasundaram" />
</svelte:head>

<div class="flex h-full flex-col justify-center gap-8">
	{#if data.posts.length === 0}
		<span class="font-array text-4xl">No thoughts yet!</span>
	{:else}
		{#each data.posts as post}
			<a href="/thoughts/{post.slug}" class="group flex flex-col gap-1">
				<span class="text-sm opacity-60">{formatDate(post.date)}</span>
				<span class="text-2xl font-semibold group-hover:underline">{post.title}</span>
				<span class="opacity-70">{post.summary}</span>
			</a>
		{/each}
	{/if}
</div>
