'use client';import {brandedPhoto} from '../lib/photo.mjs';
import {useEffect,useState,useSyncExternalStore} from 'react';
import Link from 'next/link';
import {StoreIcon} from './StoreIcon';
// Lightweight cart kept in this browser only. Checkout is on /checkout/ (Paystack), with WhatsApp as an alternative.
export type CartItem={slug:string;name:string;price:number;image:string|null;qty:number};
const KEY='magies-cart-v1',EVT='magies-cart';const WA='254728901605';
let cache:CartItem[]|null=null;
function read():CartItem[]{if(cache)return cache;try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');cache=Array.isArray(v)?v.filter(x=>x&&typeof x.slug==='string'&&Number(x.qty)>0).slice(0,60):[]}catch{cache=[]}return cache}
function write(items:CartItem[]){cache=items;try{localStorage.setItem(KEY,JSON.stringify(items))}catch{}window.dispatchEvent(new Event(EVT))}
function subscribe(cb:()=>void){const on=(e:StorageEvent)=>{if(e.key===KEY){cache=null;cb()}};window.addEventListener(EVT,cb);window.addEventListener('storage',on);return()=>{window.removeEventListener(EVT,cb);window.removeEventListener('storage',on)}}
const empty:CartItem[]=[];
export function useCart(){return useSyncExternalStore(subscribe,read,()=>empty)}
export function addToCart(item:Omit<CartItem,'qty'>,qty=1,open=false){const items=[...read()];const i=items.findIndex(x=>x.slug===item.slug);if(i>=0)items[i]={...items[i],qty:Math.min(99,items[i].qty+qty)};else items.push({...item,qty});write(items);window.dispatchEvent(new CustomEvent('magies-cart-added',{detail:item.name}));if(open)window.dispatchEvent(new CustomEvent('magies-cart-open'))}
export function setCartQty(slug:string,qty:number){write(read().map(x=>x.slug===slug?{...x,qty:Math.max(1,Math.min(99,qty))}:x))}
export function removeFromCart(slug:string){write(read().filter(x=>x.slug!==slug))}
export function clearCart(){write([])}
const setQty=setCartQty,remove=removeFromCart;
const ksh=(n:number)=>'KSh '+Math.round(n).toLocaleString('en-KE');
export function AddToCart({item,variant='icon'}:{item:Omit<CartItem,'qty'>;variant?:'icon'|'full'}){const [done,setDone]=useState(false);useEffect(()=>{if(!done)return;const t=setTimeout(()=>setDone(false),1600);return()=>clearTimeout(t)},[done]);
  const click=()=>{addToCart(item);setDone(true)};
  return variant==='full'?<button type="button" className="pdp-cart" onClick={click}><StoreIcon name="cart" size={21}/>{done?'Added to cart ✓':'Add to cart'}</button>:<button type="button" className={'shop-cart-add'+(done?' is-done':'')} onClick={click} aria-label={'Add '+item.name+' to cart'} title="Add to cart"><StoreIcon name={done?'arrow-right':'cart'} size={20}/></button>}
// Buy now: add the item (once) and go straight to checkout.
export function BuyNow({item,className='pdp-buy'}:{item:Omit<CartItem,'qty'>;className?:string}){const [busy,setBusy]=useState(false);return <button type="button" className={className} aria-label={'Buy '+item.name} disabled={busy} onClick={()=>{setBusy(true);if(!read().some(x=>x.slug===item.slug))addToCart(item,1);window.location.assign('/checkout/')}}>{busy?'Opening checkout...':'Buy now'}</button>}
export function CartButton(){const items=useCart();const [open,setOpen]=useState(false);const count=items.reduce((n,x)=>n+x.qty,0);
  useEffect(()=>{const o=()=>setOpen(true);window.addEventListener('magies-cart-open',o);return()=>window.removeEventListener('magies-cart-open',o)},[]);
  useEffect(()=>{if(!open)return;const k=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};document.addEventListener('keydown',k);document.body.style.overflow='hidden';return()=>{document.removeEventListener('keydown',k);document.body.style.overflow=''}},[open]);
  const total=items.reduce((n,x)=>n+x.price*x.qty,0);const priced=items.every(x=>x.price>0);
  const message='Hello Magies, I would like to order:\n'+items.map((x,i)=>`${i+1}. ${x.name} × ${x.qty}${x.price>0?': '+ksh(x.price*x.qty):''}`).join('\n')+(priced&&items.length?`\nTotal: ${ksh(total)}`:'')+'\nPlease confirm availability and delivery.';
  return <>
    <button type="button" className="hdr-widget" onClick={()=>setOpen(true)} aria-label={'Open cart, '+count+' items'}><span className="hdr-circle"><StoreIcon name="cart" size={24}/>{count>0&&<em>{count}</em>}</span><span className="hdr-text"><small>Cart</small><strong>{count} {count===1?"Item":"Items"}</strong></span></button>
    {open&&<div className="cart-layer" role="dialog" aria-modal="true" aria-label="Shopping cart"><button type="button" className="cart-backdrop" aria-label="Close cart" onClick={()=>setOpen(false)}/>
      <aside className="cart-drawer"><header><h2>Your cart <span>({count})</span></h2><button type="button" onClick={()=>setOpen(false)} aria-label="Close cart"><StoreIcon name="close" size={22}/></button></header>
        {items.length===0?<div className="cart-empty"><StoreIcon name="cart" size={54}/><p>Your cart is empty.</p><Link href="/shop/" onClick={()=>setOpen(false)}>Start shopping</Link></div>:<>
        <ul className="cart-list">{items.map(x=><li key={x.slug}>{/* eslint-disable-next-line @next/next/no-img-element */}{x.image?<img src={brandedPhoto(x.image)} alt={x.name} width={72} height={72}/>:<span className="cart-noimg"><StoreIcon name="box" size={28}/></span>}<div><Link href={'/product/'+x.slug+'/'} onClick={()=>setOpen(false)}>{x.name}</Link><p>{x.price>0?ksh(x.price):'Call for price'}</p><div className="cart-qty"><button type="button" onClick={()=>setQty(x.slug,x.qty-1)} aria-label={'Reduce '+x.name}>−</button><span aria-live="polite">{x.qty}</span><button type="button" onClick={()=>setQty(x.slug,x.qty+1)} aria-label={'Increase '+x.name}>+</button></div></div><button type="button" className="cart-remove" onClick={()=>remove(x.slug)} aria-label={'Remove '+x.name}><StoreIcon name="close" size={18}/></button></li>)}</ul>
        <footer><div className="cart-total"><span>Subtotal</span><strong>{priced?ksh(total):ksh(total)+' + items on request'}</strong></div><p>Pay with M-Pesa or card. Countrywide delivery, or free pickup on River Road.</p>
          <Link className="cart-checkout cart-pay" href="/checkout/" onClick={()=>setOpen(false)}><StoreIcon name="secure" size={22}/>Buy now</Link>
          <a className="cart-wa" href={'https://wa.me/'+WA+'?text='+encodeURIComponent(message)} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={20}/>Or order on WhatsApp</a>
          <button type="button" className="cart-clear" onClick={()=>write([])}>Clear cart</button></footer></>}
      </aside></div>}
  </>}
