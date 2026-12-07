import {DealPage,dealMeta} from '../../components/Listings';
export const revalidate=60;
export const metadata=dealMeta('hot-deals',1);
export default function P(){return <DealPage k="hot-deals" page={1}/>}
