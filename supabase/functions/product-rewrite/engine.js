// Magies product page writer. Turns a raw catalogue record into a clean, original product page
// (name/H1, SEO title, meta description, short summary, Markdown description, specs, alt text, model)
// using ONLY facts found in the record. Shared by the Supabase edge function and local tests.

const COMMON = new Set(['saw','set','kit','box','cut','off','air','gun','bit','bits','new','pro','hot','for','and','the','big','top','dry','wet','oil','gas','car','bag','cap','pin','nut','jet','max','mop','tub','with','pump','tool','tools','disc','drill']);
const SMALL = new Set(['and','with','for','of','in','on','to','the','a','or','by','per','x']);
const ACRONYM = new Set(['TIG','MIG','MMA','SDS','HVLP','DC','AC','PPR','PVC','TCT','LED','LCD','USB','BMC','ABS','HSS','UPS','CO2','LPG','PSI','RPM','HP','KVA','KW','DIY','OHV','TCI','SDS-PLUS','SDS-MAX','II','III','IV','4D','3D','2D','AVR','ATS','CNC','UV','MPPT','PWM','AGM','LiFePO4','N/A']);
const UNIT = { w:'W', watt:'W', watts:'W', v:'V', volt:'V', volts:'V', mm:'mm', cm:'cm', m:'m', l:'L', ltr:'L', ltrs:'L', litre:'L', litres:'L', liters:'L', kg:'kg', kgs:'kg', g:'g', hp:'HP', pcs:'pcs', pc:'pc', ah:'Ah', a:'A', amp:'A', amps:'A', psi:'PSI', rpm:'rpm', kw:'kW', kva:'kVA', t:'T', bar:'bar', cc:'cc', in:'in', inch:'inch', mah:'mAh', hz:'Hz', ft:'ft', ml:'ml', watts:'W' };

const BOILERPLATE = [
  /ingco tools are devoted/i, /ingco believes/i, /whole ingco team/i, /all the ingco team/i, /finding partners overseas/i,
  /rather than making much advertisement/i, /make the world in your hands/i, /gz industrial/i, /\bnigeria\b/i,
  /distributor and supplier of/i, /there was never a better solution/i, /owner-supplied/i, /magies also stocks/i,
  /costs ksh/i, /order the .* on whatsapp/i, /how do i buy/i, /compare the specifications above/i, /price in kenya/i,
  /@\s*\d/, /\bksh\b/i, /\/-\s*$/, /^\s*(reviews?|there are no reviews)/i, /be the first to review/i,
  /click here/i, /add to cart/i, /\bwww\.|https?:\/\//i, /shop now/i, /free shipping/i, /\bjumia\b|\bjiji\b|\bkilimall\b|\bamazon\b/i
];
const HEADING_SKIP = /^(product details?|key features?|features?( of this product)?|specifications?|product specification|technical (data|specifications?)|what'?’?s in the box|package( includes| contents)?|pack(age)? description|description|overview|accessories set)$/i;

const clean = s => String(s ?? '').replace(/\r/g, '').replace(/[\u00a0\t]+/g, ' ').replace(/：/g, ':').replace(/（/g, '(').replace(/）/g, ')').replace(/，/g, ',').replace(/[ ]{2,}/g, ' ').trim();
const sentenceCase = s => { const t = s.trim(); if (!t) return t; const caps = (t.match(/[A-Z]/g) || []).length, low = (t.match(/[a-z]/g) || []).length; const base = caps > low * 2 && caps > 6 ? t.toLowerCase() : t; return base.charAt(0).toUpperCase() + base.slice(1) };
const stripEnd = s => s.replace(/[\s.;,:–-]+$/, '');
const uniq = (arr, key = x => x.toLowerCase().replace(/[^a-z0-9]/g, '')) => { const seen = new Set(); return arr.filter(x => { const k = key(x); if (!k || seen.has(k)) return false; seen.add(k); return true }) };
const wordsOf = s => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
const clip = (t, n) => t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '').replace(/[,;:–-]$/, '') + '…';
const fmtKsh = n => 'KSh ' + Math.round(n).toLocaleString('en-KE');
const listText = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

// ---------- Names ----------
function fixToken(tok, brandName) {
  if (!tok) return tok;
  const bare = tok.replace(/[(),]/g, '');
  if (brandName && bare.toLowerCase() === brandName.toLowerCase()) return tok.replace(bare, brandName);
  const m = bare.match(/^(\d+(?:[.,]\d+)?)(?:\s*)([a-zA-Z]+)$/);
  if (m && UNIT[m[2].toLowerCase()]) return tok.replace(bare, m[1] + UNIT[m[2].toLowerCase()]);
  if (/^\d+(\.\d+)?-[a-z]+$/i.test(bare)) return tok.toLowerCase();
  const dw = bare.match(/^(\d+)([a-z]{3,})$/i); if (dw && !UNIT[dw[2].toLowerCase()]) return tok.replace(bare, dw[1] + ' ' + (/^inch(es)?$/i.test(dw[2]) ? 'inch' : dw[2].charAt(0).toUpperCase() + dw[2].slice(1).toLowerCase()));
  if (/-/.test(bare) && /[a-z]{3,}/i.test(bare.split('-').at(-1)) && /^\d/.test(bare)) return tok.replace(bare, bare.split('-').map(x => fixToken(x, brandName)).join('-'));
  if (/\d/.test(bare)) return tok.toUpperCase().replace(/(\d)(MM|CM|KG|PCS|L)\b/g, (x, d, u) => d + UNIT[u.toLowerCase()]);
  if (ACRONYM.has(bare.toUpperCase())) return tok.toUpperCase();
  if (/[a-z][A-Z]/.test(bare)) return tok; // keep brand-styled words like SolarMax
  return tok;
}
export function cleanName(raw, brand) {
  let name = clean(raw).replace(/\bgeneric\s+/i, '').replace(/(?<!\d)\s*\/\s*(?!\d)/g, ' / ').replace(/\s+–\s+|\s+-\s+(?=[A-Za-z])/g, ' – ');
  const letters = name.replace(/[^A-Za-z]/g, ''); const upper = (letters.match(/[A-Z]/g) || []).length;
  const shouty = letters.length > 6 && upper / letters.length > 0.7;
  let toks = name.split(' ').map((t, i) => {
    const bare = t.replace(/[(),]/g, '');
    if (shouty && (/^[A-Z-]{4,}$/.test(bare) || COMMON.has(bare.toLowerCase())) && !ACRONYM.has(bare) && !(brand && bare.toLowerCase() === brand.toLowerCase())) t = t.toLowerCase();
    if (!shouty && /^[A-Z][A-Z-]{4,}$/.test(bare) && !ACRONYM.has(bare) && !(brand && bare.toLowerCase() === brand.toLowerCase())) t = t.toLowerCase();
    if (/^[a-z][a-z-]*$/.test(t.replace(/[(),]/g, '')) && !(i > 0 && SMALL.has(t))) t = t.replace(/(^|-)([a-z])/g, (x, a, b) => a + b.toUpperCase());
    return fixToken(t, brand);
  });
  name = toks.join(' ').replace(/\bcorddress\b/i, 'Cordless');
  if (brand) name = name.replace(new RegExp('-' + brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'), '');
  if (brand) {
    const re = new RegExp('(^|\\s)' + brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$|,)', 'i');
    if (!name.toLowerCase().startsWith(brand.toLowerCase() + ' ') && !name.toLowerCase().startsWith(brand.toLowerCase())) { name = (brand + ' ' + name.replace(re, ' ')).replace(/\s{2,}/g, ' ').trim() }
  }
  return name.replace(/\s+([,)])/g, '$1').replace(/\(\s+/g, '(').replace(/\s{2,}/g, ' ').replace(/ – $/, '').trim();
}
const coreName = n => n.split(' – ')[0].trim();

// ---------- Product types (from the name first, then the category) ----------
const TYPES = [
  ['spare part', /\bswitch\b|carbon\s*brush|spare|armature|replacement\s*part/i, { uses: ['repairing and maintaining your existing tools'] }],
  ['brush cutter', /brush\s*cutter|lawn\s*mower|trimmer/i, { uses: ['cutting grass and bush', 'clearing compounds and farms'] }],
  ['egg incubator', /incubator/i, { uses: ['hatching chicken, duck and quail eggs', 'small and commercial poultry farms'] }],
  ['weighing scale', /\bscale\b|weigh/i, { uses: ['weighing goods in shops, butcheries and markets', 'stores and warehouses', 'farms and industry'] }],
  ['money counter', /money|bill\s*counter/i, { uses: ['counting cash in shops and supermarkets', 'SACCOs, banks and M-Pesa agents', 'petrol stations and hotels'] }],
  ['key cutting machine', /key\s*cutt/i, { uses: ['duplicating house, padlock and cabinet keys', 'key cutting and hardware businesses'] }],
  ['step ladder', /ladder/i, { uses: ['painting and decorating', 'reaching shelves, ceilings and lights', 'electrical and maintenance work'] }],
  ['drill bit set', /drill\s*bits?|bits?\s*set|accessor(y|ies)\s*set|hole\s*saw/i, { uses: ['drilling wood, metal and masonry', 'screwdriving with power tools'] }],
  ['drill set', /drill\s*(tools?\s*)?set|drillset/i, { uses: ['drilling wood, metal and masonry', 'home repairs and installation', 'a ready-to-use kit with bits and accessories'] }],
  ['bench grinder', /bench\s*grinder/i, { uses: ['sharpening chisels, drill bits and blades', 'shaping and deburring metal parts', 'workshop maintenance'] }],
  ['die grinder', /die\s*grinder|mini\s*grinder/i, { uses: ['fine grinding and engraving', 'deburring small metal parts', 'polishing in tight spaces'] }],
  ['tile cutter', /tile\s*cutter/i, { uses: ['cutting floor and wall tiles', 'tiling and renovation work'] }],
  ['angle grinder', /angle\s*grinder|\bgrinder\b(?!.*(bench|die|mini|meat|switch))/i, { uses: ['cutting steel bars, pipes and sheets', 'grinding welds and rust', 'cutting tiles, stone and concrete with the right disc', 'polishing and finishing metal'] }],
  ['bench grinder', /bench\s*grinder/i, { uses: ['sharpening chisels, drill bits and blades', 'shaping and deburring metal parts', 'workshop maintenance'] }],
  ['die grinder', /die\s*grinder|mini\s*grinder/i, { uses: ['fine grinding and engraving', 'deburring small metal parts', 'polishing in tight spaces'] }],
  ['angle polisher', /polisher|buffing/i, { uses: ['polishing car paint', 'buffing metal and stone', 'restoring shine on surfaces'] }],
  ['rotary hammer', /rotary\s*hammer|sds/i, { uses: ['drilling holes in concrete and masonry', 'chiselling and chasing walls', 'fixing anchors, rails and pipes on site'] }],
  ['demolition breaker', /breaker|demolition|jack\s*hammer/i, { uses: ['breaking concrete floors and walls', 'removing tiles and screed', 'demolition and renovation work'] }],
  ['impact drill', /impact\s*drill|hammer\s*drill/i, { uses: ['drilling into brick and block walls', 'drilling wood and metal', 'fixing shelves, curtain rails and fittings'] }],
  ['cordless drill', /cordless.*drill|drill.*cordless|li-?ion.*drill|drill.*battery/i, { uses: ['driving and removing screws', 'drilling wood and light metal', 'furniture assembly and household repairs'] }],
  ['drill press', /drill\s*press|bench\s*drill/i, { uses: ['drilling accurate, straight holes in metal and wood', 'repeat drilling in workshops'] }],
  ['drill', /\bdrill\b/i, { uses: ['drilling wood, metal and masonry', 'fixing and installation work'] }],
  ['wall chaser', /wall\s*chaser|wall\s*sander/i, { uses: ['cutting channels for cables and pipes', 'renovation and electrical installation'] }],
  ['mitre saw', /mitre|miter|cut[- ]?off\s*saw|cutoff/i, { uses: ['accurate angled cuts in timber and frames', 'cutting steel bars and pipes (cut-off saws)'] }],
  ['circular saw', /circular\s*saw|marble\s*cutter|tile\s*cutter/i, { uses: ['straight cuts in timber and boards', 'cutting tiles, marble and stone (cutter models)'] }],
  ['jigsaw', /jig\s*saw|jigsaw/i, { uses: ['curved and straight cuts in wood and boards', 'cutting plastic and thin metal'] }],
  ['chainsaw', /chain\s*saw|chainsaw/i, { uses: ['felling trees and cutting logs', 'pruning branches', 'cutting firewood'] }],
  ['reciprocating saw', /reciprocating/i, { uses: ['demolition cutting', 'cutting pipes and timber', 'pruning'] }],
  ['bandsaw', /band\s*saw|bandsaw|bone\s*saw/i, { uses: ['cutting curves and thick material', 'cutting meat and bone (butchery models)'] }],
  ['table saw', /table\s*saw/i, { uses: ['ripping and cross-cutting boards', 'furniture and cabinet making'] }],
  ['saw blade', /blade/i, { uses: ['replacement and upgrade blades for saws'] }],
  ['wood router', /router(?!.*bit)/i, { uses: ['edging and profiling wood', 'cutting grooves and joints', 'cabinet and furniture making'] }],
  ['router bit set', /router\s*bit/i, { uses: ['shaping edges, grooves and joints with a wood router'] }],
  ['electric planer', /planer|planing/i, { uses: ['smoothing and levelling timber', 'trimming doors and frames'] }],
  ['sander', /sander/i, { uses: ['sanding wood before painting or varnishing', 'removing old paint and smoothing surfaces'] }],
  ['woodworking machine', /woodworking/i, { uses: ['sawing, planing and drilling timber on one bench'] }],
  ['heat gun', /heat\s*gun|hot\s*air/i, { uses: ['stripping paint', 'shrinking heat-shrink tubing and wrap', 'bending plastic pipes', 'thawing and drying'] }],
  ['glue gun', /glue\s*gun/i, { uses: ['crafts and packaging', 'quick bonding of wood, plastic and fabric'] }],
  ['staple gun', /staple\s*gun|stapler/i, { uses: ['upholstery and furniture', 'fixing fabric, mesh and boards'] }],
  ['rivet tool', /rivet/i, { uses: ['joining sheet metal with pop rivets', 'gutter, signage and fabrication work'] }],
  ['paint mixer', /mixer(?!.*concrete)/i, { uses: ['mixing paint, plaster and adhesives', 'mixing tile grout and screed'] }],
  ['spray gun', /spray\s*gun|sprayer|spraygun/i, { uses: ['painting walls, gates and furniture', 'spraying varnish and wood stain'] }],
  ['air compressor', /compressor/i, { uses: ['spray painting', 'inflating tyres', 'running air tools in garages and workshops'] }],
  ['blower', /blower|aspirator/i, { uses: ['blowing dust from workshops and machines', 'clearing leaves and debris', 'vacuuming (aspirator models)'] }],
  ['pressure washer', /pressure\s*washer|car\s*wash|washer/i, { uses: ['washing cars and motorbikes', 'cleaning compounds, walls and driveways', 'car wash businesses'] }],
  ['vacuum cleaner', /vacuum|carpet\s*cleaner/i, { uses: ['wet and dry cleaning in homes and offices', 'car wash and car interior cleaning', 'workshops and sites'] }],
  ['welding machine', /weld(ing)?\s*machine|welder|\bmig\b|\btig\b|\bmma\b|inverter\s*weld/i, { uses: ['fabricating gates, grills and frames', 'repair and maintenance welding', 'jua kali and workshop work'] }],
  ['welding accessory', /welding|electrode|helmet|goggle/i, { uses: ['safe and accurate welding work'] }],
  ['generator', /generator|genset/i, { uses: ['backup power during blackouts', 'power for sites and events', 'running tools away from mains power'] }],
  ['alternator', /alternator/i, { uses: ['building and repairing generator sets', 'replacing worn alternators'] }],
  ['solar water pump', /solar.*pump|pump.*solar/i, { uses: ['pumping from boreholes and wells without grid power', 'farm irrigation', 'filling tanks and livestock watering'] }],
  ['submersible pump', /submersible|deep\s*well|borehole/i, { uses: ['lifting water from boreholes and wells', 'domestic water supply', 'irrigation'] }],
  ['booster pump', /booster|pressure\s*pump|centrifugal|peripheral|surface\s*pump/i, { uses: ['raising water pressure in homes and buildings', 'transferring water between tanks', 'irrigation'] }],
  ['water pump', /pump/i, { uses: ['transferring and lifting water', 'irrigation', 'domestic and farm water supply'] }],
  ['solar kit', /solar|inverter|charge\s*controller|battery/i, { uses: ['solar lighting and power for homes and shops', 'backup power'] }],
  ['weighing scale', /scale|weigh/i, { uses: ['weighing goods in shops, butcheries and markets', 'stores and warehouses', 'farms and industry'] }],
  ['money counter', /money|bill\s*counter|cash/i, { uses: ['counting cash in shops and supermarkets', 'SACCOs, banks and M-Pesa agents', 'petrol stations and hotels'] }],
  ['egg incubator', /incubator/i, { uses: ['hatching chicken, duck and quail eggs', 'small and commercial poultry farms'] }],
  ['brush cutter', /brush\s*cutter|lawn\s*mower|trimmer/i, { uses: ['cutting grass and bush', 'clearing compounds and farms'] }],
  ['farm machine', /milking|hammer\s*mill|chaff|crusher|roller\s*mill|oil\s*filter|posho/i, { uses: ['farm and agro-processing work'] }],
  ['butchery machine', /meat|mincer|bone|sausage|butcher/i, { uses: ['butcheries and meat processing', 'hotels and supermarkets'] }],
  ['key cutting machine', /key\s*cutt/i, { uses: ['duplicating house, padlock and cabinet keys', 'key cutting and hardware businesses'] }],
  ['concrete equipment', /concrete|compactor|hoist|ladder|mixer/i, { uses: ['construction sites', 'building and renovation work'] }],
  ['laser level', /laser\s*level|level/i, { uses: ['levelling tiles, ceilings and shelves', 'setting out on building sites'] }],
  ['measuring tool', /tape|measur|multimeter|meter|gauge/i, { uses: ['accurate measuring and testing on site and in the workshop'] }],
  ['socket set', /socket/i, { uses: ['car and motorbike repairs', 'machinery maintenance', 'workshop and home use'] }],
  ['tool set', /tool\s*set|tools\s*set|toolset|tool\s*kit|tool\s*chest|combination/i, { uses: ['home repairs and DIY', 'car and workshop maintenance', 'a complete starter kit for fundis'] }],
  ['drill bit set', /bit|accessor/i, { uses: ['drilling wood, metal and masonry', 'screwdriving with power tools'] }],
  ['safety wear', /boot|glove|helmet|goggle|safety|overall|reflector/i, { uses: ['construction and fabrication sites', 'factories and warehouses', 'workshop and garage work'] }],
  ['hand tool', /spanner|wrench|plier|screwdriver|hammer|clamp|vice|vise|jack|crimp|cutter|knife|saw/i, { uses: ['workshop, site and home repairs'] }],
];
const CAT_FALLBACK = { 'weighing-scales': 'weighing scale', 'water-pumps': 'water pump', 'salon-items': 'salon machine', 'electronics': 'electronic appliance', 'butchery-equipment': 'butchery machine', 'farm-machinery': 'farm machine', 'construction-equipment': 'construction machine', 'safety-wear': 'safety wear' };
function typeOf(name, cat) {
  for (const [t, re, info] of TYPES) if (re.test(name)) return { type: t, ...info };
  const t = CAT_FALLBACK[cat] || 'tool';
  const hit = TYPES.find(x => x[0] === t);
  return { type: t, uses: hit ? hit[2].uses : ['workshop, site and home use'] };
}

// ---------- Specs ----------
const KEYMAP = [
  [/^power\s*(source|cord)/i, 'Power source'],
  [/^power\s*supply/i, 'Power supply'],
  [/^(rated\s*)?(input\s*)?power|^wattage|^motor\s*power|^output\s*power$/i, 'Power'],
  [/^(rated\s*)?voltage|^power\s*supply\s*voltage/i, 'Voltage'],
  [/^frequency/i, 'Frequency'],
  [/no[-\s]?load\s*speed|^(rated\s*)?speed$|^rpm$/i, 'No-load speed'],
  [/impact\s*(rate|times|frequency)/i, 'Impact rate'],
  [/disc\s*(diameter|size)|^disc$|wheel\s*(diameter|size)/i, 'Disc diameter'],
  [/^blade\s*(size|diameter)?$|^blade/i, 'Blade size'],
  [/spindle/i, 'Spindle thread'],
  [/chuck/i, 'Chuck size'],
  [/max(imum)?\.?\s*head|^head$|lift/i, 'Maximum head'],
  [/max(imum)?\.?\s*flow|^flow|flow\s*rate|^air\s*flow/i, 'Flow'],
  [/^(tank\s*)?capacity|^max(imum)?\.?\s*capacity/i, 'Capacity'],
  [/division|precision|graduation|accuracy/i, 'Division'],
  [/^(net\s*|dry\s*|tool\s*)?weight/i, 'Weight'],
  [/battery/i, 'Battery'],
  [/cable/i, 'Cable length'],
  [/outlet/i, 'Outlet size'],
  [/inlet/i, 'Inlet size'],
  [/phase|power\s*supply$/i, 'Power supply'],
  [/max(imum)?\.?\s*pressure|^pressure/i, 'Maximum pressure'],
  [/rated\s*current|current\s*range|^current|welding\s*current|amp/i, 'Welding current'],
  [/electrode/i, 'Electrode size'],
  [/duty\s*cycle/i, 'Duty cycle'],
  [/max(imum)?\.?\s*output/i, 'Maximum output'],
  [/rated\s*output|^output/i, 'Output'],
  [/fuel\s*tank/i, 'Fuel tank'],
  [/engine/i, 'Engine'],
  [/displacement/i, 'Displacement'],
  [/start(ing)?\s*system/i, 'Starting'],
  [/^model|product\s*no|item\s*no|^code$/i, 'Model'],
  [/^brand$/i, 'Brand'],
];
const canonKey = k => { if (/^(concrete|steel|wood|masonry|brick|metal)$/i.test(k.trim())) return 'Drilling capacity in ' + k.trim().toLowerCase();
  const key = stripEnd(k.replace(/\(.*?\)/g, m => m).trim()); for (const [re, v] of KEYMAP) if (re.test(key)) return v; return sentenceCase(key.replace(/\s+/g, ' ')) };
function canonValue(k, v) {
  let s = stripEnd(clean(v)).replace(/\s*~\s*/g, '~').replace(/(\d)\s*(watts?|w)\b/gi, '$1W').replace(/(\d)\s*v\b/gi, '$1V').replace(/(\d)\s*hz\b/gi, '$1Hz').replace(/(\d)\s*(r\/min|rpm)\b/gi, '$1 rpm').replace(/(\d)\s*mm\b/gi, '$1mm');
  if (/^[A-Z0-9 ,.\-/()]+$/.test(s) && /[A-Z]{4,}/.test(s) && !/^[A-Z0-9-]+$/.test(s)) s = sentenceCase(s);
  return s;
}
function isBox(line) { return /^\d+\s*(pcs|pc|pieces?)\b/i.test(line) || /^(with|comes with|includes?|including|package includes|packed (by|in)|supplied with|free)\b/i.test(line) }

// Parse lines of raw text into specs, feature bullets, box contents and uses.
function parseText(text, out) {
  let section = '';
  for (let raw of clean(text).replace(/\s+[•●▪]\s+/g, '\n• ').split('\n')) {
    let line = raw.replace(/^[\s•●▪◦*·–—-]+/, '').replace(/^\d+\.\s+/, '').trim();
    if (!line) continue;
    if (/^the main specifications are:/i.test(line)) { const qa0 = line.replace(/^the main specifications are:\s*/i, ''); for (const part of qa0.split(/;\s*/)) { const m = part.match(/^([^:]{2,40}):\s*(.+)$/); if (m) addSpec(out, m[1], m[2]) } continue }
    if (!/^#/.test(raw.trim()) && (line.match(/[A-Za-z][A-Za-z ()-]{2,30}:\s*\S/g) || []).length > 1 && line.length < 260) { const parts = line.split(/(?<=\S)\s+(?=[A-Z][A-Za-z ()-]{2,30}:)/); if (parts.length > 1) { parseText(parts.join('\n'), out); continue } }
    if (/^#{1,6}\s*/.test(raw.trim())) { const h = line.replace(/^#+\s*/, ''); section = /box|package|pack/i.test(h) ? 'box' : /use|appl/i.test(h) ? 'uses' : ''; continue }
    if (BOILERPLATE.some(re => re.test(line))) continue;
    if (HEADING_SKIP.test(stripEnd(line))) { section = /box|package|pack/i.test(line) ? 'box' : section; continue }
    const qa = line.match(/^the main specifications are:\s*(.+)$/i);
    if (qa) { for (const part of qa[1].split(/;\s*/)) { const m = part.match(/^([^:]{2,40}):\s*(.+)$/); if (m) addSpec(out, m[1], m[2]) } continue }
    const used = line.match(/is used for:\s*(.+)$/i);
    if (used) { out.uses.push(...used[1].split(/;\s*/).map(x => stripEnd(x))); continue }
    if (/^the .{3,120} (is|are) (an?|the)? ?.{3,}/i.test(line) && /, with /.test(line)) { out.lead.push(line); continue }
    if (section === 'box' || isBox(line)) { out.box.push(stripEnd(line)); continue }
    if (section === 'uses') { out.uses.push(stripEnd(line)); continue }
    const kv = line.match(/^([A-Za-z][A-Za-z0-9 ./()&'’-]{1,38}?)\s*(?::|–|—|\s-\s|=)\s*(.{1,90})$/);
    if (kv && !/[.!?]\s+\S/.test(kv[2]) && kv[2].length <= 70 && /\d|[A-Z]{2}|yes|no|steel|copper|alumin|brushless|battery|single|three|petrol|diesel|electric/i.test(kv[2])) { addSpec(out, kv[1], kv[2]); continue }
    if (kv && kv[2].length > 30) { out.features.push(sentenceCase(kv[1]).replace(/\s+/g, ' ') + ': ' + stripEnd(kv[2])); continue }
    if (line.length >= 6 && line.length <= 160) out.features.push(stripEnd(sentenceCase(line)));
    else if (line.length > 160) out.prose.push(line);
  }
}
function addSpec(out, k, v) {
  const key = canonKey(k); let val = canonValue(key, v);
  const u = k.match(/\(\s*([A-Za-z/%³]{1,6})\s*\)/); if (u && /^[\d.,\s~-]+$/.test(val)) val = val.trim() + ' ' + (UNIT[u[1].toLowerCase()] || u[1]);
  if (!val || /price|ksh/i.test(key + val) || key.length > 40) return;
  if (!out.specs[key]) out.specs[key] = val;
}

// Facts that can also be read from the product name (wattage, size, head, capacity...).
function nameFacts(name, specs) {
  const n = name;
  const norm = x => String(x).toLowerCase().replace(/[^a-z0-9.]/g, '').replace(/metres?|litres?/g, m => m[0]);
  const have = v => Object.values(specs).some(x => norm(x).includes(norm(v)) || norm(v).includes(norm(x)) && norm(x).length > 2);
  const take = (key, re, f = m => m[0]) => { if (!specs[key]) { const m = n.match(re); if (m) { const v = f(m); if (!have(v)) specs[key] = v } } };
  const wm = n.match(/(\d{2,5})\s*W(?:atts?)?\b/i); if (wm && specs.Power && /^\d/.test(specs.Power) && parseInt(specs.Power) !== parseInt(wm[1])) specs.Power = wm[1] + 'W';
  take('Power', /(\d{2,5})\s*W(?:atts?)?\b/i, m => m[1] + 'W');
  take('Disc diameter', /(\d{3})\s*mm\b(?=.*grinder)|grinder.*?(\d{3})\s*mm/i, m => (m[1] || m[2]) + 'mm');
  take('Maximum head', /(\d{2,3})\s*m(?:etres)?\s*head|\b(\d{2,3})\s*m\b(?=.*(pump|submersible))/i, m => (m[1] || m[2]) + ' m');
  take('Motor power', /(\d+(?:\.\d+)?)\s*HP\b/i, m => m[1] + 'HP');
  take('Capacity', /(\d+(?:\.\d+)?)\s*(kg|tonnes?|litres?|L)\b/i, m => m[1] + ' ' + (/^l/i.test(m[2]) ? 'litres' : /^t/i.test(m[2]) ? 'tonnes' : 'kg'));
  take('Maximum pressure', /(\d{3,4})\s*PSI/i, m => m[1] + ' PSI');
  take('Voltage', /\b(12|18|20|21|24|36|48)\s*V\b/i, m => m[1] + 'V');
  take('Welding current', /(\d{3})\s*A(mps?)?\b/i, m => m[1] + 'A');
  if (!specs['Power supply'] && /three[\s-]*phase|3[\s-]*phase/i.test(n)) specs['Power supply'] = 'Three phase';
  if (!specs['Power supply'] && /single[\s-]*phase/i.test(n)) specs['Power supply'] = 'Single phase';
}
const MODEL_RE = /\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z])[A-Z]{1,6}-?[A-Z]*\d{2,}[A-Z0-9-]*\b/;
function modelFrom(name, specs) {
  if (specs.Model && specs.Model.length <= 30) return specs.Model.split(/\s+/)[0] === specs.Model ? specs.Model : specs.Model;
  const m = name.toUpperCase().match(new RegExp(MODEL_RE.source, 'g'));
  const code = m?.find(c => !/^\d+(W|V|MM|L|KG|HP|A|PSI|AH|PCS|M)$/.test(c) && !/^(SDS|M14|M10|M16)$/.test(c) && /[A-Z]{2}/.test(c));
  return code || '';
}

// ---------- Writing ----------
function specPhrase(k, v) {
  if (!/\d/.test(v) && !['Power supply'].includes(k) || v.length > 32 || /:/.test(v)) return null;
  if (k === 'Power' && !/^\d+(\.\d+)?\s*(k?W)\b/i.test(v)) return null;
  const p = { 'Power': `${v} motor`, 'Voltage': `${v} supply`, 'No-load speed': `${v.replace(/^0-/, 'up to ')} no-load speed`, 'Disc diameter': `${v} disc`, 'Blade size': `${v} blade`, 'Chuck size': `${v} chuck`, 'Maximum head': `${v} maximum head`, 'Flow': `${v} flow`, 'Capacity': `${v} capacity`, 'Motor power': `${v} motor`, 'Maximum pressure': `${v} maximum pressure`, 'Welding current': `${v} welding current`, 'Output': `${v} output`, 'Power supply': `${v.charAt(0).toLowerCase() + v.slice(1)} power`, 'Battery': `${v} battery`, 'Cable length': `${v} cable`, 'Engine': `${v} engine`, 'Fuel tank': `${v} fuel tank` }[k];
  return p || null;
}
const KEY_ORDER = ['Power', 'Motor power', 'Disc diameter', 'Blade size', 'Maximum head', 'Flow', 'Capacity', 'Welding current', 'Output', 'Maximum pressure', 'No-load speed', 'Chuck size', 'Power supply', 'Voltage', 'Battery', 'Engine', 'Fuel tank', 'Cable length'];
function topSpecs(specs, n = 3) { return KEY_ORDER.filter(k => specs[k]).map(k => specPhrase(k, specs[k])).filter(Boolean).filter(p => p.length < 60).slice(0, n) }

const TIPS = {
  'angle grinder': '115mm (4.5-inch) and 125mm grinders suit light cutting and grinding; 180mm and 230mm (7- and 9-inch) grinders suit heavy cutting of steel, stone and concrete. Always fit the guard and use discs rated for the grinder speed.',
  'rotary hammer': 'SDS rotary hammers drill concrete far faster than impact drills; use SDS-plus bits and switch to chisel mode for chasing and light demolition.',
  'impact drill': 'Use hammer mode with masonry bits for brick and block, and switch hammer off for wood and metal.',
  'cordless drill': 'Buying a second battery means you can keep working while one charges.',
  'circular saw': 'Match the blade to the job: fewer teeth for fast cuts in timber, more teeth for smooth cuts in boards.',
  'jigsaw': 'Use fine-tooth blades for clean cuts in boards and metal-cutting blades for thin steel and aluminium.',
  'mitre saw': 'Check the cutting capacity against the widest timber or frame you cut most often.',
  'chainsaw': 'Wear eye protection and gloves, and keep the chain sharp and oiled for safe cutting.',
  'submersible pump': 'Measure your borehole depth and diameter, and add the height to your tank, before choosing the pump head.',
  'solar water pump': 'Panel size sets how much water you pump on a cloudy day; size panels to the pump power.',
  'booster pump': 'A booster pump needs a steady water supply from a tank or mains on its inlet side; never run it dry.',
  'water pump': 'Add the suction depth and the height to your tank to get the total head the pump must beat.',
  'welding machine': 'Inverter welders of 200A and above handle most gate and grill work with 2.5mm and 3.2mm electrodes; use a welding helmet and gloves.',
  'generator': 'Add up the running watts of everything you will power at once, and allow extra for motors that draw more power when starting.',
  'air compressor': 'Check the air flow (L/min) your tools need; spray guns and air tools need steady flow, not just pressure.',
  'pressure washer': 'For a car wash business, choose higher pressure (PSI) and flow (L/min) and a pump built for long running hours.',
  'vacuum cleaner': 'Pick a tank size to match how much you clean between emptying — 20–30 litres for homes and cars, 50 litres and above for car washes and workshops.',
  'weighing scale': 'Choose a capacity above the heaviest load you weigh, and a division small enough for the goods you sell.',
  'sander': 'Work through grits from coarse to fine for a smooth finish before painting or varnishing.',
  'wood router': 'Use sharp bits and make several shallow passes rather than one deep cut.',
  'electric planer': 'Set a shallow depth for finishing and deeper passes only for rough levelling.',
  'spray gun': 'Thin paint to the recommended viscosity and practise on scrap before spraying the job.',
  'heat gun': 'Keep the nozzle moving and away from glass and plastics you do not want to soften.',
  'demolition breaker': 'Let the tool\'s weight do the work, and wear ear, eye and dust protection.',
  'egg incubator': 'Keep the incubator in a room with steady temperature, and candle eggs after about a week to remove infertile ones.',
  'socket set': 'Check the drive sizes (1/4", 3/8", 1/2") match the jobs you do most.',
  'tool set': 'A set with sockets, spanners, pliers and screwdrivers covers most home and car jobs.'
};
function beforeYouBuy(type, specs, box, cordless) {
  const out = [];
  const v = specs.Voltage || '';
  if (/^(2[0-4]\d|1[0-9]{2})/.test(v) || /220|230|240/.test(v)) out.push(`**Power:** runs on ${v.replace(/~/, ' ')} — standard single-phase mains in Kenya.`);
  else if (/^(12|18|20|21|24|36|48)V/i.test(v) && cordless) out.push(`**Power:** ${v} battery system${specs.Battery ? ' (' + specs.Battery + ')' : ''}.`);
  else if (v) out.push(`**Power:** ${v}.`);
  if (specs['Power supply']) out.push(`**Power supply:** ${specs['Power supply'].toLowerCase()}${/three/i.test(specs['Power supply']) ? ' — needs a three-phase (415V) connection' : ''}.`);
  if (specs['Disc diameter']) out.push(`**Disc size:** takes ${specs['Disc diameter']} discs${specs['Spindle thread'] ? ' on an ' + specs['Spindle thread'] + ' spindle' : ''} — buy cutting, grinding or diamond discs of the same size.`);
  if (specs['Blade size']) out.push(`**Blade:** uses a ${specs['Blade size']} blade.`);
  if (specs['Chuck size']) out.push(`**Chuck:** ${specs['Chuck size']} chuck.`);
  for (const k of Object.keys(specs).filter(k => /drilling capacity|concrete|steel|wood/i.test(k)).slice(0, 3)) out.push(`**${k}:** ${specs[k]}.`);
  if (specs['Maximum head']) out.push(`**Head:** lifts water up to ${specs['Maximum head']}${specs.Flow ? ', with a flow of up to ' + specs.Flow : ''} — your total head (depth plus height to the tank) should be below this.`);
  else if (specs.Flow) out.push(`**Flow:** up to ${specs.Flow}.`);
  if (specs['Cable length']) out.push(`**Cable:** ${specs['Cable length']}.`);
  if (specs['Outlet size']) out.push(`**Outlet:** ${specs['Outlet size']}.`);
  if (specs.Capacity) out.push(`**Capacity:** ${specs.Capacity}${specs.Division ? ', reading in steps of ' + specs.Division : ''}.`);
  if (specs['Welding current']) out.push(`**Welding current:** ${specs['Welding current']}${specs['Electrode size'] ? ', for ' + specs['Electrode size'] + ' electrodes' : ''}.`);
  if (specs.Output) out.push(`**Output:** ${specs.Output}${specs['Fuel tank'] ? ', with a ' + specs['Fuel tank'] + ' fuel tank' : ''}.`);
  if (specs.Engine && !specs.Output) out.push(`**Engine:** ${specs.Engine}.`);
  if (specs['Maximum pressure']) out.push(`**Pressure:** up to ${specs['Maximum pressure']}.`);
  if (specs.Weight) out.push(`**Weight:** ${specs.Weight}.`);
  if (box.length === 1) out.push(`**In the box:** ${/^[A-Z][a-z]/.test(box[0]) ? box[0].charAt(0).toLowerCase() + box[0].slice(1) : box[0]}.`);
  const tip = TIPS[type]; if (tip) out.push(`**Tip:** ${tip}`);
  return uniq(out).slice(0, 8);
}


// The site uses no em or en dashes: convert any that the record or the templates produce.
export function noDash(t) {
  if (typeof t !== 'string') return t;
  return t.replace(/(\d)\s*[\u2013\u2014]\s*(\d)/g, '$1-$2')
    .replace(/\s+[\u2013\u2014]\s+Price in Kenya/g, ' Price in Kenya')
    .replace(/\s+[\u2013\u2014]\s+we deliver/g, '. We deliver')
    .replace(/\s+[\u2013\u2014]\s+buy cutting/g, '. Buy cutting')
    .replace(/\s+[\u2013\u2014]\s+your total head/g, '. Your total head')
    .replace(/\s+[\u2013\u2014]\s+needs a three-phase/g, ', which needs a three-phase')
    .replace(/emptying\s+[\u2013\u2014]\s+/g, 'emptying: ')
    .replace(/(^|\n)[ \t]*[\u2013\u2014][ \t]*/g, '$1- ')
    .replace(/\s*[\u2013\u2014]\s*/g, ', ')
    .replace(/,\s*,/g, ',');
}

export function rewriteProduct(p) {
  const brand = p.brand ? String(p.brand) : '';
  const out = { specs: {}, features: [], box: [], uses: [], lead: [], prose: [] };
  const given = p.specifications && typeof p.specifications === 'object' && !Array.isArray(p.specifications) ? p.specifications : {};
  for (const [k, v] of Object.entries(given)) if (typeof v === 'string') addSpec(out, k, v);
  parseText(p.features || '', out); parseText(p.short_description || '', out); parseText(p.description || '', out);
  for (const a of String(p.applications || '').split('\n')) if (a.trim()) out.uses.push(stripEnd(a.trim()));
  const name = cleanName(p.name, brand);
  nameFacts(name, out.specs);
  if (brand) out.specs.Brand = brand;
  const model = modelFrom(name, out.specs) || String(p.model_number || '');
  if (model && !out.specs.Model) out.specs.Model = model;
  delete out.specs['Price in kenya']; delete out.specs['Price in Kenya'];
  const info = typeOf(name, p.cat);
  const cordless = /cordless|battery|li-?ion|lithium/i.test(name + ' ' + (out.specs['Power source'] || ''));
  const uses = uniq(out.uses.length ? out.uses.map(u => u.charAt(0).toLowerCase() + u.slice(1)) : info.uses).slice(0, 6);
  const realWords = f => (f.match(/[A-Za-z]{3,}/g) || []).length;
  const features = uniq(out.features.map(f => clip(f, 200)).filter(f => !/^(brand|model)\b/i.test(f) && realWords(f) >= 3 && !/:$/.test(f) && !/^(other tools|drilling capacity|specification)/i.test(f) && !wordsOf(name).every(w => wordsOf(f).includes(w)))).slice(0, 8);
  const box = uniq(out.box.flatMap(b => b.length > 40 && b.split(/,\s+/).length > 2 ? b.split(/,\s+/) : [b]).map(b => b.replace(/^packed (by|in)\s*(colou?r\s*box|carton( box)?)$/i, 'Colour box packaging').replace(/^packed (by|in)\s*bmc$/i, 'BMC carry case').replace(/^with\s+/i, '').replace(/^(\d+)\s*pcs?\b/i, '$1 pcs'))).map(b => b.charAt(0).toUpperCase() + b.slice(1)).slice(0, 12);
  const short = coreName(name);
  const specsTop = topSpecs(out.specs, 3);
  const article = /^[aeiou]/i.test(info.type) ? 'an' : 'a';
  const useText = listText(uses.slice(0, 3));

  // Summary (about 50 words) — also the opening paragraph.
  let summary = `The ${short} is ${article} ${cordless && !/cordless/.test(info.type) ? 'cordless ' : ''}${info.type} for ${useText}.`;
  if (specsTop.length) summary += ` Key specs: ${listText(specsTop)}.`;
  summary += ` Buy it from Magies on River Road, Nairobi, with countrywide delivery and M-Pesa payment.`;

  // Key features: real bullets first, then spec-led bullets.
  const specBullets = KEY_ORDER.filter(k => out.specs[k]).map(k => `${k}: ${out.specs[k]}`);
  const featureList = uniq([...features, ...specBullets]).slice(0, 8);
  const byb = beforeYouBuy(info.type, out.specs, box, cordless);

  const md = [];
  md.push(summary.replace(' Buy it from Magies on River Road, Nairobi, with countrywide delivery and M-Pesa payment.', '') + (out.prose[0] && out.prose[0].length < 600 && !BOILERPLATE.some(re => re.test(out.prose[0])) ? '\n\n' + out.prose[0] : ''));
  if (featureList.length) md.push(`## Key features\n` + featureList.map(f => `- ${f}`).join('\n'));
  md.push(`## What the ${short} is used for\n` + uses.map(u => `- ${u.charAt(0).toUpperCase() + u.slice(1)}`).join('\n'));
  if (byb.length) md.push(`## Before you buy\n` + byb.map(b => `- ${b}`).join('\n'));
  if (box.length > 1) md.push(`## What's in the box\n` + box.map(b => `- ${b}`).join('\n'));
  md.push(`## Warranty, delivery and payment\nThe ${short} is a genuine ${brand ? brand + ' ' : ''}product sold by Magies Power Tools & Machines on River Road, Nairobi${/^(ingco|total|makita|dewalt|bosch|aico|tolsen|coofix|kzubr|edon)$/i.test(brand) ? ', with the brand warranty stated on your receipt' : ''}. See our [warranty policy](/warranty-policy/) and [delivery and payment](/delivery-payments/) pages — we deliver to every county and accept M-Pesa.`);
  const description = md.join('\n\n');

  // SEO title: main search words first, "Price in Kenya" when it fits in 60 characters.
  const suffix = ' – Price in Kenya';
  const attr = name.includes(' – ') ? name.split(' – ')[1].split(',')[0].trim() : '';
  const trimTail = w => { while (w.length > 3 && /^(and|with|for|of|in|the|a|&|\/|–|-)$/i.test(w.at(-1))) w.pop(); return w };
  let title = '';
  for (const cand of [attr && !short.toLowerCase().includes(attr.toLowerCase()) ? short + ' ' + attr : '', short]) if (!title && cand && cand.length + suffix.length <= 60) title = cand + suffix;
  if (!title) { const w = short.split(' '); while (w.length > 3 && (trimTail([...w]).join(' ') + suffix).length > 60) w.pop(); const t = trimTail(w).join(' '); title = (t + suffix).length <= 60 ? t + suffix : clip(short, 60) }

  // Meta description: price + benefit + trust, 160 characters max, never cut mid-sentence.
  const price = Number(p.sale_price) > 0 && Number(p.sale_price) < Number(p.price) ? Number(p.sale_price) : Number(p.price);
  const lead = `Buy the ${short} in Kenya${price > 0 ? ' for ' + fmtKsh(price) : ''}.`;
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const tails = [' Genuine, countrywide delivery and M-Pesa at Magies, Nairobi.', ' Countrywide delivery and M-Pesa at Magies.', ''];
  const bodies = [specsTop.length > 1 ? cap(`${specsTop[0]} and ${specsTop[1]} for ${uses[0]}.`) : '', specsTop[0] ? cap(`${specsTop[0]} for ${uses[0]}.`) : '', cap(`For ${uses[0]}.`), ''];
  const useShort = (uses[0] || '').split(/,| and /)[0].trim();
  const u0 = uses[0] || '';
  bodies.splice(0, bodies.length, ...[specsTop.length > 1 ? cap(`${specsTop[0]} and ${specsTop[1]} for ${u0}.`) : '', specsTop.length > 1 ? cap(`${specsTop[0]} and ${specsTop[1]} for ${useShort}.`) : '', specsTop[0] ? cap(`${specsTop[0]} for ${u0}.`) : '', specsTop[0] ? cap(`${specsTop[0]} for ${useShort}.`) : '', cap(`For ${u0}.`), cap(`For ${useShort}.`)].filter(Boolean));
  let meta = '';
  for (const t of tails) { for (const b of bodies) { const m = (lead + ' ' + b + t).trim(); if (m.length <= 160 && (t || m.length >= 100)) { meta = m; break } } if (meta) break }
  if (!meta) meta = clip(lead + tails[1], 160);

  const alt = clip(name, 125);
  const specsOut = Object.fromEntries(Object.entries(out.specs).filter(([k, v]) => k && v && v.length <= 90).slice(0, 24));
  const missing = [];
  if (!model) missing.push('model number');
  if (Object.keys(specsOut).filter(k => !['Brand', 'Model'].includes(k)).length < 3) missing.push('technical specifications');
  if (!brand) missing.push('brand');
  const specsClean = Object.fromEntries(Object.entries(specsOut).map(([k, v]) => [noDash(k), noDash(v)]));
  return { name: noDash(name), meta_title: noDash(title), meta_description: noDash(meta), short_description: noDash(clip(summary, 320)), description: noDash(description), specifications: specsClean, image_alt: noDash(alt), model_number: model, missing, words: description.split(/\s+/).length, type: info.type };
}
