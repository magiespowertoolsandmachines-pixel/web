import type {StoreProduct,StoreCategory} from './store.mjs';
type FeedProduct=StoreProduct&{id:string};
export const SHIPPING:{country:string;service:string;price:number};
export function esc(value:unknown):string;
export function plainText(markdown:string):string;
export function productFacts(markdown:string):string;
export function clip(text:string,max:number):string;
export function money(amount:number):string;
export const FEED_EXCLUDED_BRANDS:ReadonlySet<string>;
export function feedSkipReason(p:FeedProduct):string|null;
export function feedItem(p:FeedProduct,opts:{site:string;categories?:StoreCategory[]}):string;
export function buildMerchantFeed(products:FeedProduct[],opts:{site:string;title:string;categories?:StoreCategory[]}):{xml:string;count:number;skipped:number};

export function specificationDetails(specs:StoreProduct['specs'],copy?:string):string[];
export function detailedDescription(copy:string,specs:StoreProduct['specs'],max?:number):string;
