'use client';
import {useEffect,useState} from 'react';import {StoreIcon} from './StoreIcon';
// Floating Call / WhatsApp bar for blog and guide pages. The WhatsApp message names the page the reader came from.
const PHONE='+254728901605',WA='254728901605',KEY='magies-float-closed';
export function ContactFloat({title,url}:{title:string;url:string}){
  const [open,setOpen]=useState(true);
  useEffect(()=>{try{if(sessionStorage.getItem(KEY)==='1')setOpen(false)}catch{}},[]);
  if(!open)return null;
  const text=`Hello Magies, I am reading "${title}" on your website (${url}) and I have a question.`;
  const close=()=>{setOpen(false);try{sessionStorage.setItem(KEY,'1')}catch{}};
  return <><div className="cfloat-space" aria-hidden="true"/><aside className="cfloat" aria-label="Contact Magies">
    <button type="button" className="cfloat-x" onClick={close} aria-label="Close"><StoreIcon name="close" size={18}/></button>
    <a className="cfloat-call" href={'tel:'+PHONE}><StoreIcon name="call" size={20}/><span>Call Us Now</span></a>
    <a className="cfloat-wa" href={'https://wa.me/'+WA+'?text='+encodeURIComponent(text)} target="_blank" rel="noopener noreferrer"><StoreIcon name="chat" size={20}/><span>WhatsApp Us Now</span></a>
  </aside></>}
