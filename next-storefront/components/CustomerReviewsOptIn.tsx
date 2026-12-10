import Script from 'next/script';
import {customerReviewsOptIn,optInScript} from '../lib/customer-reviews.mjs';
// Google Customer Reviews survey opt-in for a paid order. Renders nothing without a real customer email.
export function CustomerReviewsOptIn(props:{reference?:string;email?:string;paidAt?:string|null;deliveryMethod?:string}){
  const settings=customerReviewsOptIn(props);
  if(!settings)return null;
  return <>
    <script dangerouslySetInnerHTML={{__html:optInScript(settings)}}/>
    <Script src="https://apis.google.com/js/platform.js?onload=renderOptIn" strategy="afterInteractive"/>
  </>;
}
