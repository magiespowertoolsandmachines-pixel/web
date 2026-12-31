// Google needs product photos of at least 500 x 500 pixels from 31 January 2027. These stored photos are smaller, so the
// Google feed sends a copy with more white space around the product (never stretched), or a larger photo of the same product.
// The key is the stored photo: when staff upload a new photo in the admin, its address changes and the new photo is used.
const BUCKET='https://uqnwusplfgrziuhmvjwi.supabase.co/storage/v1/object/public/product-images/';
export const LARGER=Object.freeze({
 "maggies/100kg-weighing-scale-1.jpg": "/google-photos/100kg-weighing-scale-1.jpg",
 "maggies/receipt-scale-acs-1.jpg": "/google-photos/receipt-scale-acs-1.jpg",
 "maggies/dayliff-submersible-well-pump-dsd-3-7-1.png": "/google-photos/dayliff-submersible-well-pump-dsd-3-7-1.jpg",
 "maggies/ingco-1400watts-185mm-1.jpg": "/google-photos/ingco-1400watts-185mm-1.jpg",
 "maggies/1400watts-mitresaw-5000rpm-1.jpg": "/google-photos/1400watts-mitresaw-5000rpm-1.jpg",
 "maggies/water-pump-mhf15001-1.png": "/google-photos/water-pump-mhf15001-1.jpg",
 "maggies/water-pump-jp15008-ingco-1.png": "/google-photos/water-pump-jp15008-ingco-1.jpg",
 "maggies/electric-lawn-mower-lm383-1.png": "/google-photos/electric-lawn-mower-lm383-1.jpg",
 "maggies/inverter-mma-welding-machine-ing-mma2508-yellow-1.png": "/google-photos/inverter-mma-welding-machine-ing-mma2508-yellow-1.jpg",
 "maggies/battery-charger-ing-cb1501-yellow-1.png": "/google-photos/battery-charger-ing-cb1501-yellow-1.jpg",
 "maggies/jigsaw-800w-ingco-1.jpg": "/google-photos/jigsaw-800w-ingco-1.jpg",
 "maggies/ingco-steel-measuring-tape-8m-hsmt0808-1.jpg": "/google-photos/ingco-steel-measuring-tape-8m-hsmt0808-1.jpg",
 "maggies/ingco-hkts42941-1-41-2-94pcs-socket-set-1.jpg": "/google-photos/ingco-hkts42941-1-41-2-94pcs-socket-set-1.jpg",
 "maggies/ingco-offset-ring-spanner-set-hkspa3088-1.png": "/google-photos/ingco-offset-ring-spanner-set-hkspa3088-1.jpg",
 "maggies/ingco-safety-boots-414245-1.png": "/google-photos/ingco-safety-boots-414245-1.jpg",
 "catalogue/a005.webp": "/google-photos/a005.jpg",
 "maggies/cordless-drill-18v-with-2-batteries-meakida-1.png": "/google-photos/cordless-drill-18v-with-2-batteries-meakida-1.jpg",
 "maggies/salter-hanging-scale-1.jpg": "/google-photos/salter-hanging-scale-1.jpg",
 "maggies/100w-solarmax-solar-panel-1.jpg": "/google-photos/100w-solarmax-solar-panel-1.jpg",
 "maggies/solarmax-20a-digital-solar-charger-controller-dual-usb-1.jpg": "/google-photos/solarmax-20a-digital-solar-charger-controller-dual-usb-1.jpg",
 "maggies/total-battery-charger-12-24v-tbc1601-1.jpg": "/google-photos/total-battery-charger-12-24v-tbc1601-1.jpg",
 "maggies/total-1400w-electrc-mixer-td614006-1.jpg": "/google-photos/total-1400w-electrc-mixer-td614006-1.jpg",
 "maggies/1800w-total-rotary-hammer-sds-plusth118366-1.jpg": "/google-photos/1800w-total-rotary-hammer-sds-plusth118366-1.jpg",
 "maggies/ac20248-ingco-air-compressor-1.jpg": "https://uqnwusplfgrziuhmvjwi.supabase.co/storage/v1/object/public/product-images/cleaned/ac20248-ingco-air-compressor-1-clean.webp"
});
export function googlePhoto(src,site){
  const to=typeof src==='string'&&src.startsWith(BUCKET)?LARGER[src.slice(BUCKET.length)]:undefined;
  return !to?src:to.startsWith('/')?site+to:to;
}
