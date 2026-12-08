export function approvedImage(src:unknown):string|null;export function localLink(path:unknown):string|null;export function publicRows(table:string,filters:Record<string,string>):Promise<Record<string,unknown>[]>;

export function selectDemo(rows:Demo[],params?:Record<string,unknown>):{rows:Demo[];total:number;pages:number;page:number;q:string;sort:string};export type Reference={id:string;title:string;description:string;topic:string;type:string};export function approvedReference(row:unknown):Reference|null;export function referenceRows():Promise<Reference[]>;
