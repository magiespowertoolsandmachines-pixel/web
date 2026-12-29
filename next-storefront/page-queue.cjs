// Loaded before the server starts (see the Dockerfile). Only a few pages are built at the same moment; the others wait their
// turn for a fraction of a second. Without this, a burst of visitors or a search engine crawl fills the memory and the host restarts the site.
const http=require('node:http');
const LIMIT=Math.max(1,Number(process.env.PAGE_LIMIT)||3),MAX_WAIT=15000,MAX_HOLD=20000,REFRESH=400;
// Files, photos, payments and the staff area never wait.
const SKIP=/^\/(?:_next\/|photos\/|brand\/|catalogue\/|downloads\/|payments\/|api\/|admin|icon\.png|favicon|robots\.txt)/;
let busy=0;const waiting=[];
function next(){while(busy<LIMIT&&waiting.length)waiting.shift()()}
/** Calls run(release) when there is room. The place is always given back, even when a page never finishes. */
function takeTurn(run,gone){
  let done=false,started=false,hold;
  const release=()=>{if(done)return;done=true;clearTimeout(hold);if(started){busy--;next()}};
  const start=()=>{if(started||done)return;started=true;clearTimeout(wait);busy++;hold=setTimeout(release,MAX_HOLD);hold.unref();run(release)};
  // Nobody waits longer than this, even when it is very busy.
  const wait=setTimeout(start,MAX_WAIT);wait.unref();
  gone?.(()=>{clearTimeout(wait);if(!started){const i=waiting.indexOf(start);if(i>=0)waiting.splice(i,1)}release()});
  if(busy<LIMIT&&!waiting.length)start();else waiting.push(start);
}
const emit=http.Server.prototype.emit;
http.Server.prototype.emit=function(event,req,res){
  if(event!=='request'||(req.method!=='GET'&&req.method!=='HEAD')||SKIP.test(req.url||''))return emit.apply(this,arguments);
  takeTurn(release=>{const end=res.end;res.end=function(){try{return end.apply(this,arguments)}finally{
    // An older copy was sent and the page is now rebuilt behind the scenes, so its place is kept a little longer.
    if(res.getHeader('x-nextjs-cache')==='STALE')setTimeout(release,REFRESH);else setImmediate(release)}};emit.call(this,event,req,res)},left=>res.once('close',()=>{if(!res.writableEnded)left()}));
  return true;
};
module.exports={takeTurn,LIMIT,state:()=>({busy,waiting:waiting.length})};
