import {BrandPage,brandMeta} from '../../../components/Listings';
export const revalidate=60;export const dynamicParams=true;export function generateStaticParams(){return []}
type Props={params:Promise<{brand:string}>};
export async function generateMetadata({params}:Props){return brandMeta((await params).brand,1)}
export default async function P({params}:Props){return <BrandPage brand={(await params).brand} page={1}/>}
