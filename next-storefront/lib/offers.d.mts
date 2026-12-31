export const COMBO:Readonly<{slug:string;path:string;name:string;price:number}>;
export type Landing=Readonly<{slug:string;tag:string;title:string;accent:string;lead:string;pick:string;products:string[];more:string;faq:[string,string]}>;
export const LANDINGS:readonly Landing[];
export function landingPath(slug:string):string;
