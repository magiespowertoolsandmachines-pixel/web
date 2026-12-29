// Storefront icons: Hugeicons "stroke rounded" set (the icon family used by the Sellzy template).
// The drawings live in one shared file (made by scripts/build-icons.mjs); each icon on a page only points to it.
import {ICON_FILE,iconNames} from '../lib/icon-list.mjs';
export type StoreIconName=string;
export function StoreIcon({name,size=24,className,strokeWidth=1.6}:{name:string;size?:number;className?:string;strokeWidth?:number}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} className={className} aria-hidden="true"><use href={ICON_FILE+'#'+(name in iconNames?name:'box')}/></svg>}
const rules:[RegExp,string][]=[[/drill|bit/,'drill'],[/saw|planer|router|mitre|jig|recipro/,'saw'],[/weld/,'weld'],[/pump/,'pump'],[/solar/,'sun'],[/scale|weigh/,'scale'],[/vacuum|clean/,'vacuum'],[/salon/,'scissors'],[/incubator|egg/,'egg'],[/butcher/,'knife'],[/compressor|air|spray/,'air'],[/breaker|demol|hammer/,'hammer'],[/lithium|battery/,'battery'],[/generator/,'generator'],[/car-wash|washer/,'car'],[/electronic/,'plug'],[/grind|sander|polish/,'saw'],[/hand|socket|tool/,'wrench']];
export function categoryIcon(slug:string){return rules.find(([re])=>re.test(slug))?.[1]??'box'}
