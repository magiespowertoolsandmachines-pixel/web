import {visitorCounty} from '../../../lib/kenya-county.mjs';
import {cleanEvent,isBot,recordVisit} from '../../../lib/visit-tracking.mjs';
export const dynamic='force-dynamic';
// Receives visitor journey events from this site only. It always answers 204, so tracking can never disturb a shopper.
let warned=0;
export async function POST(req:Request){
  const done=()=>new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  const from=req.headers.get('sec-fetch-site');
  if((from&&from!=='same-origin')||isBot(req.headers.get('user-agent')))return done();
  try{const raw=await req.text();if(raw.length>3000)return done();const event=cleanEvent(JSON.parse(raw),{userAgent:req.headers.get('user-agent')??'',county:visitorCounty(req.headers)});if(event)await recordVisit(event)}
  catch(e){if(Date.now()-warned>600000){warned=Date.now();console.error('[visit]',e instanceof Error?e.message:'failed')}}
  return done();
}
