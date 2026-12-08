import type {MetadataRoute} from 'next';import {SITE,INDEXABLE} from '../lib/seo.mjs';
// Public catalogue and content are crawlable; private, internal-search and admin areas are not.
export default function robots():MetadataRoute.Robots{
  if(!INDEXABLE)return {rules:{userAgent:'*',disallow:'/'}};
  return {rules:[{userAgent:'*',allow:'/',disallow:['/admin','/admin/','/account/','/search/','/maintenance/','/api/','/checkout/']}],sitemap:SITE+'/sitemap.xml'};
}
