import {DealPage,dealMeta,pageParam} from '../../../../components/Listings';
export const revalidate=60;export const dynamicParams=true;export function generateStaticParams(){return []}
type Props={params:Promise<{n:string}>};
export async function generateMetadata({params}:Props){return dealMeta('todays-deals',pageParam((await params).n))}
export default async function P({params}:Props){return <DealPage k="todays-deals" page={pageParam((await params).n)}/>}
