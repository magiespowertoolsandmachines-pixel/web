import type {ReactNode} from 'react';
// Safe Markdown subset renderer for product descriptions written in the admin rich-text editor.
// Blocks: # / ## / ### headings, - / 1. lists, ![alt](https://…) images, | pipe | tables |, paragraphs.
// Inline: **bold**, *italic*, <u>underline</u>, `code`, [link](url). Never injects raw HTML.
export type RichBlock={kind:'h2'|'h3'|'p'|'ul'|'ol'|'img'|'table';text?:string;items?:string[];src?:string;alt?:string;id?:string;head?:string[];rows?:string[][]};
// Tables: Markdown pipe tables (| a | b | with a |---| row). HTML <table> markup from older or pasted
// content is converted to the same safe form (text, bold, italic and links only).
const ENT:Record<string,string>={amp:'&',lt:'<',gt:'>',quot:'"','#39':"'",apos:"'",nbsp:' '};
function htmlCell(h:string){return h.replace(/<br\s*\/?>/gi,' ').replace(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,(_,u,t)=>'['+t.replace(/<[^>]+>/g,'').trim()+']('+u+')').replace(/<\/?(strong|b)>/gi,'**').replace(/<\/?(em|i)>/gi,'*').replace(/<[^>]+>/g,'').replace(/&(#?\w+);/g,(m,e)=>ENT[e]??m).replace(/\|/g,'\\|').replace(/\s+/g,' ').trim()}
function htmlTables(s:string){return s.replace(/<table[\s\S]*?<\/table>/gi,t=>{const rows=[...t.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map(r=>[...r[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c=>htmlCell(c[1])));if(!rows.length)return '';const w=Math.max(...rows.map(r=>r.length));const line=(r:string[])=>'| '+Array.from({length:w},(_,i)=>r[i]??'').join(' | ')+' |';return '\n'+[line(rows[0]),'| '+Array(w).fill('---').join(' | ')+' |',...rows.slice(1).map(line)].join('\n')+'\n'})}
const cells=(line:string)=>{const t=line.trim().replace(/^\|/,'').replace(/(?<!\\)\|$/,'');const out:string[]=[];let cur='';for(let i=0;i<t.length;i++){if(t[i]==='\\'&&t[i+1]==='|'){cur+='\\|';i++;continue}if(t[i]==='|'){out.push(cur.trim());cur='';continue}cur+=t[i]}out.push(cur.trim());return out};
const DELIM=/^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/;
export function richBlocks(body:unknown):RichBlock[]{const out:RichBlock[]=[];const lines=htmlTables(String(body??'').replace(/\r/g,'')).split('\n');
  for(let i=0;i<lines.length;i++){const line=lines[i].trim();if(!line)continue;let m;
    if(line.startsWith('|')&&i+1<lines.length&&lines[i+1].trim().startsWith('|')){const group:string[]=[];while(i<lines.length&&lines[i].trim().startsWith('|')){group.push(lines[i].trim());i++}i--;
      const tb=group.filter(l=>!DELIM.test(l));const head=cells(tb[0]??'');const rows=tb.slice(1).map(cells).map(r=>head.map((_,k)=>r[k]??''));
      if(head.some(Boolean)){out.push({kind:'table',head,rows});continue}}
    if((m=line.match(/^(#{1,3})\s+(.+)$/))){out.push({kind:m[1].length===3?'h3':'h2',text:m[2],id:'section-'+i});continue}
    if((m=line.match(/^!\[([^\]]*)\]\((https:\/\/[^\s)]+)\)$/))){out.push({kind:'img',alt:m[1],src:m[2]});continue}
    const ul=/^[-*+]\s+(.+)$/,ol=/^\d+[.)]\s+(.+)$/;
    if(ul.test(line)||ol.test(line)){const re=ul.test(line)?ul:ol;const items:string[]=[];while(i<lines.length&&re.test(lines[i].trim())){items.push(lines[i].trim().match(re)![1]);i++}i--;out.push({kind:re===ul?'ul':'ol',items});continue}
    out.push({kind:'p',text:line})}
  return out}
const safeHref=(u:string)=>/^(https?:\/\/|\/|mailto:|tel:)/i.test(u)?u:null;
const ESC=/\\([\\`*_{}\[\]()#+\-.!>|~<])/g;const hide=(t:string)=>t.replace(ESC,(_,c:string)=>String.fromCharCode(0xE000+c.charCodeAt(0)));const show=(t:string)=>t.replace(/[\uE000-\uE0FF]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xE000));
function inline(raw:string,key='i'):ReactNode[]{return walk(hide(raw),key)}
function walk(text:string,key:string):ReactNode[]{const out:ReactNode[]=[];const re=/(\*\*[^*]+\*\*|__[^_]+__|<u>.+?<\/u>|`[^`]+`|\[[^\]]+\]\((?:[^\s()]|\([^\s()]*\))+\)|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;let last=0,m:RegExpExecArray|null,n=0;
  const plain=(s:string)=>show(s);
  while((m=re.exec(text))){if(m.index>last)out.push(plain(text.slice(last,m.index)));const t=m[0],k=key+'-'+n++;
    if(t.startsWith('**')||t.startsWith('__'))out.push(<strong key={k}>{walk(t.slice(2,-2),k)}</strong>);
    else if(t.startsWith('<u>'))out.push(<u key={k}>{walk(t.slice(3,-4),k)}</u>);
    else if(t.startsWith('`'))out.push(<code key={k}>{show(t.slice(1,-1))}</code>);
    else if(t.startsWith('[')){const mm=t.match(/^\[([^\]]+)\]\((.+)\)$/)!;const href=safeHref(show(mm[2]));out.push(href?<a key={k} href={href} {...(/^https?:/i.test(href)&&!href.includes('magiespowertoolsandmachines.co.ke')?{target:'_blank',rel:'noopener noreferrer'}:{})}>{walk(mm[1],k)}</a>:plain(mm[1]))}
    else out.push(<em key={k}>{walk(t.slice(1,-1),k)}</em>);last=m.index+t.length}
  if(last<text.length)out.push(plain(text.slice(last)));return out}
// altFallback: the product name or page title, used when an image in the text has no alt text of its own.
export function RichText({blocks,altFallback=''}:{blocks:RichBlock[];altFallback?:string}){let n=0;const altFor=(a?:string)=>{n++;return (a||'').trim()||(altFallback?altFallback+(n>1?' image '+n:''):'')};return <>{blocks.map((b,i)=>b.kind==='h2'?<h2 key={i} id={b.id}>{inline(b.text!)}</h2>:b.kind==='h3'?<h3 key={i} id={b.id}>{inline(b.text!)}</h3>:b.kind==='ul'?<ul key={i} className="pdp-list">{b.items!.map((x,j)=><li key={j}>{inline(x)}</li>)}</ul>:b.kind==='ol'?<ol key={i} className="pdp-list pdp-ol">{b.items!.map((x,j)=><li key={j}>{inline(x)}</li>)}</ol>:b.kind==='table'?<div key={i} className="rt-table-wrap" role="region" aria-label="Table" tabIndex={0}><table className="rt-table"><thead><tr>{b.head!.map((h,j)=><th key={j} scope="col">{inline(h)}</th>)}</tr></thead><tbody>{b.rows!.map((r,j)=><tr key={j}>{r.map((c,k)=><td key={k}>{inline(c)}</td>)}</tr>)}</tbody></table></div>:b.kind==='img'?/* eslint-disable-next-line @next/next/no-img-element */<img key={i} src={b.src} alt={altFor(b.alt)} loading="lazy" className="pdp-inline-img"/>:<p key={i}>{inline(b.text!)}</p>)}</>}
