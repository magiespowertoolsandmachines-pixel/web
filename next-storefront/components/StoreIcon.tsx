// Simple line icons drawn for the Magies storefront (no third-party icon assets).
const paths:Record<string,React.ReactNode>={
  truck:<><path d="M2 6h11v9H2zM13 9h4l3 3v3h-7z"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/></>,
  phone:<><rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M10.5 18.5h3"/></>,
  call:<path d="M5 3.5h3.2l1.6 4.2-2 1.4a11 11 0 0 0 7.1 7.1l1.4-2 4.2 1.6V19a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.7 2 2 0 0 1 5 3.5Z"/>,
  shield:<><path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6z"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/></>,
  chat:<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm-3.4 5.5c.3-.6.6-.6.9-.6h.6c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.5.6c-.1.2-.2.3 0 .6a7 7 0 0 0 3.3 2.9c.3.1.4.1.6-.1l.7-.9c.2-.2.4-.2.6-.1l1.9.9c.3.1.4.3.4.5 0 .5-.2 1.4-1.2 1.9-1 .5-2.3.3-4.3-.7a10 10 0 0 1-3.6-3.6c-.8-1.4-.8-2.6-.4-3.4Z"/>,
  search:<><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
  user:<><circle cx="12" cy="8" r="3.5"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
  menu:<path d="M3 6h18M3 12h18M3 18h18"/>,
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  pin:<><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></>,
  mail:<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/></>,
  drill:<><path d="M3 7h11v5H3zM14 8.5h4M18 9.5h3"/><path d="M6 12l-1.5 8h4l1-8"/></>,
  saw:<><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></>,
  weld:<><path d="M4 20 14 10"/><path d="m14 10 3-3 2 2-3 3z"/><path d="M18 14l1.5 1M20 11h1.5M15 17l.5 1.5"/></>,
  pump:<><rect x="8" y="3" width="8" height="13" rx="2"/><path d="M12 16v5M9 21h6M8 7h8"/></>,
  sun:<><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></>,
  scale:<><path d="M12 3v18M7 21h10M4 7h16"/><path d="m4 7-2.5 6a3 3 0 0 0 5 0zM20 7l-2.5 6a3 3 0 0 0 5 0z"/></>,
  wrench:<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 0-2-2Z"/>,
  plug:<><path d="M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5"/></>,
  vacuum:<><rect x="5" y="8" width="10" height="12" rx="3"/><path d="M15 12h3a2 2 0 0 1 2 2v6M8 8V5a2 2 0 0 1 2-2h4"/></>,
  scissors:<><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.2 8.2 20 20M8.2 15.8 20 4"/></>,
  egg:<path d="M12 3c3.5 0 6.5 5.5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3Z"/>,
  knife:<><path d="M3 21 16 8l2 2L8 20z"/><path d="m16 8 3-3a2 2 0 0 1 2 2l-3 3"/></>,
  air:<><path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8"/></>,
  hammer:<><path d="M14 4l6 6-3 3-6-6zM11 7 3 15l3 3 8-8"/></>,
  battery:<><rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M7 10v4M11 10v4"/></>,
  box:<><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/></>,
  generator:<><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M13 8l-3 4h4l-3 4"/></>,
  car:<><path d="M4 16v-4l2-5h12l2 5v4z"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/></>
};
export function StoreIcon({name,size=24,className}:{name:string;size?:number;className?:string}){const solid=name==='chat';return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" className={className} fill={solid?'currentColor':'none'} stroke={solid?'none':'currentColor'} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]??paths.box}</svg>}
const rules:[RegExp,string][]=[[/drill|bit/,'drill'],[/saw|planer|router|mitre|jig|recipro/,'saw'],[/weld/,'weld'],[/pump/,'pump'],[/solar/,'sun'],[/scale|weigh/,'scale'],[/vacuum|clean/,'vacuum'],[/salon/,'scissors'],[/incubator|egg/,'egg'],[/butcher/,'knife'],[/compressor|air|spray/,'air'],[/breaker|demol|hammer/,'hammer'],[/lithium|battery/,'battery'],[/generator/,'generator'],[/car-wash|washer/,'car'],[/electronic/,'plug'],[/grind|sander|polish/,'saw'],[/hand|socket|tool/,'wrench']];
export function categoryIcon(slug:string){return rules.find(([re])=>re.test(slug))?.[1]??'box'}
