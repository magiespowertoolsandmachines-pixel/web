import {useCallback,useEffect,useRef,useState} from 'react';
import {db} from 'src/lib/supabase';
import {Card,CardTitle,CardDescription} from 'src/components/ui/card';
import {Button} from 'src/components/ui/button';
import {Input} from 'src/components/ui/input';
import {adTips,eventText,groupName,outcome,pageName,percent,rangeStart,stepRow,STEP_HEAD,toCsv,trackedLink,visitRow,VISIT_HEAD,type Group,type JourneyEvent,type Report,type Step,type Visit} from './lib/visitor-journeys.mjs';
// Where visitors came from, what they did, and which of them contacted the shop. Anonymous: visitors have a number, not a name.
const SIZE=25,RANGES:[number,string][]=[[1,'Today'],[7,'Last 7 days'],[30,'Last 30 days'],[90,'Last 90 days'],[181,'Everything']];
const time=(v:string)=>new Date(v).toLocaleString('en-GB',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const clock=(v:string)=>new Date(v).toLocaleTimeString('en-GB',{timeZone:'Africa/Nairobi',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const sum=(rows:Group[],k:Exclude<keyof Group,'val'>)=>rows.reduce((n,r)=>n+r[k],0);
const missing=(m:string)=>/visit_report|visits|schema cache|does not exist/i.test(m);

function Journey({visit}:{visit:Visit}){
  const [visits,setVisits]=useState<Visit[]>([]),[events,setEvents]=useState<JourneyEvent[]>([]),[state,setState]=useState('Loading journey…');
  useEffect(()=>{let live=true;void(async()=>{if(!db)return;
    const v=await db.from('visits').select('*').eq('visitor_id',visit.visitor_id).order('started_at',{ascending:false}).limit(20);
    if(v.error){if(live)setState(v.error.message);return}
    const list=((v.data??[]) as Visit[]).reverse();
    const e=await db.from('visit_events').select('*').in('visit_id',list.map(x=>x.id)).order('id').limit(1000);
    if(!live)return;if(e.error){setState(e.error.message);return}
    setVisits(list);setEvents((e.data??[]) as JourneyEvent[]);setState('')})();return()=>{live=false}},[visit.visitor_id]);
  if(state)return <p className="vj-note" role="status">{state}</p>;
  return <div className="vj-journey">{visits.map((v,i)=><section key={v.id}><h3>{visits.length>1?`Visit ${i+1}: `:''}{v.source}{v.campaign?`, campaign “${v.campaign}”`:''}</h3><p>{time(v.started_at)}{v.county?` · ${v.county==='Outside Kenya'?v.county:v.county+' (approximate)'}`:''}{v.system?` · ${v.system}`:''}{v.browser?`, ${v.browser}`:''}{v.keyword?` · keyword “${v.keyword}”`:''}{v.ad?` · ad “${v.ad}”`:''}{v.referrer?` · from ${v.referrer}`:''}</p><ol>{events.filter(e=>e.visit_id===v.id).map(e=><li key={e.id} className={e.kind==='page'?'':'is-action'}><time dateTime={e.at}>{clock(e.at)}</time><span>{eventText(e)}</span></li>)}</ol></section>)}</div>;
}

const PLATFORMS:[string,string][]=[['facebook|paid','Facebook ad'],['instagram|paid','Instagram ad'],['tiktok|paid','TikTok ad'],['twitter|paid','X (Twitter) ad'],['facebook|post','Facebook post'],['instagram|post','Instagram post or bio'],['tiktok|post','TikTok post or bio'],['twitter|post','X (Twitter) post'],['whatsapp|status','WhatsApp status or group']];
function save(name:string,data:string){const url=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000)}
// Reads everything in the period, 1,000 records at a time, starting each batch after the last record received.
async function allVisits(from:string,tell:(n:number)=>void){const out:Visit[]=[];let last='';for(;;){let q=db!.from('visits').select('*').gte('started_at',from).order('id').limit(1000);if(last)q=q.gt('id',last);const r=await q;if(r.error)throw r.error;const rows=(r.data??[]) as Visit[];out.push(...rows);tell(out.length);if(rows.length<1000)return out.sort((a,b)=>a.started_at<b.started_at?-1:1);last=rows[rows.length-1]!.id}}
async function allSteps(from:string,tell:(n:number)=>void){const out:Step[]=[];let last=0;for(;;){const r=await db!.from('visit_events').select('id,visit_id,at,kind,path,label,visits!inner(visitor_id,source,campaign,county,system,started_at)').gte('visits.started_at',from).gt('id',last).order('id').limit(1000);if(r.error)throw r.error;const rows=(r.data??[]) as unknown as Step[];out.push(...rows);tell(out.length);if(rows.length<1000)return out;last=rows[rows.length-1]!.id}}

function Table({dim,name,rows,limit=10}:{dim:string;name:string;rows?:Group[];limit?:number}){
  const [all,setAll]=useState(false);if(!rows?.length)return null;const list=all?rows:rows.slice(0,limit);
  return <div className="vj-scroll"><table><thead><tr><th>{name}</th><th>Visits</th><th>WhatsApp</th><th>Calls</th><th>Rate</th><th>Orders</th></tr></thead><tbody>{list.map(r=><tr key={r.val}><td>{groupName(dim,r.val)}</td><td>{r.visits}</td><td>{r.whatsapp}</td><td>{r.calls}</td><td>{percent(r.contacts,r.visits)}</td><td>{r.orders}</td></tr>)}</tbody></table>{rows.length>limit&&<button type="button" className="vj-more" onClick={()=>setAll(!all)}>{all?'Show fewer':`Show all ${rows.length}`}</button>}</div>;
}
function LinkMaker(){
  const [page,setPage]=useState('https://www.magiespowertoolsandmachines.co.ke/'),[on,setOn]=useState(PLATFORMS[0]![0]),[name,setName]=useState(''),[ad,setAd]=useState(''),[said,setSaid]=useState('');const link=trackedLink(page,on,name,ad);
  return <Card><CardTitle>Make a link for an ad or post</CardTitle><CardDescription>Use this link in the ad, and its visits appear here under the right name. Google Ads links do not need it.</CardDescription>
    <div className="vj-form"><label>Page to open<Input value={page} onChange={e=>{setPage(e.target.value);setSaid('')}}/></label><label>Where you will use it<select value={on} onChange={e=>{setOn(e.target.value);setSaid('')}}>{PLATFORMS.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Campaign name<Input value={name} placeholder="January drills offer" onChange={e=>{setName(e.target.value);setSaid('')}}/></label><label>Ad or photo name (optional)<Input value={ad} placeholder="Drill photo 1" onChange={e=>{setAd(e.target.value);setSaid('')}}/></label></div>
    {link?<div className="vj-link"><code>{link}</code><Button type="button" onClick={()=>void navigator.clipboard.writeText(link).then(()=>setSaid('Copied'),()=>setSaid('Select the link and copy it'))}>Copy link</Button><span role="status">{said}</span></div>:<p className="vj-note">Type a campaign name to get the link.</p>}</Card>;
}

export function VisitorJourneys(){
  const [days,setDays]=useState(7),[report,setReport]=useState<Report|null>(null),[rows,setRows]=useState<Visit[]>([]),[total,setTotal]=useState(0);
  const [source,setSource]=useState(''),[county,setCounty]=useState(''),[system,setSystem]=useState(''),[only,setOnly]=useState(''),[page,setPage]=useState(0),[openId,setOpenId]=useState(''),[err,setErr]=useState(''),[busy,setBusy]=useState(true),[saving,setSaving]=useState('');const run=useRef(0);
  const load=useCallback(async()=>{if(!db)return;const mine=++run.current;setBusy(true);setErr('');const from=rangeStart(days);
    let list=db.from('visits').select('*',{count:'exact'}).gte('started_at',from).order('started_at',{ascending:false}).range(page*SIZE,page*SIZE+SIZE-1);
    if(source)list=list.eq('source',source);if(county)list=list.eq('county',county==='Unknown'?'':county);if(system)list=list.eq('system',system);
    if(only==='contact')list=list.or('whatsapp.gt.0,calls.gt.0');if(only==='whatsapp')list=list.gt('whatsapp',0);if(only==='call')list=list.gt('calls',0);if(only==='cart')list=list.gt('carts',0);if(only==='order')list=list.or('ordered.is.true,paid.is.true');
    const [a,b]=await Promise.all([db.rpc('visit_report',{p_from:from,p_source:source}),list]);if(mine!==run.current)return;
    const e=a.error||b.error;if(e)setErr(e.message);else{setReport(a.data as Report);setRows((b.data??[]) as Visit[]);setTotal(b.count??0)}setBusy(false)},[days,source,county,system,only,page]);
  useEffect(()=>{void load()},[load]);
  const change=(f:()=>void)=>{f();setPage(0);setOpenId('')};
  const download=async(what:'visits'|'steps')=>{if(!db)return;const from=rangeStart(days),day=new Date(Date.now()+3*3600000).toISOString().slice(0,10),tell=(n:number)=>setSaving(`Reading ${n.toLocaleString('en-KE')} records…`);setSaving('Reading records…');
    try{if(what==='visits'){const r=await allVisits(from,tell);save(`magies-visits-${day}.csv`,toCsv(VISIT_HEAD,r.map(visitRow)));setSaving(`Downloaded ${r.length.toLocaleString('en-KE')} visits.`)}else{const r=await allSteps(from,tell);save(`magies-visit-steps-${day}.csv`,toCsv(STEP_HEAD,r.map(stepRow)));setSaving(`Downloaded ${r.length.toLocaleString('en-KE')} steps.`)}}
    catch(e){setSaving('Download failed: '+((e as {message?:string}).message||'try again'))}};
  const s=report?.sources??[],g=report?.groups??{},top=Math.max(1,...s.map(x=>x.visits)),visits=sum(s,'visits'),contacts=sum(s,'contacts'),pages=Math.max(1,Math.ceil(total/SIZE)),from=source?`Only ${source} visitors.`:'All sources.';
  const cards:[string,string|number,string][]=[['Visits',visits,'all sources'],['Contacted you',contacts,`${percent(contacts,visits)} of visits`],['Tapped WhatsApp',sum(s,'whatsapp'),'visits'],['Tapped Call',sum(s,'calls'),'visits'],['Added to cart',sum(s,'carts'),'visits'],['Ordered',sum(s,'orders'),'paid online or sent to WhatsApp']];
  return <div className="vj">
    <div className="vj-bar"><div role="group" aria-label="Period">{RANGES.map(([d,l])=><button key={d} type="button" aria-pressed={days===d} onClick={()=>change(()=>setDays(d))}>{l}</button>)}</div><Button type="button" disabled={busy} onClick={()=>void load()}>{busy?'Loading…':'Refresh'}</Button></div>
    {err&&<Card role="alert"><CardTitle>{missing(err)?'One step left':'Could not load visitors'}</CardTitle><CardDescription>{missing(err)?'Run the file visitor-journeys-2026-12-28.sql in the Supabase SQL Editor, then press Refresh.':err}</CardDescription></Card>}
    {!err&&report&&<>
      <div className="vj-cards">{cards.map(([l,v,n])=><Card key={l}><span>{l}</span><strong>{typeof v==='number'?v.toLocaleString('en-KE'):v}</strong><small>{n}</small></Card>)}</div>
      <Card><CardTitle>Advice for your ads</CardTitle><ul className="vj-tips">{adTips(report).map(t=><li key={t}>{t}</li>)}</ul></Card>
      <Card><CardTitle>Where visitors came from</CardTitle><CardDescription>Choose a source to see only its visitors in everything below.</CardDescription>
        {s.length?<div className="vj-scroll"><table><thead><tr><th>Source</th><th>Visits</th><th>WhatsApp</th><th>Calls</th><th>Contact rate</th><th>Cart</th><th>Orders</th></tr></thead><tbody>{s.map(x=><tr key={x.val} className={source===x.val?'is-on':''}><td><button type="button" aria-pressed={source===x.val} onClick={()=>change(()=>setSource(source===x.val?'':x.val))}>{x.val}</button><i style={{width:x.visits/top*100+'%'}}/></td><td>{x.visits}</td><td>{x.whatsapp}</td><td>{x.calls}</td><td>{percent(x.contacts,x.visits)}</td><td>{x.carts}</td><td>{x.orders}</td></tr>)}</tbody></table></div>:<p className="vj-note">No visits recorded in this period yet.</p>}</Card>
      <div className="vj-two">
        <Card><CardTitle>Counties</CardTitle><CardDescription>{from} Approximate: mobile data often shows Nairobi for people elsewhere.</CardDescription><Table dim="county" name="County" rows={g.county}/><p className="vj-note"><a href="https://db-ip.com" target="_blank" rel="noopener noreferrer">IP Geolocation by DB-IP</a></p></Card>
        <Card><CardTitle>Android, iPhone and computers</CardTitle><CardDescription>{from}</CardDescription><Table dim="system" name="Phone or computer" rows={g.system}/><Table dim="browser" name="Browser or app" rows={g.browser} limit={6}/></Card>
        <Card><CardTitle>Best hours</CardTitle><CardDescription>{from} Nairobi time, most contacts first.</CardDescription><Table dim="hour" name="Hour" rows={g.hour} limit={6}/></Card>
        <Card><CardTitle>Best days</CardTitle><CardDescription>{from}</CardDescription><Table dim="day" name="Day" rows={g.day}/><Table dim="visitor" name="Visitor" rows={g.visitor}/></Card>
        <Card><CardTitle>Campaigns, ads and keywords</CardTitle><CardDescription>{from}</CardDescription>{g.campaign||g.ad||g.keyword?<><Table dim="campaign" name="Campaign" rows={g.campaign}/><Table dim="ad" name="Ad" rows={g.ad}/><Table dim="keyword" name="Keyword" rows={g.keyword}/></>:<p className="vj-note">None yet. Use the link maker below for Facebook, Instagram and TikTok.</p>}</Card>
        <Card><CardTitle>First pages people open</CardTitle><CardDescription>{from}</CardDescription><Table dim="landing" name="Page" rows={g.landing}/></Card>
      </div>
      <Card><CardTitle>Products people contacted you about</CardTitle><CardDescription>{from}</CardDescription>{report.products.length?<ul className="vj-products">{report.products.map(p=><li key={p.val}><span>{p.val.replace(/^./,c=>c.toUpperCase())}</span><b>{p.contacts}</b></li>)}</ul>:<p className="vj-note">No product contacts yet.</p>}</Card>
      <LinkMaker/>
      <Card><CardTitle>Download as CSV</CardTitle><CardDescription>Covers {(RANGES.find(r=>r[0]===days)?.[1]??'').toLowerCase()}, all sources. Opens in Excel or Google Sheets.</CardDescription><div className="vj-link"><Button type="button" disabled={/…$/.test(saving)} onClick={()=>void download('visits')}>Download visits</Button><Button type="button" disabled={/…$/.test(saving)} onClick={()=>void download('steps')}>Download every step</Button><span role="status">{saving}</span></div></Card>
      <Card><div className="vj-head"><div><CardTitle>Visitor journeys</CardTitle><CardDescription>{total.toLocaleString('en-KE')} {total===1?'visit':'visits'}{source?` from ${source}`:''}. Open one to see every step.</CardDescription></div>
        <div className="vj-filters"><select aria-label="Result" value={only} onChange={e=>change(()=>setOnly(e.target.value))}><option value="">All visits</option><option value="contact">Contacted you</option><option value="whatsapp">Tapped WhatsApp</option><option value="call">Tapped Call</option><option value="cart">Added to cart</option><option value="order">Ordered</option></select>
        <select aria-label="County" value={county} onChange={e=>change(()=>setCounty(e.target.value))}><option value="">All counties</option>{[...new Set([county,...(g.county??[]).map(r=>r.val)])].filter(Boolean).sort().map(c=><option key={c}>{c}</option>)}</select>
        <select aria-label="Phone or computer" value={system} onChange={e=>change(()=>setSystem(e.target.value))}><option value="">All phones and computers</option>{['Android','iPhone','iPad','Windows','Mac','Linux','Other'].map(c=><option key={c}>{c}</option>)}</select></div></div>
        {rows.length?<ul className="vj-list">{rows.map(v=>{const on=openId===v.id,o=outcome(v);return <li key={v.id}><button type="button" aria-expanded={on} onClick={()=>setOpenId(on?'':v.id)}><span><strong>Visitor {v.visitor_id.slice(0,6).toUpperCase()}</strong><small>{time(v.started_at)}</small></span><span>{v.source}<small>First page: {pageName(v.landing_path)}</small></span><span>{v.county||'County unknown'}<small>{v.system}, {v.pages} {v.pages===1?'page':'pages'}</small></span><em className={o==='Only looked'?'':'is-good'}>{o}</em></button>{on&&<Journey visit={v}/>}</li>})}</ul>:<p className="vj-note">No visits match.</p>}
        {pages>1&&<div className="vj-pager"><Button type="button" disabled={page===0||busy} onClick={()=>{setPage(page-1);setOpenId('')}}>Previous</Button><span>Page {page+1} of {pages}</span><Button type="button" disabled={page+1>=pages||busy} onClick={()=>{setPage(page+1);setOpenId('')}}>Next</Button></div>}</Card>
      <p className="vj-note">A WhatsApp or call tap means the button was pressed, not that a message was sent or a sale was made. People who block tracking are not counted. Records are kept for 180 days.</p>
    </>}</div>;
}
