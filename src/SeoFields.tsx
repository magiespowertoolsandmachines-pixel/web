import {useEffect,useRef,useState} from 'react';
import {Input} from './components/ui/input';
import {db as client} from './lib/supabase';
// SEO inputs that suggest a value automatically (from the name, price and description being typed)
// and stay editable. Leaving a field blank means "use the automatic value" on the storefront.
type Kind='meta_title'|'meta_description'|'image_alt';
const LIMIT:Record<Kind,number>={meta_title:60,meta_description:160,image_alt:125};
const ksh=(n:number)=>'KSh '+Math.round(n).toLocaleString('en-KE');
const clip=(t:string,n:number)=>{const s=t.replace(/[#*_`>\[\]]/g,'').replace(/\s+/g,' ').trim();return s.length<=n?s:s.slice(0,n-1).replace(/\s+\S*$/,'')+'…'};
export function slugify(t:string){return t.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90)}
/** What the storefront uses when the field is blank (kept in step with next-storefront). */
export function suggest(table:string,kind:Kind,form:FormData):string{
  const name=String(form.get('name')??'').trim();if(!name)return '';
  const price=Number(form.get('sale_price')||form.get('price')||0);const desc=String(form.get('description')??'');
  if(table==='products'){
    if(kind==='meta_title')return `${name} – Price in Kenya`;
    if(kind==='image_alt')return name;
    return clip(`Buy ${name} in Kenya${price>0?' for '+ksh(price):''} at Magies, River Road Nairobi. ${String(form.get('short_description')??'')} Countrywide delivery and M-Pesa.`,160);
  }
  if(table==='categories'){if(kind==='meta_title')return `${name} – Prices in Kenya`;return clip((desc?clip(desc,110):`Shop ${name.toLowerCase()} in Kenya – genuine brands and prices in shillings.`)+' Shop at Magies, River Road Nairobi – countrywide delivery and M-Pesa.',160)}
  if(table==='brands'){if(kind==='meta_title')return `${name} Tools & Machines in Kenya – Prices`;return clip(`Shop genuine ${name} products at Magies, River Road Nairobi. Prices in KSh, countrywide delivery, M-Pesa and warranty.`,160)}
  return '';
}
function useFormValues(ref:React.RefObject<HTMLElement|null>){const [fd,setFd]=useState<FormData|null>(null);useEffect(()=>{const form=ref.current?.closest('form');if(!form)return;const read=()=>setFd(new FormData(form));read();form.addEventListener('input',read);form.addEventListener('change',read);return()=>{form.removeEventListener('input',read);form.removeEventListener('change',read)}},[ref]);return fd}
export function SeoField({table,kind,label,value}:{table:string;kind:Kind;label:string;value:unknown}){
  const ref=useRef<HTMLDivElement>(null);const fd=useFormValues(ref);const [v,setV]=useState(String(value??''));
  const sug=fd?suggest(table,kind,fd):'';const shown=v||sug;const max=LIMIT[kind];const over=shown.length>max;
  return <div ref={ref} className="grid gap-1 text-sm font-semibold"><span className="flex items-center justify-between gap-2">{label}<small className={'font-normal '+(over?'text-red-600':'text-slate-500')}>{shown.length}/{max}</small></span>
    {kind==='meta_description'?<textarea name={kind} rows={3} className="border border-border rounded-lg p-2 font-normal" value={v} placeholder={sug} onChange={e=>setV(e.target.value)}/>:<Input name={kind} value={v} placeholder={sug} onChange={e=>setV(e.target.value)}/>}
    <span className="flex flex-wrap items-center gap-2 font-normal text-xs text-slate-500">{v?<>Custom value. <button type="button" className="underline text-primary" onClick={()=>setV('')}>Use automatic</button></>:<>Automatic{sug?': shown in grey':''}. Type to override.</>}{!v&&sug&&<button type="button" className="underline text-primary" onClick={()=>setV(sug)}>Copy suggestion to edit</button>}</span>
  </div>}
export function SlugField({table,value,isNew}:{table:string;value:unknown;isNew:boolean}){
  const ref=useRef<HTMLDivElement>(null);const fd=useFormValues(ref);const [v,setV]=useState(String(value??''));const [touched,setTouched]=useState(!isNew||Boolean(value));
  const auto=fd?slugify(String(fd.get('name')??'')):'';useEffect(()=>{if(!touched&&auto!==v)setV(auto)},[auto,touched,v]);
  const prefix=table==='products'?'/product/':table==='categories'?'/product-category/':table==='brands'?'/brands/':'/';
  return <div ref={ref} className="grid gap-1 text-sm font-semibold"><span>URL slug</span><div className="flex items-center gap-1"><span className="text-xs font-normal text-slate-500 whitespace-nowrap">{prefix}</span><Input name="slug" value={v} required onChange={e=>{setTouched(true);setV(slugify(e.target.value))}}/></div>
    <span className="text-xs font-normal text-slate-500">{touched?<>Edited. <button type="button" className="underline text-primary" onClick={()=>{setTouched(false);setV(auto)}}>Reset from name</button>{!isNew&&' — changing it adds a 301 redirect from the old URL automatically.'}</>:'Created automatically from the name.'}</span></div>}
/** Optional brand logo: upload or paste a URL. A brand page publishes fine without one. */
export function BrandLogoField({value}:{value:unknown}){
  const [url,setUrl]=useState(String(value??''));const [busy,setBusy]=useState(false),[err,setErr]=useState('');
  async function upload(file:File){const db=client;if(!db)return;if(!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type)||file.size>2_000_000){setErr('Use a PNG, JPG, WEBP or SVG under 2 MB.');return}setBusy(true);setErr('');const ext=file.type==='image/svg+xml'?'svg':file.type.split('/')[1].replace('jpeg','jpg');const path='brands/'+crypto.randomUUID()+'.'+ext;const up=await db.storage.from('product-images').upload(path,file,{contentType:file.type,upsert:false});setBusy(false);if(up.error){setErr(up.error.message);return}setUrl(db.storage.from('product-images').getPublicUrl(path).data.publicUrl)}
  return <div className="grid gap-2 text-sm font-semibold"><span>Brand logo <small className="font-normal text-slate-500">(optional, recommended — transparent PNG, about 400 × 400)</small></span>
    <div className="flex items-center gap-3">{url?<img src={url} alt="Brand logo preview" className="h-16 w-16 object-contain rounded-lg border border-border bg-white p-1"/>:<span className="h-16 w-16 grid place-items-center rounded-lg border border-dashed border-border text-xs font-normal text-slate-500">No logo</span>}
      <label className="cursor-pointer rounded-lg border border-border px-3 py-2 font-normal">{busy?'Uploading…':'Upload logo'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f)}}/></label>
      {url&&<button type="button" className="underline text-primary font-normal" onClick={()=>setUrl('')}>Remove</button>}</div>
    <Input name="image_url" value={url} placeholder="…or paste an image URL" onChange={e=>setUrl(e.target.value)}/>{err&&<span className="text-red-600 font-normal">{err}</span>}</div>}
