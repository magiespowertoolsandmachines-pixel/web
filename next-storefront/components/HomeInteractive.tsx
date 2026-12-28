'use client';import {brandedPhoto} from '../lib/photo.mjs';
import {useEffect,useRef,useState} from 'react';import Link from 'next/link';import Image from 'next/image';
import type {StoreProduct} from '../lib/store.mjs';import {priceLabel,productWhatsappLink} from '../lib/store.mjs';
import {FEED_EXCLUDED_BRANDS} from '../lib/merchant-feed.mjs';import {ProductCard} from './ProductCard';import {StoreIcon} from './StoreIcon';

function bullets(p:StoreProduct){const own=p.features.slice(0,3);const unproven=FEED_EXCLUDED_BRANDS.has(String(p.brand??'').trim().toLowerCase());const extra=[...(unproven?[]:[p.brand?'Genuine '+p.brand+' product':'Genuine product']),'Countrywide delivery','Pay with M-Pesa','River Road shop, Nairobi'];return [...own,...extra.filter(x=>!own.includes(x))].slice(0,3)}
function splitTitle(name:string){const words=name.split(' ');if(words.length<3)return [name,''];const cut=Math.ceil(words.length/2);return [words.slice(0,cut).join(' '),words.slice(cut).join(' ')]}

export function HeroSlider({products}:{products:StoreProduct[]}){
  const slides=[...products.filter(p=>p.image),...products.filter(p=>!p.image)].slice(0,5);
  const [active,setActive]=useState(0);const [paused,setPaused]=useState(false);
  useEffect(()=>{if(paused||slides.length<2||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const t=setInterval(()=>setActive(a=>(a+1)%slides.length),6000);return ()=>clearInterval(t)},[paused,slides.length]);
  if(!slides.length)return null;const p=slides[active%slides.length];const [lead,rest]=splitTitle(p.name);
  return <div className="hero-slider" aria-roledescription="carousel" aria-label="Offers" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocus={()=>setPaused(true)} onBlur={()=>setPaused(false)}>
    <div className="hero-slide" key={p.slug}>
      <div className="hero-copy">
        <span className="hero-kicker">{p.salePrice!=null?'Limited offer':p.category?.name||'In store now'}</span>
        <h2>{lead} <em>{rest}</em></h2>
        <ul>{bullets(p).map(b=><li key={b}><StoreIcon name="shield" size={16}/>{b}</li>)}</ul>
        <p className="hero-price">{p.salePrice!=null&&<del>{priceLabel(p.price)}</del>}<strong>{priceLabel(p.salePrice??p.price)}</strong></p>
        <div className="hero-actions"><a className="hero-cta" href={productWhatsappLink(p)} target="_blank" rel="noopener noreferrer">Grab the offer →</a><Link className="hero-link" href={'/product/'+p.slug+'/'}>View details</Link></div>
      </div>
      <div className="hero-art">{p.percent?<span className="hero-badge"><strong>{p.percent}%</strong>off</span>:null}{p.image?<Image src={brandedPhoto(p.image)} alt={p.imageAlt} fill priority sizes="(max-width: 800px) 90vw, 560px" className="hero-art-photo"/>:<StoreIcon name="vacuum" size={180}/>}</div>
    </div>
    {slides.length>1&&<><button className="hero-arrow prev" aria-label="Previous offer" onClick={()=>setActive((active-1+slides.length)%slides.length)}>‹</button><button className="hero-arrow next" aria-label="Next offer" onClick={()=>setActive((active+1)%slides.length)}>›</button><div className="hero-dots">{slides.map((s,i)=><button key={s.slug} aria-label={'Offer '+(i+1)} aria-current={i===active?'true':undefined} onClick={()=>setActive(i)}/>)}</div></>}
  </div>;
}

export function Carousel({products}:{products:StoreProduct[]}){const ref=useRef<HTMLDivElement>(null);const scroll=(d:number)=>ref.current?.scrollBy({left:d*ref.current.clientWidth*.8,behavior:'smooth'});return <div className="shop-carousel"><button className="hero-arrow prev" aria-label="Scroll left" onClick={()=>scroll(-1)}>‹</button><div ref={ref} className="shop-track">{products.map(p=><ProductCard key={p.slug} product={p}/>)}</div><button className="hero-arrow next" aria-label="Scroll right" onClick={()=>scroll(1)}>›</button></div>}

export function TabbedProducts({title,tabs,viewAll}:{title:string;tabs:{label:string;rows:StoreProduct[];href?:string}[];viewAll:string}){const [active,setActive]=useState(0);const tab=tabs[active]??tabs[0];if(!tab)return null;return <section className="home-block"><div className="home-head"><h2>{title}</h2><div className="home-tabs" role="tablist">{tabs.map((t,i)=><button key={t.label} role="tab" aria-selected={i===active} onClick={()=>setActive(i)}>{t.label}</button>)}</div><Link href={tab.href||viewAll}>View all →</Link></div>{tab.rows.length?<Carousel products={tab.rows}/>:<p className="shop-empty">New stock is being added here. <a href="#help">Ask us</a> for what is available today.</p>}</section>}
