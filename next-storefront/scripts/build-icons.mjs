// Writes every storefront icon into one small file (public/brand/icons-v1.svg), so pages only point to a drawing instead of repeating it.
// Run "node scripts/build-icons.mjs" after changing the icon list in lib/icon-list.mjs. Raise the version in both files when a drawing changes.
import {writeFileSync} from 'node:fs';import * as set from '@hugeicons/core-free-icons';import {iconNames,ICON_FILE} from '../lib/icon-list.mjs';
const attr=k=>k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
const symbols=Object.entries(iconNames).map(([id,name])=>{const icon=set[name];if(!icon)throw Error('Missing icon '+name);
  // Dimmed parts are drawn first. Line colour and width come from the page.
  const parts=[...icon].sort(([,a],[,b])=>b.opacity!==undefined?1:a.opacity!==undefined?-1:0);
  return `<symbol id="${id}" viewBox="0 0 24 24">${parts.map(([tag,a])=>`<${tag} ${Object.entries(a).filter(([k])=>!['key','stroke','strokeWidth'].includes(k)).map(([k,v])=>`${attr(k)}="${v}"`).join(' ')}/>`).join('')}</symbol>`});
writeFileSync(new URL('../public'+ICON_FILE,import.meta.url),`<svg xmlns="http://www.w3.org/2000/svg">${symbols.join('')}</svg>\n`);
console.log(symbols.length+' icons written');
