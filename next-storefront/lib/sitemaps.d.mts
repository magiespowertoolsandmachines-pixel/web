import type {StoreProduct,StoreCategory,StoreBrand} from './store.mjs';import type {Page} from './content.mjs';
export const SITEMAPS:string[];export const STATIC_PAGES:string[];
export function indexableProducts(products:StoreProduct[]):StoreProduct[];
export function indexableCategories(categories:StoreCategory[],products:StoreProduct[]):StoreCategory[];
export function indexableBrands(products:StoreProduct[],brands:StoreBrand[]):{name:string;slug:string;count:number;image:string|null}[];
export function indexablePages(pages:Page[]):Page[];
export function sitemapIndex():Promise<string>;
export function sitemap(name:string):Promise<string|null>;
