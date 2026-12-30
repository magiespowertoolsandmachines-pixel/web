'use client';
import {usePathname} from 'next/navigation';import {storeContact,whatsappLink} from '../lib/store.mjs';import {StoreIcon} from './StoreIcon';
// Phones: floating Order on WhatsApp and Call Us to Order, above the quick navigation.
// Product pages have their own bar that names the product. Payment and account pages stay clear.
export function OrderBar(){const path=usePathname()||'/';if(/^\/(product|checkout|account|offers)(\/|$)/.test(path))return null;
  return <div className="pdp-bar order-bar" role="group" aria-label="Order from Magies"><a href={whatsappLink('Hello Magies, I would like to place an order.')} target="_blank" rel="noopener noreferrer" className="pdp-bar-wa"><StoreIcon name="chat" size={20}/>Order on WhatsApp</a><a href={storeContact.phoneHref} className="pdp-bar-call"><StoreIcon name="call" size={20}/>Call Us to Order</a></div>}
