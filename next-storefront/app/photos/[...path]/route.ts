import {createHash} from 'node:crypto';import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {photoRequest} from '../../../lib/photo.mjs';import {addWatermark,download,inTurn,toWidth} from '../../../lib/watermark.mjs';
export const runtime='nodejs';
// Serves a stored product photo with the Magies logo on it, in the size the page asks for. The original file is never changed.
// Finished photos are kept on disk, so the work is done once and not for every visitor.
const DIR=join(tmpdir(),'magies-photos');
type Wanted={width:number;remote?:string;file?:string};type Made={data:Buffer;type?:string;brief?:boolean}|{status:number};
const spot=(key:string)=>join(DIR,createHash('sha1').update(key).digest('hex')+'.webp');
const kept=(key:string)=>readFile(spot(key)).catch(()=>null);
async function keep(key:string,data:Buffer){try{await mkdir(DIR,{recursive:true});const to=spot(key),part=to+'.'+process.pid+Math.random().toString(36).slice(2);await writeFile(part,data);await rename(part,to)}catch{/* no room on disk: the photo is still sent */}}
// The same photo asked for twice at once is made once.
const busy=new Map<string,Promise<Made>>();
function once(key:string,make:()=>Promise<Made>){let job=busy.get(key);if(!job){job=make().finally(()=>busy.delete(key));busy.set(key,job)}return job}
export async function GET(_req:Request,{params}:{params:Promise<{path:string[]}>}){
  const want=photoRequest((await params).path) as Wanted|null;if(!want)return new Response('Not found',{status:404});
  const made=await sized(want);
  if('status' in made)return new Response(made.status===404?'Not found':'Photo unavailable',{status:made.status,headers:{'Cache-Control':'no-store'}});
  return new Response(new Uint8Array(made.data),{headers:{'Content-Type':made.type||'image/webp','Cache-Control':made.brief?'public, max-age=300':'public, max-age=2592000, stale-while-revalidate=86400'}});
}
async function sized(w:Wanted):Promise<Made>{
  if(!w.width)return full(w);
  const key=w.width+':'+(w.remote||w.file);const have=await kept(key);if(have)return {data:have};
  return once(key,async()=>{
    const big=await full(w);if('status' in big)return big;
    try{const data=await inTurn(()=>toWidth(big.data,w.width));if(!big.brief)await keep(key,data);return {data,brief:big.brief}}
    catch(e){console.error('[photos] not resized',w.remote||w.file,(e as Error)?.message);return {...big,brief:true}}
  });
}
async function full(w:Wanted):Promise<Made>{
  if(w.file)return readFile(join(process.cwd(),'public',w.file)).then((data):Made=>({data}),():Made=>({status:404}));
  const src=w.remote!,have=await kept(src);if(have)return {data:have};
  // Four photos at most are handled together, so they do not pile up in memory when many visitors arrive.
  return once(src,()=>download(async():Promise<Made>=>{
    const r=await fetch(src,{cache:'no-store',signal:AbortSignal.timeout(15000)}).catch(()=>null);
    if(!r?.ok)return {status:r&&r.status<500?404:502};
    const original=Buffer.from(await r.arrayBuffer());
    try{const data=await inTurn(()=>addWatermark(original));await keep(src,data);return {data}}
    // A photo without the logo is better than a missing photo.
    catch(e){console.error('[photos] logo not added',src,(e as Error)?.message);return {data:original,type:r.headers.get('content-type')||'image/jpeg',brief:true}}
  }) as Promise<Made>);
}
