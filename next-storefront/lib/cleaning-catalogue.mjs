// Owner-provided prices from the attached vacuum cleaner photo filename.
// No quantities, sale discounts, other equipment or purchase actions are inferred.
export const cleaningRecords=Object.freeze([{capacity:20,price:8500},{capacity:30,price:10500},{capacity:80,price:33000}].map(({capacity,price})=>Object.freeze({capacity,price,slug:'edon-wet-dry-vacuum-'+capacity+'l',name:'EDON '+capacity+'L Wet & Dry Vacuum Cleaner',image:capacity===30?'/catalogue/edon-vacuum-photo.webp':null})));
export function cleaningRecord(slug){return cleaningRecords.find(row=>row.slug===slug)||null}
export function priceLabel(amount){return 'KSh '+amount.toLocaleString('en-KE')}
