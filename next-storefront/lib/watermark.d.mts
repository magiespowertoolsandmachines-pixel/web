export function addWatermark(input:Buffer|Uint8Array):Promise<Buffer>;
export function inTurn<T>(job:()=>Promise<T>):Promise<T>;
export function queue(limit:number):<T>(job:()=>Promise<T>)=>Promise<T>;
export const download:<T>(job:()=>Promise<T>)=>Promise<T>;
export function toWidth(input:Buffer,width:number):Promise<Buffer>;
