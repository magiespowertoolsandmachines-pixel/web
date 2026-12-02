export function parseCsv(text) {
 const rows=[];let row=[],field='',quoted=false,closed=false;
 text=text.replace(/^\uFEFF/,'');
 const pushField=()=>{row.push(field);field='';closed=false};
 const pushRow=()=>{pushField();if(row.some(x=>x.trim()))rows.push(row);row=[]};
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
 if(closed&&c!==','&&c!=='\n'&&c!=='\r')throw new Error('Unexpected text after closing quote');
 if(c==='"'){if(field)throw new Error('Unexpected quote');quoted=true}else if(c===',')pushField();else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;pushRow()}else field+=c;
 }
 if(quoted)throw new Error('Unclosed quoted field');if(field||row.length||closed)pushRow();if(!rows.length)throw new Error('Empty CSV');const headers=rows.shift().map(s=>s.trim().toLowerCase());if(new Set(headers).size!==headers.length||headers.some(x=>!x))throw new Error('Duplicate or empty column name');if(rows.length>500)throw new Error('Maximum 500 rows per batch');return rows.map((r,i)=>{if(r.length!==headers.length)throw new Error('Wrong number of fields on row '+(i+2));return Object.fromEntries(headers.map((h,j)=>[h,r[j].trim()]))})
}
export function validateRows(rows,mode){
 if(!rows.length)throw new Error('No data rows');const keys=new Set(),slugs=new Set();return rows.map((r,i)=>{const fail=m=>{throw new Error('Row '+(i+2)+': '+m)};const sku=r.sku;if(!sku||sku.length>100)fail('SKU is required (max 100 characters)');if(keys.has(sku))fail('Duplicate SKU');keys.add(sku);
 const numeric=(k,integer)=>{if(!r[k]||!/^\d+(?:\.\d{1,2})?$/.test(r[k]))fail('Invalid '+k);const n=Number(r[k]);if(!Number.isFinite(n)||n<0||n>(integer?2147483647:999999999999.99)||(integer&&!Number.isInteger(n)))fail('Invalid '+k);return n};
 if(mode==='stock')return {sku,stock:numeric('stock',true)};
 if(mode==='price')return {sku,price:numeric('price',false)};
 if(!r.name||!r.slug||!/^([a-z0-9]+-)*[a-z0-9]+$/.test(r.slug))fail('Name and valid slug required');if(slugs.has(r.slug))fail('Duplicate slug');slugs.add(r.slug);
 return {sku,name:r.name,slug:r.slug,description:r.description||'',price:numeric('price',false),stock:numeric('stock',true),published:false,noindex:true};
 });
}
export const csvCell=value=>{let s=String(value??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
export function encodeCsv(rows,columns){return [columns.map(csvCell).join(','),...rows.map(r=>columns.map(k=>csvCell(r[k])).join(','))].join('\r\n')}
