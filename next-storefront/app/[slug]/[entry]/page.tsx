import {cache} from 'react';import {notFound} from 'next/navigation';import type {Metadata} from 'next';import {canonicalMetadata,loadRoute} from '../../../lib/content.mjs';import {ContentArticle} from '../../../components/ContentArticle';
export const revalidate=60;export async function generateStaticParams(){return []}
const getPage=cache((slug:string,entry:string)=>loadRoute([slug,entry]));
type Props={params:Promise<{slug:string;entry:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{const {slug,entry}=await params;const page=await getPage(slug,entry);return {title:page?.meta_title||page?.title||'Page unavailable',description:page?.meta_description||undefined,alternates:page?{canonical:canonicalMetadata(page)}:undefined,robots:{index:false,follow:false}}}
export default async function ResourcePage({params}:Props){const {slug,entry}=await params;const page=await getPage(slug,entry);if(!page)notFound();return <ContentArticle page={page}/>}
