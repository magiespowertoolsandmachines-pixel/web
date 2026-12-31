// Facebook ad pages at /order/<page>/. The pages are ready-made files in public/brand/order/p/.
// Prices come from the database (landing_prices), which reads the product, so they are changed in the admin.
// These numbers are only used when the database cannot be reached.
export const ORDER_PAGES=Object.freeze({
  'welding-generator':{"main":27999},
  'egg-incubator':{"64":11500,"128":14500,"192":19000,"256":22000,"320":26500},
  'water-pump':{"main":6000},
  'solar-pump':{"main":20300},
  'borehole-pump':{"main":23995},
  'petrol-pump':{"main":25500},
  'inverter-welder':{"main":15000},
  'total-combo':{"main":27000},
  'drill-grinder':{"main":12000},
  'cordless-drill':{"main":6800},
  'brushless-drill':{"main":9800},
  'pressure-washer':{"main":13500},
  'car-wash-machine':{"main":21000}
});
const ksh=n=>Math.round(n).toLocaleString('en-US');
/** Puts the prices in a page. A price that is missing or not a positive number keeps the saved one. */
export function fillPrices(html,page,live){
  const saved=ORDER_PAGES[page];
  return html.replace(/ZP([a-z0-9]+)Z/g,(_,key)=>{const n=Number(live?.[key]);return ksh(n>0?n:saved[key])});
}
