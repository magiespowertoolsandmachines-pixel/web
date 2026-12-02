import type {MetadataRoute} from 'next';
// Staging remains noindex; an empty sitemap intentionally advertises no URLs.
export default function sitemap():MetadataRoute.Sitemap{return []}
