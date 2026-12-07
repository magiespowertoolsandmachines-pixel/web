import {ShopPage,shopMeta} from '../../components/Listings';
export const revalidate=60;
export const metadata=shopMeta(1);
export default function P(){return <ShopPage page={1}/>}
