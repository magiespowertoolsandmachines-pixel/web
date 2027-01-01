export const PHOTO_VERSION:string;
export function brandedPhoto(src:string):string;
export function brandedPhoto(src:string|null|undefined):string|null|undefined;
export function originalPhoto(segments:string[]):string|null;
export const PHOTO_WIDTHS:readonly number[];
export function canSize(src:unknown):boolean;
export function photoLoader(p:{src:string;width:number;quality?:number}):string;
export function photoRequest(segments:string[]):{width:number;remote?:string;file?:string}|null;
