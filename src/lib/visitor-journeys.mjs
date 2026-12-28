// Plain wording for visitor journeys in the admin.
const KIND={page:'Opened',whatsapp:'Tapped WhatsApp',call:'Tapped Call',email:'Tapped Email',directions:'Opened Google Maps',cart:'Added to cart',checkout:'Reached checkout',order_whatsapp:'Placed an order to finish on WhatsApp',paid:'Paid online'};
const PAGES={'/':'Home page','/shop':'Shop','/checkout':'Checkout','/contact':'Contact page','/hot-deals':'Hot deals','/todays-deals':"Today's deals",'/new-arrivals':'New arrivals','/search':'Search'};
const words=s=>s.replace(/-/g,' ').replace(/^./,c=>c.toUpperCase());
export function pageName(path){const p=String(path||'/').replace(/\/+$/,'')||'/';if(PAGES[p])return PAGES[p];const parts=p.split('/').filter(Boolean),last=words(parts.at(-1)||'');if(parts[0]==='product')return last;if(parts[0]==='product-category')return 'Category: '+last;if(parts[0]==='brands'&&parts[1])return 'Brand: '+last;if(parts[0]==='blog'&&parts[1])return 'Blog: '+last;return last}
export function eventText(e){const name=KIND[e.kind]||e.kind;if(e.kind==='page')return name+' '+pageName(e.path);if(['checkout','order_whatsapp','paid'].includes(e.kind))return name;return name+(e.label?' for '+words(e.label):' on '+pageName(e.path))}
export function outcome(v){if(v.paid)return 'Paid online';if(v.ordered)return 'Ordered on WhatsApp';if(v.whatsapp>0&&v.calls>0)return 'WhatsApp and call';if(v.whatsapp>0)return 'WhatsApp';if(v.calls>0)return 'Call';if(v.checkout)return 'Reached checkout';if(v.carts>0)return 'Added to cart';return 'Only looked'}
export function rangeStart(days,now=Date.now()){const eat=3*3600000,midnight=Math.floor((now+eat)/86400000)*86400000-eat;return new Date(midnight-(days-1)*86400000).toISOString()}
export function percent(part,whole){return whole?Math.round(part/whole*1000)/10+'%':'0%'}

const DAYS=['','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export function hourName(h){const n=Number(h),f=x=>`${x%12||12}${x<12?'am':'pm'}`;return `${f(n)} to ${f((n+1)%24)}`}
export function groupName(dim,val){return dim==='landing'?pageName(val):dim==='hour'?hourName(val):dim==='day'?DAYS[Number(val)]||val:val}
const rate=r=>r.visits?r.contacts/r.visits:0;
const best=(rows,min)=>rows.filter(r=>r.visits>=min&&r.contacts>=3).sort((a,b)=>rate(b)-rate(a))[0];
/** Advice for ads. Each line needs enough visits behind it; with little data it says so instead of guessing. */
export function adTips(report){
  const s=report.sources,g=report.groups,visits=s.reduce((n,r)=>n+r.visits,0),contacts=s.reduce((n,r)=>n+r.contacts,0),all=visits?contacts/visits:0,tips=[];
  if(visits<100)return [`Only ${visits} ${visits===1?'visit':'visits'} so far. Advice appears after 100 visits, because smaller numbers can mislead you.`];
  const top=best(s,30);if(top&&rate(top)>all*1.2)tips.push(`${top.val} brings your best visitors: ${percent(top.contacts,top.visits)} contact you, against ${percent(contacts,visits)} overall. Consider moving more budget or effort there.`);
  for(const r of s.filter(r=>/ Ads$/.test(r.val)&&r.visits>=50&&rate(r)<all*0.5).slice(0,2))tips.push(`${r.val} sent ${r.visits} visits but only ${r.contacts} contacted you. Check its search terms, audience and landing page before spending more.`);
  const weak=(g.landing??[]).filter(r=>r.visits>=40&&r.contacts===0).sort((a,b)=>b.visits-a.visits)[0];if(weak)tips.push(`${pageName(weak.val)} was the first page for ${weak.visits} visits and nobody contacted you. Check its price, stock and photos, or send ads to another page.`);
  const county=best((g.county??[]).filter(r=>!['Unknown','Outside Kenya','Nairobi'].includes(r.val)),20);if(county&&rate(county)>all*1.2)tips.push(`Visitors who appear to be in ${county.val} contact you more than average (${percent(county.contacts,county.visits)}). Try a small separate ad for that area.`);
  const away=(g.county??[]).find(r=>r.val==='Outside Kenya');if(away&&away.visits>=visits*0.1)tips.push(`${percent(away.visits,visits)} of visits come from outside Kenya. In Google Ads, set locations to people in Kenya, not people interested in it.`);
  const hours=[...(g.hour??[])].filter(r=>r.contacts>=5).sort((a,b)=>b.contacts-a.contacts).slice(0,3);if(hours.length===3)tips.push(`Most contacts come at ${hours.map(h=>hourName(h.val)).join(', ')}. Have someone ready to answer WhatsApp and calls then.`);
  const phones=(g.system??[]).filter(r=>['Android','iPhone'].includes(r.val)&&r.visits>=30).sort((a,b)=>rate(b)-rate(a));if(phones.length===2&&rate(phones[0])>rate(phones[1])*1.5&&phones[0].contacts>=5)tips.push(`${phones[0].val} users contact you more often than ${phones[1].val} users (${percent(phones[0].contacts,phones[0].visits)} against ${percent(phones[1].contacts,phones[1].visits)}).`);
  return tips.length?tips:['No source, page or county stands out yet. Keep the ads running and check again next week.'];
}
/** A link whose clicks show up here under the right advert. */
export function trackedLink(page,platform,campaign,ad=''){
  let u;try{u=new URL(page.trim())}catch{return ''}if(!/^https?:$/.test(u.protocol)||!campaign.trim())return '';
  const slug=x=>x.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),[source,medium]=platform.split('|');
  u.searchParams.set('utm_source',source);u.searchParams.set('utm_medium',medium);u.searchParams.set('utm_campaign',slug(campaign));if(slug(ad))u.searchParams.set('utm_content',slug(ad));return u.href;
}
/** CSV for Excel. Text that Excel could run as a formula gets a leading apostrophe. */
export function toCsv(head,rows){const cell=v=>{let s=v===null||v===undefined?'':v===true?'Yes':v===false?'No':String(v);if(/^[=+\-@\t\r]/.test(s)&&typeof v!=='number')s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};return '\ufeff'+[head,...rows].map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n'}
const eat=v=>new Date(new Date(v).getTime()+3*3600000).toISOString();
export const VISIT_HEAD=['Date','Time (Nairobi)','Visitor','Visit','Source','Type','Campaign','Ad','Keyword','Came from website','County (approximate)','Phone or computer','Browser or app','Device','Returning visitor','First page','Pages opened','WhatsApp taps','Call taps','Cart adds','Reached checkout','Ordered on WhatsApp','Paid online','Result'];
export const visitRow=v=>[eat(v.started_at).slice(0,10),eat(v.started_at).slice(11,19),v.visitor_id,v.id,v.source,v.medium,v.campaign,v.ad,v.keyword,v.referrer,v.county,v.system,v.browser,v.device,v.returning_visitor,v.landing_path,v.pages,v.whatsapp,v.calls,v.carts,v.checkout,v.ordered,v.paid,outcome(v)];
export const STEP_HEAD=['Date','Time (Nairobi)','Visitor','Visit','Source','Campaign','County (approximate)','Phone or computer','What happened','Page','Product'];
export const stepRow=e=>{const v=e.visits||{};return [eat(e.at).slice(0,10),eat(e.at).slice(11,19),v.visitor_id,e.visit_id,v.source,v.campaign,v.county,v.system,eventText(e),e.path,e.label]};
