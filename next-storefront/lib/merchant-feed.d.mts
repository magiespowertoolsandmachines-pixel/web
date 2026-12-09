import type {StoreProduct,StoreCategory} from './store.mjs';
type FeedProduct=StoreProduct&{id:string};
export function esc(value:unknown):string;
export function plainText(markdown:string):string;
export function clip(text:string,max:number):string;
export function money(amount:number):string;
export function feedSkipReason(p:FeedProduct):string|null;
export function feedItem(p:FeedProduct,opts:{site:string;categories?:StoreCategory[]}):string;
export function buildMerchantFeed(products:FeedProduct[],opts:{site:string;title:string;categories?:StoreCategory[]}):{xml:string;count:number;skipped:number};
