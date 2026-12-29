import {storeContact} from '../lib/store.mjs';import {StoreIcon} from './StoreIcon';
// Calls the shop. Used only in the floating order bar on phone product pages.
export function CallToOrder({name}:{name:string}){return <a href={storeContact.phoneHref} className="pdp-bar-call" aria-label={'Call us to order '+name}><StoreIcon name="call" size={20}/>Call Us to Order</a>}
