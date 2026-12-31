export const orderStatuses:readonly (readonly [string,string])[];
export const paymentStatuses:readonly (readonly [string,string])[];
export function orderTotal(lines:{quantity:string|number;unit_price:string|number}[]):number;
export function phoneLocal(v:unknown):string;
export function orderSearch(q:string):string;
export function deletedText(r:unknown):string;
export function sourceLabel(v:unknown):string;
