import {sitemapIndex} from '../../lib/sitemaps.mjs';
export const revalidate=600;
export async function GET(){return new Response(await sitemapIndex(),{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=600, s-maxage=600'}})}
