// Works out where a visit came from: ad click ids first, then campaign tags, then the referring site, then the app browser.
// Pure functions, safe in the browser and in tests.
const HOSTS=[
  [/(^|\.)(googleadservices|googlesyndication|doubleclick)\.(com|net)$/,'Google Ads','paid'],
  [/^(mail|accounts|docs|drive|meet)\.google\./,'Other website','referral'],
  [/^gemini\.google\.com$/,'AI assistant','referral'],
  [/^(maps|business)\.google\./,'Google Maps','organic'],
  [/(^|\.)google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/,'Google search','organic'],
  [/(^|\.)bing\.com$/,'Bing','organic'],[/(^|\.)duckduckgo\.com$/,'DuckDuckGo','organic'],[/(^|\.)yahoo\.[a-z.]+$/,'Yahoo','organic'],
  [/(^|\.)(instagram\.com)$|^com\.instagram\.android$/,'Instagram','social'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$|^com\.facebook\./,'Facebook','social'],
  [/(^|\.)tiktok\.com$|^com\.zhiliaoapp\.musically/,'TikTok','social'],
  [/(^|\.)(x\.com|twitter\.com|t\.co)$|^com\.twitter\.android$/,'X (Twitter)','social'],
  [/(^|\.)(youtube\.com|youtu\.be)$|^com\.google\.android\.youtube$/,'YouTube','social'],
  [/(^|\.)(whatsapp\.com|wa\.me)$|^com\.whatsapp/,'WhatsApp','social'],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/,'LinkedIn','social'],[/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/,'Pinterest','social'],
  [/(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|copilot\.microsoft\.com)$/,'AI assistant','referral']
];
const NAMES={google:'Google',googleads:'Google Ads',adwords:'Google Ads',facebook:'Facebook',fb:'Facebook',meta:'Facebook',instagram:'Instagram',ig:'Instagram',tiktok:'TikTok',x:'X (Twitter)',twitter:'X (Twitter)',youtube:'YouTube',whatsapp:'WhatsApp',wa:'WhatsApp',bing:'Bing',linkedin:'LinkedIn',email:'Email',newsletter:'Email',chatgpt:'AI assistant','chatgpt.com':'AI assistant'};
const ADS={Google:'Google Ads',Facebook:'Facebook Ads',Instagram:'Instagram Ads',TikTok:'TikTok Ads','X (Twitter)':'X Ads',Bing:'Microsoft Ads',YouTube:'Google Ads'};
const PAID=/^(cpc|ppc|paid|paidsocial|paid[-_ ]social|paid[-_ ]search|cpm|ads?|display|pmax|shopping[-_ ]ads?)$/i;
const tidy=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);

export function trafficSource({url='',referrer='',userAgent='',site=''}={}){
  let page;try{page=new URL(url)}catch{return {source:'Direct or unknown',medium:'none',campaign:'',ad:'',keyword:'',referrer:''}}
  const q=page.searchParams,ad=tidy(q.get('utm_content'),80),keyword=tidy(q.get('utm_term'),80);
  // Google Ads adds the campaign number by itself, so campaigns can be told apart even without tags.
  const google=/^\d{5,14}$/.exec(q.get('gad_campaignid')||''),campaign=tidy(q.get('utm_campaign'),80)||(google?'Google campaign '+google[0]:'');
  let host='';try{host=new URL(referrer).hostname.toLowerCase()}catch{}
  const own=site||page.hostname,bare=h=>h.replace(/^www\./,'');
  if(host&&bare(host)===bare(own))host='';
  const out=(source,medium)=>({source,medium,campaign,ad,keyword,referrer:tidy(host,120)});
  // Click ids that only paid ads add.
  if(['gclid','gbraid','wbraid','gad_source','gad_campaignid'].some(k=>q.has(k)))return out('Google Ads','paid');
  if(q.has('ttclid'))return out('TikTok Ads','paid');
  if(q.has('msclkid'))return out('Microsoft Ads','paid');
  if(q.has('twclid'))return out('X Ads','paid');
  const tag=tidy(q.get('utm_source'),60).toLowerCase(),medium=tidy(q.get('utm_medium'),40);
  if(tag){
    const name=NAMES[tag]||tidy(q.get('utm_source'),60),paid=PAID.test(medium);
    if(paid)return out(ADS[name]||name,'paid');
    return out(name==='Google'?'Google search':name,medium.toLowerCase()||'campaign');
  }
  if(q.has('srsltid'))return out('Google Shopping (free)','organic');
  if(/Instagram/i.test(userAgent)&&(q.has('fbclid')||!host))return out('Instagram','social');
  // Facebook adds fbclid to free posts and to ads alike, so an untagged link cannot be called an ad.
  if(q.has('fbclid')&&!/instagram/.test(host))return out('Facebook','social');
  if(host){for(const [re,name,m] of HOSTS)if(re.test(host))return name==='Other website'?out(host.replace(/^www\./,''),m):out(name,m);return out(host.replace(/^www\./,''),'referral')}
  if(/FBAN|FBAV|FB_IAB/.test(userAgent))return out('Facebook','social');
  if(/musical_ly|BytedanceWebview|TikTok/i.test(userAgent))return out('TikTok','social');
  return out('Direct or unknown','none');
}
/** True when the address itself says the visitor came from an ad or a tagged link, so a new visit should start. */
export function hasCampaign(url){try{const q=new URL(url).searchParams;return ['gclid','gbraid','wbraid','ttclid','msclkid','twclid','fbclid','utm_source','srsltid'].some(k=>q.has(k))}catch{return false}}
export function deviceKind(userAgent='',width=0){if(/iPad|Tablet|PlayBook|Silk/i.test(userAgent)||(/Android/i.test(userAgent)&&!/Mobile/i.test(userAgent)))return 'Tablet';if(/Mobi|iPhone|Android/i.test(userAgent)||(width>0&&width<600))return 'Phone';return 'Computer'}
/** Which phone or computer system. iPads that ask for the desktop site look like a Mac. */
export function systemOf(userAgent=''){if(/iPhone|iPod/.test(userAgent))return 'iPhone';if(/iPad/.test(userAgent))return 'iPad';if(/Android/i.test(userAgent))return 'Android';if(/Windows/i.test(userAgent))return 'Windows';if(/Macintosh|Mac OS/i.test(userAgent))return 'Mac';if(/CrOS|Linux|X11/.test(userAgent))return 'Linux';return 'Other'}
/** The browser or app the page was opened in. Pages opened inside Facebook, Instagram or TikTok are named after the app. */
export function browserOf(userAgent=''){const u=userAgent;if(/Instagram/i.test(u))return 'Inside Instagram';if(/FBAN|FBAV|FB_IAB/.test(u))return 'Inside Facebook';if(/musical_ly|BytedanceWebview|TikTok/i.test(u))return 'Inside TikTok';if(/OPR\/|Opera|OPiOS|OPT\//.test(u))return 'Opera';if(/SamsungBrowser/.test(u))return 'Samsung Internet';if(/Edg/.test(u))return 'Edge';if(/Firefox|FxiOS/.test(u))return 'Firefox';if(/CriOS|Chrome\//.test(u))return 'Chrome';if(/Safari\//.test(u))return 'Safari';return 'Other'}
