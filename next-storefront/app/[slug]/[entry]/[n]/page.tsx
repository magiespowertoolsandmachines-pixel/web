import type {Metadata} from 'next';import {notFound,permanentRedirect} from 'next/navigation';import {BlogIndex,loadBlogPosts,BLOG_PER_PAGE} from '../../../../components/BlogIndex';import {pagedMeta} from '../../../../components/Pagination';
// Blog pagination: /blog/page/2/, /blog/page/3/ ...
export const revalidate=60;export const dynamicParams=true;export function generateStaticParams(){return []}
type Props={params:Promise<{slug:string;entry:string;n:string}>};
const num=(n:string)=>/^\d{1,4}$/.test(n)?Number(n):0;
export async function generateMetadata({params}:Props):Promise<Metadata>{const {slug,entry,n}=await params;if(slug!=='blog'||entry!=='page'||num(n)<2)return {title:'Page not found',robots:{index:false,follow:true}};return pagedMeta('/blog/',num(n),'Blog: Power Tool Buying Guides and Tips in Kenya','Buying guides, tool tips and news from Magies Power Tools & Machines, River Road, Nairobi.')}
export default async function BlogPage({params}:Props){const {slug,entry,n}=await params;if(slug!=='blog'||entry!=='page')notFound();const page=num(n);if(page===1)permanentRedirect('/blog/');if(page<2)notFound();
  const pages=Math.max(1,Math.ceil((await loadBlogPosts()).length/BLOG_PER_PAGE));if(page>pages)notFound();return <BlogIndex page={page}/>}
