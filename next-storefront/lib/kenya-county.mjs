// Approximate county from an internet address. The address is used in memory only: it is never stored, logged or returned.
// IP Geolocation by DB-IP (https://db-ip.com), CC BY 4.0.
import {COUNTIES,V4,V6} from './kenya-counties-data.mjs';
const big=s=>{let n=0n;for(const c of s)n=n*36n+BigInt(parseInt(c,36));return n};
let v4,v6;
function load(text){let at=0n;return text.split(' ').map(x=>{const [gap,len,i]=x.split('.');at+=big(gap);return [at,at+big(len),parseInt(i,36)]})}
function find(list,n){let lo=0,hi=list.length-1;while(lo<=hi){const m=(lo+hi)>>1,r=list[m];if(n<r[0])hi=m-1;else if(n>r[1])lo=m+1;else return COUNTIES[r[2]]}return ''}
function parse4(s){const p=s.split('.');if(p.length!==4||p.some(x=>!/^\d{1,3}$/.test(x)||+x>255))return null;return p.reduce((n,x)=>n*256n+BigInt(x),0n)}
function parse6(s){if(!/^[0-9a-f:]+$/i.test(s)||s.split('::').length>2)return null;const [a,b]=s.split('::'),l=a?a.split(':'):[],r=b?b.split(':'):[];if(b===undefined?l.length!==8:l.length+r.length>7)return null;const all=[...l,...Array(8-l.length-r.length).fill('0'),...r];if(all.some(x=>!/^[0-9a-f]{1,4}$/i.test(x)))return null;return all.slice(0,4).reduce((n,x)=>n*65536n+BigInt(parseInt(x,16)),0n)}
export function countyOf(address){
  const s=String(address||'').trim().replace(/^::ffff:(?=\d+\.)/i,'');
  const four=parse4(s);if(four!==null)return find(v4??=load(V4),four);
  const six=parse6(s);return six===null?'':find(v6??=load(V6),six);
}
/** County for a request that came through Cloudflare. "Outside Kenya" when Cloudflare says so, empty when unknown. */
export function visitorCounty(headers){
  const country=headers.get('cf-ipcountry')||'';if(country&&!['KE','XX','T1'].includes(country))return 'Outside Kenya';
  return countyOf(headers.get('cf-connecting-ip')||(headers.get('x-forwarded-for')||'').split(',')[0]);
}
