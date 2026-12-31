import {saveLead} from '../../../../lib/checkout.mjs';
export const dynamic='force-dynamic';
// Details typed at checkout or on an /order/ page. The visitor never waits for this and never sees an error from it.
export async function POST(req:Request){
  const none=()=>new Response(null,{status:204});const site=req.headers.get('sec-fetch-site');if(site&&site!=='same-origin')return none();
  try{const raw=await req.text();if(raw.length>6000)return none();const b=JSON.parse(raw) as Record<string,unknown>;const s=(k:string,n:number)=>typeof b[k]==='string'?(b[k] as string).slice(0,n):'';
    const items=(Array.isArray(b.items)?b.items:[]).slice(0,30).map((x:{slug?:unknown;qty?:unknown})=>({slug:String(x?.slug??'').slice(0,120),qty:String(Math.max(1,Math.min(99,Math.floor(Number(x?.qty)||1))))})).filter(x=>/^[a-z0-9-]+$/.test(x.slug));
    await saveLead({key:s('key',36),page:s('page',40),option:s('option',20),name:s('name',80),phone:s('phone',20),email:s('email',120),delivery_method:s('delivery_method',12),area:s('area',120),address:s('address',300),notes:s('notes',500),from:s('from',60),items});
  }catch{/* the form itself still works */}
  return none();
}
