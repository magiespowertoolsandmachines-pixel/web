import type {StoreProduct,StoreCategory} from './store.mjs';
export const mainProducts:readonly (readonly [string,readonly string[]])[];
export function plain(t:unknown):string;
export function short(t:unknown,max?:number):string;
export function productLine(p:StoreProduct,site:string):string;
export function mainProductLines(products:readonly StoreProduct[],site:string):string[];
export function categoryPrices(products:readonly StoreProduct[],categories:readonly StoreCategory[],slug:string):string;
export function shopAnswers(site:string):string[];
export function fullCatalogueLines(products:readonly StoreProduct[],site:string):string[];
