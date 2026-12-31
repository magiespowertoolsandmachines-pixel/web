import {PDFDocument,StandardFonts,rgb,type PDFFont,type PDFImage,type PDFPage} from 'pdf-lib';
import {db} from './supabase';
import {orderStatuses,paymentStatuses,orderTotal,phoneLocal} from './admin-orders.mjs';
// One PDF for one or many orders. Many orders start with a list page, then every order has its own page.
export type PdfItem={product_name:string|null;quantity:number;unit_price:number;list_price:number|null;photo?:string};
export type PdfOrder={reference:string;customer_name:string|null;phone:string|null;email:string|null;delivery_method:string|null;delivery_area:string|null;delivery_address:string|null;notes:string|null;status:string;payment_status:string;total:number;discount_total:number|null;created_at:string;items:PdfItem[]};
const W=595.28,H=841.89,M=42,R=W-M;
const teal=rgb(0,.42,.44),bright=rgb(0,.596,.627),ink=rgb(.07,.21,.23),grey=rgb(.36,.45,.47),line=rgb(.84,.9,.9),soft=rgb(.93,.97,.97),red=rgb(.85,.16,.125),white=rgb(1,1,1);
const tones:Record<string,ReturnType<typeof rgb>>={pending:rgb(.76,.42,0),confirmed:bright,shipped:rgb(.16,.38,.72),completed:rgb(.09,.48,.25),paid:rgb(.09,.48,.25),cancelled:red,failed:red,unpaid:red,refunded:grey};
const ksh=(n:number)=>'KSh '+Math.round(Number(n)||0).toLocaleString('en-US');
const safe=(v:unknown)=>String(v??'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/[\u2010-\u2015]/g,'-').replace(/\u2026/g,'...').replace(/\s+/g,' ').replace(/[^\x20-\x7E\xA0-\xFF]/g,'').trim();
const label=(list:readonly (readonly [string,string])[],k:string)=>list.find(x=>x[0]===k)?.[1]??k;
const when=(v:string,time=true)=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',...(time?{hour:'numeric',minute:'2-digit',hour12:true} as const:{}),timeZone:'Africa/Nairobi'}).format(new Date(v)).replace(/[\u202f\u00a0]/g,' ');
/** Notes that the order form writes for staff are not printed. */
export const printedNotes=(v:unknown)=>{const t=safe(v);return /^CALL THIS CUSTOMER\. Landing page order:/i.test(t)?'':t};
const placeOf=(o:PdfOrder)=>o.delivery_method==='pickup'?'Pickup at River Road':[o.delivery_address,o.delivery_area].map(safe).filter(Boolean).join(', ')||'Not given';
function wrap(text:string,font:PDFFont,size:number,width:number,max=9){const out:string[]=[];let cur='';
  for(let w of safe(text).split(' ')){while(font.widthOfTextAtSize(w,size)>width){let n=w.length;while(n>1&&font.widthOfTextAtSize(w.slice(0,n),size)>width)n--;if(cur){out.push(cur);cur=''}out.push(w.slice(0,n));w=w.slice(n)}
    const next=cur?cur+' '+w:w;if(font.widthOfTextAtSize(next,size)>width){out.push(cur);cur=w}else cur=next}
  if(cur)out.push(cur);if(out.length>max){out.length=max;out[max-1]=out[max-1].replace(/.{0,3}$/,'...')}return out}

export async function buildOrdersPdf(orders:PdfOrder[],art:{logo?:Uint8Array;photos?:Map<string,Uint8Array>}={}){
  const pdf=await PDFDocument.create();pdf.setTitle(orders.length===1?'Order '+orders[0].reference:orders.length+' orders');pdf.setAuthor('Magies Power Tools & Machines');
  const reg=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo=art.logo?await pdf.embedPng(art.logo).catch(()=>null):null;const photos=new Map<string,PDFImage>();
  for(const [k,v] of art.photos??[])try{photos.set(k,await pdf.embedJpg(v))}catch{/* a photo that cannot be read is left out */}
  let page!:PDFPage,y=0;
  const text=(t:string,x:number,yy:number,size=10.5,font=reg,color=ink)=>page.drawText(safe(t),{x,y:yy,size,font,color});
  const right=(t:string,x:number,yy:number,size=10.5,font=reg,color=ink)=>text(t,x-font.widthOfTextAtSize(safe(t),size),yy,size,font,color);
  const rule=(yy:number,color=line,t=.8)=>page.drawLine({start:{x:M,y:yy},end:{x:R,y:yy},thickness:t,color});
  const round=(x:number,yy:number,w:number,h:number,r:number,color:ReturnType<typeof rgb>)=>page.drawSvgPath(`M${r} 0H${w-r}Q${w} 0 ${w} ${r}V${h-r}Q${w} ${h} ${w-r} ${h}H${r}Q0 ${h} 0 ${h-r}V${r}Q0 0 ${r} 0Z`,{x,y:yy+h,color});
  const pill=(t:string,x:number,yy:number,key:string)=>{const w=bold.widthOfTextAtSize(t,9.5)+20;round(x,yy,w,19,9.5,tones[key]??grey);text(t,x+10,yy+5.8,9.5,bold,white);return x+w+7};
  const head=(big:string,small:string)=>{page=pdf.addPage([W,H]);page.drawRectangle({x:0,y:H-8,width:W,height:8,color:teal});page.drawRectangle({x:W-120,y:H-8,width:120,height:8,color:red});
    if(logo){const h=46,w=Math.min(170,h*logo.width/logo.height);page.drawImage(logo,{x:M,y:H-76,width:w,height:w*logo.height/logo.width})}else text('MAGIES POWER TOOLS & MACHINES',M,H-58,13,bold,teal);
    right(big,R,H-50,22,bold);right(small,R,H-67,10.5,reg,grey);rule(H-92,teal,1.6);y=H-92};

  if(orders.length>1){
    const cols=[M+8,M+104,M+222,M+290,R-72,R-8] as const;const live=orders.filter(o=>o.status!=='cancelled');const paid=live.filter(o=>o.payment_status==='paid');
    const top=()=>{head('ORDER LIST',orders.length+' orders, printed '+when(new Date().toISOString()));};
    const bar=()=>{page.drawRectangle({x:M,y:y-22,width:R-M,height:22,color:teal});['Order','Customer','Phone','Deliver to'].forEach((t,i)=>text(t,cols[i],y-15,9.5,bold,white));right('Total',cols[4],y-15,9.5,bold,white);right('Status',cols[5],y-15,9.5,bold,white);y-=22};
    top();const boxes:[string,string][]=[['Orders',String(orders.length)],['Total value',ksh(live.reduce((n,o)=>n+Number(o.total||0),0))],['Paid',ksh(paid.reduce((n,o)=>n+Number(o.total||0),0))],['To collect',ksh(live.filter(o=>o.payment_status!=='paid'&&o.payment_status!=='refunded').reduce((n,o)=>n+Number(o.total||0),0))]];
    const bw=(R-M-30)/4;boxes.forEach(([a,b],i)=>{const x=M+i*(bw+10);round(x,y-72,bw,54,8,soft);text(a,x+12,y-38,9.5,reg,grey);text(b,x+12,y-58,14.5,bold,i===3?red:ink)});y-=92;bar();
    orders.forEach((o,n)=>{const name=wrap(o.customer_name||'No name',bold,9.5,112,2),place=wrap(placeOf(o),reg,9.5,88,2);const goods=wrap(o.items.map(i=>i.quantity+' x '+safe(i.product_name||'Product')).join(', '),reg,8.5,R-M-172,2);const mid=15+12*Math.max(name.length,place.length);const h=Math.max(36,mid+goods.length*11);
      if(y-h<62){top();y-=18;bar()}
      if(n%2)page.drawRectangle({x:M,y:y-h,width:R-M,height:h,color:soft});
      text(o.reference.replace(/^MAG-/,''),cols[0],y-15,9.5,bold);text(when(o.created_at),cols[0],y-27,8,reg,grey);name.forEach((t,i)=>text(t,cols[1],y-15-i*12,9.5,bold));text(phoneLocal(o.phone),cols[2],y-15,9.5);place.forEach((t,i)=>text(t,cols[3],y-15-i*12,9.5));
      goods.forEach((t,i)=>text(t,cols[1],y-mid-1-i*11,8.5,reg,teal));right(ksh(o.total),cols[4],y-15,9.5,bold);right(label(orderStatuses,o.status),cols[5],y-15,9,bold,tones[o.status]??grey);right(label(paymentStatuses,o.payment_status),cols[5],y-27,8,reg,grey);y-=h;rule(y)});
  }

  for(const o of orders){
    const next=()=>head('ORDER',o.reference);next();
    text('Ordered on '+when(o.created_at),M,y-27,10.5,reg,grey);const a=label(orderStatuses,o.status),b=label(paymentStatuses,o.payment_status);const pw=bold.widthOfTextAtSize(a+b,9.5)+47;pill(b,pill(a,R-pw,y-32,o.status),y-32,o.payment_status);y-=50;
    // Customer and delivery, side by side
    const half=(R-M-14)/2;const left=[...wrap(o.customer_name||'No name',bold,14,half-28,2)],addr=wrap(placeOf(o),bold,14,half-28,4);const email=safe(o.email);const ch=Math.max(40+left.length*17+18+(email?15:0),40+addr.length*17+18);
    [M,M+half+14].forEach(x=>round(x,y-ch,half,ch,10,soft));text('CUSTOMER',M+14,y-20,8.5,bold,bright);text(o.delivery_method==='pickup'?'PICKUP':'DELIVER TO',M+half+28,y-20,8.5,bold,bright);
    let yy=y-38;for(const t of left){text(t,M+14,yy,14,bold);yy-=17}text(phoneLocal(o.phone)||'No phone number',M+14,yy,12.5);if(email){yy-=15;text(wrap(email,reg,10,half-28,1)[0]??'',M+14,yy,10,reg,grey)}
    yy=y-38;for(const t of addr){text(t,M+half+28,yy,14,bold);yy-=17}y-=ch+20;
    // Products
    const th=()=>{page.drawRectangle({x:M,y:y-24,width:R-M,height:24,color:teal});text('Product',M+12,y-16,10,bold,white);right('Qty',R-190,y-16,10,bold,white);right('Price each',R-96,y-16,10,bold,white);right('Amount',R-12,y-16,10,bold,white);y-=24};th();
    if(!o.items.length){text('No products are recorded on this order.',M+12,y-22,10.5,reg,grey);y-=36;rule(y)}
    for(const it of o.items){const img=it.photo?photos.get(it.photo):undefined;const x=M+(img?66:12);const name=wrap(it.product_name||'Product',bold,11,R-222-x,4);const h=Math.max(img?62:34,20+name.length*14);
      if(y-h<70){next();y-=18;th()}
      if(img){const k=Math.min(46/img.width,46/img.height);page.drawImage(img,{x:M+10+(46-img.width*k)/2,y:y-h/2-img.height*k/2,width:img.width*k,height:img.height*k})}
      const t0=y-h/2+(name.length*14)/2-11;name.forEach((t,i)=>text(t,x,t0-i*14,11,bold));const my=y-h/2-4;right(String(it.quantity),R-190,my,11);right(ksh(it.unit_price),R-96,my,11);right(ksh(it.unit_price*it.quantity),R-12,my,11,bold);y-=h;rule(y)}
    // Total
    if(y<250){next();y-=10}
    const sum=orderTotal(o.items),off=Number(o.discount_total)||0;y-=22;if(off>0){right('Products',R-110,y,10.5,reg,grey);right(ksh(sum),R-12,y);y-=16;right('Discount',R-110,y,10.5,reg,grey);right('- '+ksh(off),R-12,y);y-=26}
    round(R-240,y-26,240,40,8,teal);text(o.payment_status==='paid'?'TOTAL PAID':'TOTAL TO PAY',R-226,y-11,10.5,bold,white);right(ksh(o.total),R-14,y-13,17,bold,white);
    if(o.delivery_method!=='pickup')text('The delivery fee is not included here.',M,y-10,9.5,reg,grey);y-=54;
    const notes=printedNotes(o.notes);if(notes){text('NOTES',M,y,8.5,bold,bright);y-=15;for(const t of wrap(notes,reg,10.5,R-M,Math.max(1,Math.floor((y-170)/14)))){text(t,M,y);y-=14}}
    // Signed when the customer gets the goods
    const sy=112;['Received by','Signature','Date'].forEach((t,i)=>{const w=(R-M-40)/3,x=M+i*(w+20);page.drawLine({start:{x,y:sy},end:{x:x+w,y:sy},thickness:.8,color:grey});text(t,x,sy-13,9,reg,grey)});
  }
  const pages=pdf.getPages();pages.forEach((p,i)=>{page=p;rule(58);text('Magies Power Tools & Machines, Shop 1, Spiral Heights Towers, River Road, Nairobi',M,43,8.5,reg,grey);text('Call or WhatsApp 0728 901 605   |   www.magiespowertoolsandmachines.co.ke',M,31,8.5,reg,grey);right('Page '+(i+1)+' of '+pages.length,R,37,8.5,bold,grey)});
  return pdf.save();
}

// Shop photos are WebP, which a PDF cannot hold, so each one is redrawn as a small JPEG.
async function jpeg(src:string){const r=await fetch(src);if(!r.ok)throw Error('photo');const b=await createImageBitmap(await r.blob());const k=Math.min(1,220/Math.max(b.width,b.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));const g=c.getContext('2d')!;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);b.close();
  const out=await new Promise<Blob|null>(ok=>c.toBlob(ok,'image/jpeg',.85));if(!out)throw Error('photo');return new Uint8Array(await out.arrayBuffer())}
type Got=Omit<PdfOrder,'items'>&{id:string;items:(PdfItem&{product:{image_url:string|null}|null})[]};
/** Loads the orders, makes the PDF and saves it. Returns how many orders are inside. */
export async function downloadOrders(ids:string[]){
  if(!db)throw Error('Sign in again to download orders.');const got:Got[]=[];
  for(let i=0;i<ids.length;i+=80){const {data,error}=await db.from('orders').select('id,reference,customer_name,phone,email,delivery_method,delivery_area,delivery_address,notes,status,payment_status,total,discount_total,created_at,items:order_items(product_name,quantity,unit_price,list_price,product:products(image_url))').in('id',ids.slice(i,i+80));if(error)throw Error(error.message);got.push(...(data??[]) as unknown as Got[])}
  if(!got.length)throw Error('These orders could not be found. Refresh the page and try again.');
  got.sort((a,b)=>b.created_at.localeCompare(a.created_at));
  const orders:PdfOrder[]=got.map(o=>({...o,items:o.items.map(x=>({...x,unit_price:Number(x.unit_price),photo:x.product?.image_url||undefined}))}));
  const srcs=[...new Set(orders.flatMap(o=>o.items.map(x=>x.photo)).filter((x):x is string=>!!x&&x.startsWith('https://uqnwusplfgrziuhmvjwi.supabase.co/storage/')))];const photos=new Map<string,Uint8Array>();
  for(let i=0;i<srcs.length;i+=6)await Promise.all(srcs.slice(i,i+6).map(async s=>{try{photos.set(s,await jpeg(s))}catch{/* the order still prints without its photo */}}));
  const logo=await fetch('/brand/magies-logo.png').then(async r=>r.ok?new Uint8Array(await r.arrayBuffer()):undefined).catch(()=>undefined);
  const bytes=await buildOrdersPdf(orders,{logo,photos});const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));
  const a=document.createElement('a');a.href=url;a.download=orders.length===1?'Magies-order-'+orders[0].reference.replace(/[^\w-]/g,'')+'.pdf':'Magies-'+orders.length+'-orders-'+new Date(Date.now()+108e5).toISOString().slice(0,10)+'.pdf';document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),60000);return orders.length;
}
