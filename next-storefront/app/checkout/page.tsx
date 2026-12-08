import type {Metadata} from 'next';import {Checkout,type Offer} from '../../components/Checkout';import {checkoutReady,loadUpsells} from '../../lib/checkout.mjs';import {loadProducts} from '../../lib/store.mjs';
export const metadata:Metadata={title:'Checkout',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
export default async function CheckoutPage(){
  const [upsells,products]=await Promise.all([loadUpsells(),loadProducts()]);
  const bySlug=new Map(products.map(p=>[p.slug,p]));
  const offers:Offer[]=upsells.flatMap(u=>{const p=bySlug.get(u.slug);const price=p?(p.salePrice??p.price):0;if(!p||!(price>0))return [];
    const cut=Math.round(price*u.discount/100);
    return [{id:u.id,slug:p.slug,name:p.name,image:p.image,price:price-cut,was:cut>0?price:(p.salePrice!=null&&p.salePrice<p.price?p.price:null),discount:u.discount,pitch:u.pitch,trigger:u.trigger,triggerSlug:u.triggerSlug,stock:p.stock}]});
  const triggerCats=new Set(upsells.filter(u=>u.trigger==='category').map(u=>u.triggerSlug));
  const catOf=Object.fromEntries(products.filter(p=>p.category&&triggerCats.has(p.category.slug)).map(p=>[p.slug,p.category!.slug]));
  return <Checkout offers={offers} catOf={catOf} ready={checkoutReady()}/>;
}
