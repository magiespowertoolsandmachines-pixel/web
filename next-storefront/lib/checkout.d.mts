export class CheckoutError extends Error{}
export type CheckoutOrder={reference:string;amount:number;email:string|null;phone:string;name:string;lines:{name:string;qty:number;unit:number;upsell?:boolean}[]};
export type Upsell={id:string;slug:string;trigger:'always'|'category'|'product';triggerSlug:string|null;pitch:string;discount:number};
export function checkoutReady():boolean;
export function popupReady():boolean;
export function checkPopupCredentials():Promise<void>;
export function checkPopupOrder(order:CheckoutOrder):Promise<void>;
export function popupOptions(order:CheckoutOrder):{key:string;email:string;amount:number;currency:string;reference:string;phone:string;channels:string[];metadata:Record<string,unknown>};
export function siteOrigin():string;
export function createOrder(input:{items:unknown;customer:unknown;upsells:unknown;channel?:"paystack"|"whatsapp"}):Promise<CheckoutOrder&{delivery_method?:string;area?:string;address?:string;notes?:string}>;
export function startPayment(order:CheckoutOrder):Promise<{authorization_url:string;access_code:string;reference:string}>;
export function verifyAndRecord(reference:string):Promise<{state:'invalid'|'failed'|'pending'|'paid';reference?:string;amount?:number;channel?:string;recorded?:boolean;mismatch?:boolean;email?:string;paidAt?:string|null;deliveryMethod?:'pickup'|'delivery'}>;
export function validSignature(raw:string,signature:string|null):boolean;
export function loadUpsells():Promise<Upsell[]>;
export const WHATSAPP_NUMBER:string;
export function whatsappOrderMessage(o:CheckoutOrder&{delivery_method?:string;area?:string;address?:string;notes?:string}):string;
export function whatsappOrderUrl(o:CheckoutOrder&{delivery_method?:string;area?:string;address?:string;notes?:string}):string;
export function saveLead(lead:Record<string,unknown>):Promise<void>;
