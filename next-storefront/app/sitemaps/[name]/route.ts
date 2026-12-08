import {sitemap,SITEMAPS} from '../../../lib/sitemaps.mjs';
export const revalidate=600;
export function generateStaticParams(){return SITEMAPS.map(n=>({name:n+'.xml'}))}
export async function GET(_req:Request,{params}:{params:Promise<{name:string}>}){const {name}=await params;const key=name.replace(/\.xml$/,'');const xml=name.endsWith('.xml')&&SITEMAPS.includes(key)?await sitemap(key):null;if(!xml)return new Response('Not found',{status:404});return new Response(xml,{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=600, s-maxage=600'}})}
