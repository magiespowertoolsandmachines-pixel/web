export function readGallery(value){if(!Array.isArray(value))return [];return value.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim())}
export function validGallery(value){return Array.isArray(value)&&value.length<=20&&value.every(x=>{try{const u=new URL(x);return typeof x==='string'&&u.protocol==='https:'&&!u.username&&!u.password}catch{return false}})}
export function readSpecs(value){return value&&typeof value==='object'&&!Array.isArray(value)?Object.entries(value).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)]):[]}
export function packSpecs(entries){return Object.fromEntries(entries.filter(([k,v])=>k.trim()&&v.trim()).map(([k,v])=>[k.trim(),v.trim()]))}
export function recordStatus(record){if(record.sku?.startsWith('DEMO-CAT-'))return 'Demo';if(!record.published)return 'Draft';return 'Published'}
