import {approvedImage,publicRows} from './public-preview.mjs';
// Owner-provided prices from the attached vacuum cleaner photo filename.
// No quantities, sale discounts, other equipment or purchase actions are inferred.
export const cleaningRecords=Object.freeze([{capacity:20,price:8500},{capacity:30,price:10500},{capacity:80,price:33000}].map(({capacity,price})=>Object.freeze({capacity,price,slug:'edon-wet-dry-vacuum-'+capacity+'l',name:'EDON '+capacity+'L Wet & Dry Vacuum Cleaner',image:null})));
export function cleaningRecord(slug){return cleaningRecords.find(row=>row.slug===slug)||null}
export function priceLabel(amount){return 'KSh '+amount.toLocaleString('en-KE')}

export function withUploadedPhoto(record,rows){const row=rows.find(x=>x.slug===record.slug&&x.sku==='EDON-VC-'+record.capacity&&x.published===true&&x.is_demo===false);if(!row)return record;const image=[row.image_url,...(Array.isArray(row.gallery)?row.gallery:[])].map(approvedImage).find(Boolean)||null;return {...record,image}}
export async function loadCleaningRecords(env=process.env,request=fetch){try{const rows=await publicRows('products',{select:'slug,sku,image_url,gallery,published,is_demo',slug:'in.('+cleaningRecords.map(r=>r.slug).join(',')+')',published:'eq.true',is_demo:'eq.false',limit:'3'},env,request);return cleaningRecords.map(record=>withUploadedPhoto(record,rows))}catch{return cleaningRecords}}
