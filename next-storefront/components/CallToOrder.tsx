import {storeContact} from '../lib/store.mjs';import {StoreIcon} from './StoreIcon';
// Calls the shop. Used in place of a Buy button on product cards and product pages.
export function CallToOrder({name,className='pdp-buy',icon=20}:{name:string;className?:string;icon?:number}){return <a href={storeContact.phoneHref} className={className} aria-label={'Call us to order '+name}><StoreIcon name="call" size={icon}/>Call Us to Order</a>}
