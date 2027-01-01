// Google and Facebook scripts are large. They start when the page is open (or at the first tap), so they never slow the page itself.
// Everything is still counted: gtag, dataLayer and fbq keep what happens before the scripts arrive and send it afterwards.
export const KITI_SITE='kd6f71f328629';
export function lateScripts(urls){
  return `!function(w,d){var n=0;function go(){if(n++)return;${JSON.stringify(urls)}.forEach(function(u){var s=d.createElement('script');s.async=!0;s.src=u;d.head.appendChild(s)})}d.readyState==='complete'?setTimeout(go,1):w.addEventListener('load',function(){setTimeout(go,1)});setTimeout(go,5000);['pointerdown','keydown'].forEach(function(e){w.addEventListener(e,go,{once:!0,capture:!0,passive:!0})})}(window,document);`;
}
/** Meta Pixel start code without its own script tag; the file itself is in the late list. */
export const PIXEL_START="!function(f){if(f.fbq)return;var n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[]}(window);fbq('init','228014485909424');fbq('track','PageView');";
export const PIXEL_FILE='https://connect.facebook.net/en_US/fbevents.js';
