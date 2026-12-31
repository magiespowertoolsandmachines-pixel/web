import type {StoreProduct,StoreCategory} from './store.mjs';
export type PriceList={slug:string;name:string;categories:string[];inside:string;brands:readonly string[];path:string;pdf:string};
export type PdfInfo={date:string;iso:string;products:number;pages:number;size:string};
export const priceLists:readonly PriceList[];
export const totalList:PriceList;
export function pdfInfo(slug:string):PdfInfo|null;
export function pdfUrl(list:PriceList):string;
export function now(p:StoreProduct):number;
export function listGroups(list:PriceList,products:readonly StoreProduct[],categories:readonly StoreCategory[]):{name:string;slug:string;items:StoreProduct[]}[];
export function priceRange(items:readonly StoreProduct[]):[number,number]|null;

export const categoryLists:readonly PriceList[];
export const brandLists:readonly PriceList[];
export function listForBrand(slug:string):PriceList|undefined;
