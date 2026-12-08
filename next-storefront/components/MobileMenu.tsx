'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {StoreIcon} from './StoreIcon';
// Phone / tablet menu: a slide-in drawer. Its links are rendered on the server (children),
// so they are in the HTML for Google; this component only opens and closes it.
const EVT='magies:open-menu';
export function MobileMenu({children}:{children:React.ReactNode}){
  const [open,setOpen]=useState(false);const close=useRef<HTMLButtonElement>(null);const path=usePathname();
  useEffect(()=>{setOpen(false)},[path]);
  useEffect(()=>{const on=()=>setOpen(true);window.addEventListener(EVT,on);return()=>window.removeEventListener(EVT,on)},[]);
  useEffect(()=>{if(!open)return;const html=document.documentElement;html.classList.add('mm-lock');close.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',key);return()=>{html.classList.remove('mm-lock');window.removeEventListener('keydown',key)}},[open]);
  return <>
    <button type="button" className="mm-toggle" aria-label="Open menu" aria-expanded={open} aria-controls="mm-drawer" onClick={()=>setOpen(true)}><StoreIcon name="menu" size={24}/></button>
    <div className={'mm-backdrop'+(open?' is-open':'')} onClick={()=>setOpen(false)} aria-hidden="true"/>
    <aside id="mm-drawer" className={'mm-drawer'+(open?' is-open':'')} aria-label="Menu" aria-hidden={!open} inert={!open} onClick={e=>{if((e.target as HTMLElement).closest('a'))setOpen(false)}}>
      <button type="button" ref={close} className="mm-close" aria-label="Close menu" onClick={()=>setOpen(false)}><StoreIcon name="close" size={22}/></button>
      {children}
    </aside>
  </>;
}
export function MenuOpenButton(){return <button type="button" onClick={()=>window.dispatchEvent(new Event(EVT))}><StoreIcon name="grid" size={22}/>Categories</button>}
// After a mega-menu link is clicked, keep that panel shut until the pointer leaves it
// (otherwise it stays open over the new page because the mouse is still on it).
export function MegaCloser(){
  useEffect(()=>{const nav=document.querySelector('.store-mega');if(!nav)return;
    const click=(e:Event)=>{const a=(e.target as HTMLElement).closest('a');const item=a?.closest('.mega-item');if(item){item.classList.add('is-shut');(document.activeElement as HTMLElement|null)?.blur()}};
    const leave=(e:Event)=>(e.currentTarget as HTMLElement).classList.remove('is-shut');
    const items=[...nav.querySelectorAll('.mega-item')];nav.addEventListener('click',click);items.forEach(i=>i.addEventListener('mouseleave',leave));
    return()=>{nav.removeEventListener('click',click);items.forEach(i=>i.removeEventListener('mouseleave',leave))}},[]);
  return null;
}
