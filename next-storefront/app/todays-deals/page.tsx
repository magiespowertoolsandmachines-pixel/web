import {DealPage,dealMeta} from '../../components/Listings';
export const revalidate=60;
export const metadata=dealMeta('todays-deals',1);
export default function P(){return <DealPage k="todays-deals" page={1}/>}
