export function parseCsv(text:string):Record<string,string>[];
export function validateRows(rows:Record<string,string>[],mode:string):Record<string,string|number|boolean>[];
export function csvCell(value:unknown):string;
export function encodeCsv(rows:Record<string,unknown>[],columns:string[]):string;
