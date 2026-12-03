export type CleaningRecord={capacity:number;price:number;slug:string;name:string;image:string|null};export const cleaningRecords:readonly CleaningRecord[];export function cleaningRecord(slug:string):CleaningRecord|null;export function priceLabel(amount:number):string;

export function withUploadedPhoto(record:CleaningRecord,rows:Record<string,unknown>[]):CleaningRecord;export function loadCleaningRecords(env?:Record<string,string|undefined>,request?:typeof fetch):Promise<readonly CleaningRecord[]>;
