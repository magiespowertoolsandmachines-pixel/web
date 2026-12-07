import {BrandPage,brandMeta,pageParam} from '../../../../../components/Listings';
export const revalidate=60;export const dynamicParams=true;export function generateStaticParams(){return []}
type Props={params:Promise<{brand:string;n:string}>};
export async function generateMetadata({params}:Props){const p=await params;return brandMeta(p.brand,pageParam(p.n))}
export default async function P({params}:Props){const p=await params;return <BrandPage brand={p.brand} page={pageParam(p.n)}/>}
