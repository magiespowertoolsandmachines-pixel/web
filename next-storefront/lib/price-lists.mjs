import info from './price-lists-info.mjs';
import {productsInCategory} from './store.mjs';
// Price lists by category: one page and one PDF each. Prices on the pages are live; the PDFs are dated copies made with
// scripts/price-lists.py, which also writes price-lists-info.mjs (date, products, pages and size of every PDF).
// [page address, name, category slugs, what is inside]
const rows=[
  ['power-tools','Power Tools',['drills','grinders','electric-saws','lithium-ion','impact-wrenches','woodworking-machines','heat-guns','blowers','spray-guns','paint-mixers','nailers-staplers'],'drills, grinders, saws, cordless kits, impact wrenches, planers, sanders, routers, heat guns, blowers, spray guns and mixers'],
  ['drills','Drills',['drills'],'cordless drills, impact drills, rotary hammers and drill presses'],
  ['grinders','Grinders & Polishers',['grinders'],'angle grinders, bench grinders, die grinders and polishers'],
  ['electric-saws','Electric Saws',['electric-saws'],'circular saws, jigsaws, mitre saws, power saws, cut-off saws and blades'],
  ['cordless-tools','Cordless Tools & Batteries',['lithium-ion'],'combo kits, cordless tools, battery packs and chargers'],
  ['impact-wrenches','Impact Wrenches',['impact-wrenches'],'cordless, electric and air impact wrenches and drivers'],
  ['woodworking-tools','Woodworking Tools',['woodworking-machines'],'planers, sanders, routers, table saws and workshop machines'],
  ['heat-guns','Heat Guns',['heat-guns'],'corded and cordless heat guns and hot air guns'],
  ['blowers','Blowers',['blowers'],'corded and cordless dust and leaf blowers'],
  ['spray-guns','Spray Guns',['spray-guns'],'electric, cordless and air paint spray guns'],
  ['paint-mixers','Paint Mixers',['paint-mixers'],'hand mixers for paint, plaster, tile adhesive and mortar'],
  ['nailers-staplers','Nailers & Staplers',['nailers-staplers'],'cordless and air nailers, staplers and staple guns'],
  ['power-tool-accessories','Power Tool Accessories',['power-tool-accessories'],'drill bits, cutting discs, diamond discs, wire brushes, chisels and nails'],
  ['hand-tools','Hand Tools',['hand-tools'],'spanners, sockets, pliers, hammers, files and tool boxes'],
  ['tool-sets','Tool Sets',['tool-sets'],'drill sets, socket sets and complete tool cases'],
  ['measuring-tools','Measuring Tools',['measuring-tools'],'laser levels, tape measures, calipers, multimeters and spirit levels'],
  ['safety-wear','Safety Wear',['safety-wear'],'helmets, gloves, boots, goggles and reflective vests'],
  ['welding-machines','Welding Machines',['welding-machines'],'inverter, MMA and TIG welders, plus holders and accessories'],
  ['water-pumps','Water Pumps',['water-pumps'],'booster, borehole, sewage, diesel, petrol and solar water pumps'],
  ['solar','Solar Systems & Solar Pumps',['solar-systems','solar-pumps'],'solar panels, inverters, solar kits and solar water pumps'],
  ['generators','Generators & Alternators',['generators'],'petrol generators and three phase alternators'],
  ['air-compressors','Air Compressors & Air Tools',['air-compressor'],'car compressors, tank compressors and air tools'],
  ['pressure-washers','Pressure Washers & Car Wash Machines',['pressure-washers'],'home, commercial and three phase pressure washers'],
  ['vacuum-cleaners','Vacuum & Carpet Cleaners',['vacuum-cleaners'],'wet and dry vacuum cleaners and carpet cleaning machines'],
  ['floor-scrubbers','Floor Scrubbers',['floor-scrubber'],'commercial and walk-behind floor cleaning machines'],
  ['weighing-scales','Weighing Scales',['weighing-scales'],'shop, platform, hanging, crane and LPG gas scales'],
  ['construction-equipment','Construction Equipment',['construction-equipment'],'concrete mixers, compactors, rammers, power trowels, breakers and ladders'],
  ['lifting-equipment','Lifting Equipment',['lifting-equipment'],'electric hoists, chain blocks, bottle jacks and floor jacks'],
  ['farm-machinery','Farm Machinery',['farm-machinery'],'posho mills, milking machines, roller mills and oil filter machines'],
  ['egg-incubators','Egg Incubators',['egg-incubator'],'automatic incubators from 64 to 2,112 eggs'],
  ['garden-tools','Garden Tools',['garden-tools'],'lawn mowers, brush cutters, hedge trimmers and sprayers'],
  ['butchery-equipment','Butchery Equipment',['butchery-equipment'],'bone saw machines and meat mincers'],
  ['shop-machines','Shop Machines & Appliances',['electronics','key-cutting-machines'],'juicers, sugarcane machines, money counters and key cutting machines']
];
export const priceLists=Object.freeze(rows.map(([slug,name,categories,inside])=>Object.freeze({slug,name,categories,inside,path:'/price-lists/'+slug+'/',pdf:'/downloads/price-lists/'+slug+'-price-list-kenya.pdf'})));
export const totalList=Object.freeze({slug:'total-tools',name:'Total Tools',categories:[],inside:'every Total product we sell, with model codes',path:'/total-tools-price-list/',pdf:'/downloads/total-tools-price-list-kenya.pdf'});
/** Date, product count, pages and size of each PDF, written by scripts/price-lists.py. */
export function pdfInfo(slug){return info.lists[slug]?{date:info.date,iso:info.iso,...info.lists[slug]}:null}
export const pdfUrl=list=>{const i=pdfInfo(list.slug);return list.pdf+(i?'?v='+i.iso:'')};
export const now=p=>p.salePrice??p.price;
/** Products of a list in groups by category, each product once. */
export function listGroups(list,products,categories){
  const seen=new Set(),groups=new Map(),sort=(a,b)=>a.localeCompare(b,'en',{numeric:true});
  for(const slug of list.categories)for(const p of productsInCategory(products,categories,slug)){
    if(seen.has(p.slug)||p.noindex)continue;seen.add(p.slug);
    const g=groups.get(p.category.slug)??{name:p.category.name,slug:p.category.slug,items:[]};g.items.push(p);groups.set(g.slug,g)}
  return [...groups.values()].map(g=>({...g,items:[...g.items].sort((a,b)=>sort(a.name,b.name))}));
}
export function priceRange(items){const n=items.map(now).filter(x=>x>0);return n.length?[Math.min(...n),Math.max(...n)]:null}
