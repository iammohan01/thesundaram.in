export type PostMeta = {
	slug: string;
	title: string;
	date: string;
	updated?: string;
	summary: string;
};

type MdsvexFile = {
	metadata: Omit<PostMeta, 'slug'>;
};

/** Every post in src/posts, newest first. */
export function allPosts(): PostMeta[] {
	const files = import.meta.glob<MdsvexFile>('../posts/*.md', { eager: true });
	return Object.entries(files)
		.map(([path, file]) => ({
			slug: path.replace('../posts/', '').replace('.md', ''),
			title: file.metadata.title,
			date: file.metadata.date,
			updated: file.metadata.updated,
			summary: file.metadata.summary ?? ''
		}))
		.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function formatDate(iso: string | Date): string {
	// mdsvex can hand back a Date, an ISO string, or a bare yyyy-mm-dd
	// string from frontmatter — normalise before formatting.
	const d = iso instanceof Date ? iso : new Date(String(iso).slice(0, 10) + 'T00:00:00');
	if (Number.isNaN(d.getTime())) return String(iso);
	return d.toLocaleDateString('en-IN', {
		day: 'numeric',
		month: 'long',
		year: 'numeric'
	});
}
