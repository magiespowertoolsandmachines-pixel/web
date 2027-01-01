// Server only: puts the white Magies logo with a soft shadow on a product photo and returns WebP bytes.
import {readFile} from 'node:fs/promises';import path from 'node:path';import sharp from 'sharp';
const MAX=1200;
// Large photos use a lot of memory while they are open, so sharp keeps none of them and only one is worked on at a time.
sharp.cache(false);sharp.concurrency(1);
/** Makes a queue that runs at most `limit` jobs together; the others wait their turn. */
export function queue(limit){
  let busy=0;const waiting=[];
  return async job=>{
    if(busy>=limit)await new Promise(go=>waiting.push(go));else busy++;
    try{return await job()}finally{const next=waiting.shift();if(next)next();else busy--}
  };
}
/** Photo work: one at a time, because an open photo needs a lot of memory. */
export const inTurn=queue(1);
/** Downloads are small, so a few may run together. */
export const download=queue(4);
let logoFile;
const logo=()=>logoFile??=readFile(path.join(process.cwd(),'public/brand/magies-watermark.png')).catch(e=>{logoFile=undefined;throw e});
export async function addWatermark(input){
  const base=await sharp(input,{limitInputPixels:60_000_000}).rotate().resize({width:MAX,height:MAX,fit:'inside',withoutEnlargement:true}).toBuffer({resolveWithObject:true});
  const {width:W,height:H}=base.info,w=Math.max(24,Math.round(Math.min(W,H)*.3)),blur=Math.max(1,w/110),pad=Math.ceil(blur*3);
  const {data:alpha,info}=await sharp(await logo()).resize({width:w}).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
  const h=info.height,left=Math.round((W-w)/2),top=Math.max(0,Math.min(H-h,Math.round(H*.56-h/2)));
  const layer=(rgb,a,width,height)=>{const out=Buffer.alloc(width*height*4);for(let i=0;i<width*height;i++){out[i*4]=rgb[0];out[i*4+1]=rgb[1];out[i*4+2]=rgb[2];out[i*4+3]=a[i]}return {input:out,raw:{width,height,channels:4}}};
  const sw=w+pad*2,sh=h+pad*2;
  const soft=await sharp(alpha,{raw:{width:w,height:h,channels:1}}).extend({top:pad,bottom:pad,left:pad,right:pad,background:{r:0,g:0,b:0}}).blur(blur).extractChannel(0).raw().toBuffer();
  const layers=[{...layer([255,255,255],alpha.map(v=>v*.55),w,h),left,top}];
  // The shadow reaches past the logo, so it is skipped on photos too small to hold it.
  if(sw<=W&&sh<=H)layers.unshift({...layer([15,35,40],soft.map(v=>Math.min(100,v*.5)),sw,sh),left:Math.max(0,Math.min(W-sw,left-pad)),top:Math.max(0,Math.min(H-sh,top-pad))});
  return sharp(base.data).composite(layers).webp({quality:84}).toBuffer();
}
/** A smaller WebP copy for one place on a page. Never makes a photo bigger. */
export const toWidth=(input,width)=>sharp(input,{limitInputPixels:60_000_000}).rotate().resize({width,withoutEnlargement:true}).webp({quality:75}).toBuffer();
