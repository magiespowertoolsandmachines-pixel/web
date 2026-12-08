import type {RichBlock} from '../components/RichText';
export type LinkTarget={href:string;phrases:string[];kind:'category'|'brand'|'tool';caseSensitive?:boolean};
export function linkTargets(input:{categories?:{slug:string;name:string}[];brands?:{slug:string;name:string}[]}):LinkTarget[];
export function autoLink(blocks:RichBlock[],targets:LinkTarget[],options?:{max?:number;exclude?:string[];avoid?:string[]}):RichBlock[];
