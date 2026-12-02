export function readGallery(value:unknown):string[];
export function validGallery(value:unknown):boolean;
export function readSpecs(value:unknown):[string,string][];
export function packSpecs(entries:[string,string][]):Record<string,string>;
export function recordStatus(record:{sku?:string;published?:boolean}):string;
