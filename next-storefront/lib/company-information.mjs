// Public information restored from the original Magies homepage and CMS page titles.
// No draft policy bodies, contact details, catalogue products or commercial claims are assumed.
const entries={
 about:{title:'About Us',description:'Magies Power Tools & Machines · Kenya.',group:'Company'},
 contact:{title:'Contact Us',description:'Customer support information will appear here once business contact details are confirmed.',group:'Company'},
 faqs:{title:'Frequently Asked Questions',description:'Answers to common questions will appear here after review.',group:'Customer resources'},
 'store-locations':{title:'Store Locations',description:'Confirmed store addresses and opening hours will appear here.',group:'Company'},
 'delivery-payments':{title:'Delivery and Payment Policy',description:'The approved policy has not yet been published.',group:'Customer resources'},
 'returns-refunds':{title:'Returns and Refund Policy',description:'The approved policy has not yet been published.',group:'Customer resources'},
 'returns-warranty':{title:'Returns & Warranty',description:'Approved returns and warranty information has not yet been published.',group:'Customer resources'},
 'warranty-policy':{title:'Warranty Policy',description:'The approved policy has not yet been published.',group:'Customer resources'},
 'privacy-policy':{title:'Privacy Policy',description:'The approved privacy notice has not yet been published.',group:'Company'},
 'terms-and-conditions':{title:'Terms and Conditions',description:'The approved terms have not yet been published.',group:'Company'},
 blog:{title:'Blog',description:'Original articles and updates from Magies.',group:'Resources'},
 'knowledge-centre':{title:'Knowledge Centre',description:'Educational articles and terminology.',group:'Resources'},
 glossary:{title:'Industry Glossary',description:'Reviewed definitions and catalogue terminology.',group:'Resources'},
 resources:{title:'Resources',description:'Articles, glossaries and educational resources.',group:'Resources'},
 calculators:{title:'Calculators',description:'General educational calculators.',group:'Resources'},
 'editorial-guidelines':{title:'Editorial Guidelines',description:'The approved editorial guidelines have not yet been published.',group:'Resources'}
};
export function companyPage(slug){return typeof slug==='string'&&Object.hasOwn(entries,slug)?{slug,...entries[slug]}:null}
export function companyPages(){return Object.keys(entries).map(companyPage)}
