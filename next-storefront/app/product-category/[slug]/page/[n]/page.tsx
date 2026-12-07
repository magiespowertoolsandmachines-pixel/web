import {CategoryPage,categoryMeta,pageParam} from '../../../../../components/Listings';
export const revalidate=60;export const dynamicParams=true;export function generateStaticParams(){return []}
type Props={params:Promise<{slug:string;n:string}>};
export async function generateMetadata({params}:Props){const p=await params;return categoryMeta(p.slug,pageParam(p.n))}
export default async function P({params}:Props){const p=await params;return <CategoryPage slug={p.slug} page={pageParam(p.n)}/>}
