export function parseBody(body:unknown):{kind:'heading'|'paragraph';text:string;level?:number;id?:string}[];
export function energyUse(watts:number,hours:number,days:number,rate:number):{kwh:number;cost:number}|null;
export function internalPath(path:unknown):boolean;
export function duePages<T extends {published:boolean;scheduled_for?:string|null}>(rows:T[],now:number):T[];
