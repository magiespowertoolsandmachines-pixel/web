import {DealPage,dealMeta} from '../../components/Listings';
export const revalidate=60;
export const metadata=dealMeta('new-arrivals',1);
export default function P(){return <DealPage k="new-arrivals" page={1}/>}
