import { error } from '@sveltejs/kit';
import { allPosts } from '$lib/posts';

export const prerender = true;

export function entries() {
	return allPosts().map((post) => ({ slug: post.slug }));
}

export async function load({ params }) {
	try {
		const post = await import(`../../../posts/${params.slug}.md`);
		return {
			content: post.default,
			meta: { ...post.metadata, slug: params.slug }
		};
	} catch {
		throw error(404, 'No such thought');
	}
}
