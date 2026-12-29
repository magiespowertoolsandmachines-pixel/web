export function addWatermark(input:Buffer|Uint8Array):Promise<Buffer>;
export function inTurn<T>(job:()=>Promise<T>):Promise<T>;
