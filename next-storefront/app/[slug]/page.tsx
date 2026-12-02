import {cache} from 'react';import {notFound} from 'next/navigation';import type {Metadata} from 'next';import {canonicalMetadata,loadRoute,loadDirectory,isDirectory} from '../../lib/content.mjs';import {ContentArticle} from '../../components/ContentArticle';import {Directory} from '../../components/Directory';
export const revalidate=60;export async function generateStaticParams(){return []}
const getPage=cache((slug:string)=>loadRoute([slug]));
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {slug}=await params;const page=await getPage(slug);return {title:page?.meta_title||page?.title||'Page unavailable',description:page?.meta_description||undefined,alternates:page?{canonical:canonicalMetadata(page)}:undefined,robots:{index:false,follow:false}}}
export default async function InformationPage({params}:Props){const {slug}=await params;const page=await getPage(slug);if(!page)notFound();const rows=isDirectory(slug)?await loadDirectory(slug):[];return <div className="space-y-8"><ContentArticle page={page}/>{isDirectory(slug)&&<Directory title="Related resources" rows={rows}/>}</div>}
