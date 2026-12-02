export type Page={slug:string;title:string;body:string;published:boolean;meta_title?:string;meta_description?:string};
export function allowedSlug(slug:unknown):boolean;
export function approvedPage(row:unknown,slug:string):Page|null;
export function bodyBlocks(body:unknown):{kind:'heading'|'text';level?:number;text:string;id?:string}[];
export function loadPage(slug:string):Promise<Page|null>;
