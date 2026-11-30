import { error } from '@sveltejs/kit';

export const prerender = true;

export function entries() {
	const files = import.meta.glob('../../../posts/*.md', { eager: true, query: '?raw', import: 'default' });
	return Object.keys(files).map((path) => ({
		slug: path.replace('../../../posts/', '').replace('.md', '')
	}));
}

/**
 * Serves the raw markdown of a post at /thoughts/<slug>.md — for AI
 * crawlers, curl, and anyone who prefers plain text over HTML.
 */
export async function GET({ params }) {
	const files = import.meta.glob('../../../posts/*.md', { eager: true, query: '?raw', import: 'default' });
	const key = `../../../posts/${params.slug}.md`;
	const raw = files[key];
	if (raw === undefined) throw error(404, 'No such thought');
	return new Response(raw as string, {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});
}
