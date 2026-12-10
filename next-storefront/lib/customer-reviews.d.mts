export const GCR_MERCHANT_ID:number;
export type OptIn={merchant_id:number;order_id:string;email:string;delivery_country:string;estimated_delivery_date:string};
export function estimatedDeliveryDate(from:string|number|Date,workingDays:number):string;
export function customerReviewsOptIn(o:{reference?:string;email?:string;paidAt?:string|null;deliveryMethod?:string},now?:number):OptIn|null;
export function optInScript(settings:OptIn):string;
