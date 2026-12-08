# Customer-facing copy for the company & policy pages (Dec 2026 rewrite).
# Run: python3 supabase/policy-pages-2026-12-08.py  -> prints SQL that updates the pages table.
PAGES = {
"about": ("About Magies Power Tools & Machines", "Magies Power Tools & Machines, River Road Nairobi: genuine power tools, welding machines, water pumps and business machines delivered across Kenya.",
"""Magies Power Tools & Machines is a tools and equipment shop on **River Road, Nairobi**. We supply contractors, fundis, workshops, farmers, salons, butcheries and homeowners with genuine tools and machines — and we deliver to every county in Kenya.
## What we sell
- **Power tools:** drills, angle grinders, saws, sanders, routers, planers, heat guns and breakers
- **Welding & power:** welding machines, generators, solar systems and accessories
- **Water & cleaning:** water pumps, pressure washers, vacuum cleaners and air compressors
- **Hand tools & safety:** socket and spanner sets, measuring tools, spray guns and protective wear
- **Machines for business:** weighing scales, butchery equipment, salon equipment, egg incubators and farm machinery
## Brands we stock
We stock trusted brands such as Ingco, Total, Coofix, Aico, Edon, Kzubr, Hisaki, Royce and Makita. See every brand on our [Shop by Brand](/brands/) page.
## Why customers buy from Magies
- **Genuine products** with warranty where the brand provides it
- **Clear prices in Kenya shillings** on every product
- **Pay with M-Pesa** or cash at the shop
- **Countrywide delivery** from Nairobi to your county
- **Honest advice** — tell us the job and we will recommend the right machine
## Visit or contact us
Our shop is on River Road, Nairobi, and is open daily. Call [+254 728 901605](tel:+254728901605) or WhatsApp [+254 719 497008](https://wa.me/254719497008) for prices, stock and delivery."""),

"knowledge-centre": ("Knowledge Centre", "Buying guides and practical tips for power tools, welding machines, water pumps, generators and weighing scales in Kenya.",
"""Practical guides to help you choose, use and look after your tools and machines. Not sure what you need? [Ask us on WhatsApp](https://wa.me/254719497008) — we are happy to advise.
## Choosing a drill
- **Cordless drill/driver:** screws, furniture and light drilling in wood and metal.
- **Impact (hammer) drill:** drilling into brick and block walls for plugs and fittings.
- **Rotary hammer (SDS):** concrete, chasing and heavy masonry work.
Browse all [drills](/product-category/drills/).
## Choosing an angle grinder
Small 115 mm (4½") grinders suit cutting and light grinding; 180–230 mm (7–9") grinders suit heavy cutting of steel, stone and concrete. Always use a guard and a disc rated for the grinder's speed. Browse [grinders](/product-category/grinders/).
## Choosing a water pump
Match the pump to **total head** (vertical lift plus pipe losses) and **flow** (litres per minute). Use a surface or booster pump for tanks and pressure, and a submersible pump for boreholes and deep wells. Browse [water pumps](/product-category/water-pumps/).
## Choosing a welding machine
For general fabrication with 2.5–3.2 mm electrodes, a 200–250 A inverter welder is a good start; heavier work with 4 mm electrodes needs 300 A and above. Check that your power supply can carry the load. Browse [welding machines](/product-category/welding-machines/).
## Sizing a generator
Add up the running watts of everything you will power at once, then allow extra for motors that draw more power when starting. Our [electricity consumption calculator](/electricity-consumption-calculator/) helps you work it out.
## Looking after your tools
- Use the correct voltage and a good extension cable.
- Keep air vents clean and let tools cool after long use.
- Replace worn carbon brushes, blades, discs and bits early.
- Store tools dry and in their cases.
## More resources
Product manuals and data sheets are in our [reference library](/reference-library/)."""),

"delivery-payments": ("Delivery & Payment", "How Magies delivers tools and machines across Kenya and the ways you can pay, including M-Pesa.",
"""We deliver across Kenya from our shop on River Road, Nairobi. Here is how ordering, delivery and payment work.
## How to order
1. Add products to your cart, or tap **WhatsApp** on any product.
2. Send us your order and delivery location on WhatsApp (+254 719 497008) or call +254 728 901605.
3. We confirm stock, the final price and the delivery cost before you pay.
## Delivery within Nairobi
Orders within Nairobi and its surroundings are delivered by rider, usually the same day or the next day after payment is confirmed.
## Delivery upcountry
We send orders to all counties through reliable courier and parcel services, usually within 1–3 working days. We share the tracking or parcel details once your order is dispatched.
## Delivery charges
Delivery cost depends on your location and the size and weight of the item. We always tell you the delivery cost before you pay. You can also collect your order from our River Road shop at no charge.
## Payment methods
- **M-Pesa** — we confirm our payment details with your order
- **Cash** when you buy or collect at the shop
- **Bank transfer** for larger or business orders
## Stay safe when paying
Only pay to the payment details we confirm with your order from our official numbers. We will never ask for your M-Pesa PIN, passwords or one-time codes.
## When your order arrives
Check the item when you receive it. If anything is wrong, damaged or missing, contact us as soon as possible (within 7 days) — see our [Returns & refunds](/returns-refunds/) policy."""),

"returns-refunds": ("Returns & Refunds", "How to return a wrong, damaged or faulty item bought from Magies and how refunds and exchanges work.",
"""We want you to be happy with every tool you buy. If something is not right, we will sort it out.
## Wrong, damaged or faulty on arrival
If you receive the wrong item, or an item that is damaged or does not work, tell us within **7 days** of receiving it. Send your order details and a photo or short video on WhatsApp (+254 719 497008). After we check the item we will **replace it, repair it or refund you**.
## Changed your mind
You can exchange an item within **7 days** if it is **unused, complete and in its original packaging** with the receipt. Items that have been used, fitted or damaged cannot be exchanged for change of mind.
## Items we cannot accept back
- Used consumables such as discs, blades, bits, electrodes and filters
- Items damaged by misuse, wrong voltage or poor handling
- Items specially ordered or cut to size for you
## How to return an item
1. Contact us on WhatsApp or call +254 728 901605 before sending anything back.
2. Bring the item to our River Road shop, or send it using the method we agree.
3. We inspect the item and confirm the outcome, usually within 2 working days.
## Refunds
Approved refunds are paid to the M-Pesa number or account you paid from, normally within 7 working days of approval. Delivery charges are refunded when the return is due to our mistake or a faulty item.
## Your rights
This policy does not affect your rights under Kenyan consumer protection law. For faults that appear later, see our [Warranty policy](/warranty-policy/)."""),

"warranty-policy": ("Warranty Policy", "How warranty works on power tools and machines bought from Magies Power Tools & Machines, and how to make a claim.",
"""Many of the tools and machines we sell come with a warranty from the brand or supplier. The warranty period for your item is shown on the product page or your receipt.
## What the warranty covers
Faults caused by defects in materials or manufacturing during the warranty period. We will repair the item or, if it cannot be repaired, replace it.
## What is not covered
- Normal wear parts such as carbon brushes, blades, discs, bits, chucks, cables and batteries
- Damage from misuse, overloading, dropping, water or dust
- Damage from wrong voltage, power surges or a poor generator supply
- Items opened or repaired by someone other than us or an approved service centre
- Missing receipt or tampered serial number
## How to make a claim
1. Keep your receipt — it is your proof of purchase and warranty date.
2. WhatsApp us (+254 719 497008) with your receipt and a photo or video of the problem.
3. Bring the item to our River Road shop, or send it the way we agree.
4. We check the item and let you know the outcome and how long a repair will take.
## Tips to protect your warranty
Read the manual before first use, use the correct voltage, do not overload the tool and keep it clean and dry.
## Your rights
This warranty is in addition to your rights under Kenyan consumer protection law. For items that are wrong or damaged on arrival, see [Returns & refunds](/returns-refunds/)."""),

"privacy-policy": ("Privacy Policy", "How Magies Power Tools & Machines collects, uses and protects your personal information, in line with Kenya's Data Protection Act, 2019.",
"""This policy explains what personal information Magies Power Tools & Machines collects, why we collect it and how we protect it, in line with Kenya's **Data Protection Act, 2019**.
## Information we collect
- **Account details:** your name, email address and password when you create an account
- **Order details:** the products you order, your phone number and delivery location
- **Messages:** what you send us by WhatsApp, phone or email
- **Basic technical data:** such as your device and browser type, used to keep the website secure and working
## How we use your information
- To process, deliver and support your orders
- To manage your account and keep it secure
- To answer your questions and give you after-sales and warranty support
- To send you offers only when you have asked to receive them
## Who we share it with
We share only what is needed with delivery partners and payment providers to complete your order, and with trusted technology providers that run our website, data storage and emails on our behalf under strict confidentiality. **We never sell your personal information.**
## Cookies and browser storage
We use essential browser storage to keep you signed in and to remember your cart. We do not use it for advertising.
## How long we keep it
We keep your information only as long as needed for your orders, warranty support and our legal and accounting obligations.
## Security
We protect your information with secure connections and restricted access. Never share your password, M-Pesa PIN or one-time codes with anyone — we will never ask for them.
## Your rights
You can ask to see, correct or delete your personal information, or object to how we use it. Contact us on +254 728 901605 or WhatsApp +254 719 497008. You can also contact the Office of the Data Protection Commissioner (ODPC).
## Changes to this policy
We may update this policy from time to time. The latest version is always on this page."""),

"terms-and-conditions": ("Terms & Conditions", "The terms for using the Magies Power Tools & Machines website and buying from Magies.",
"""These terms apply when you use this website or buy from Magies Power Tools & Machines, River Road, Nairobi. By using the website or placing an order you agree to them.
## Products and prices
Prices are in Kenya shillings. We work hard to keep prices, stock and descriptions accurate, but errors can happen. If a price or detail is wrong, we will tell you before you pay and you can choose to continue or cancel. Product photos are for illustration and packaging may differ.
## Placing an order
Your order is confirmed only after we confirm stock, price and delivery cost and receive your payment. We may decline an order — for example if an item is out of stock — and will refund any payment in full.
## Delivery and payment
Delivery and payment are explained in our [Delivery & payment](/delivery-payments/) policy. Risk passes to you when the item is delivered to you or collected.
## Returns and warranty
Our [Returns & refunds](/returns-refunds/) and [Warranty policy](/warranty-policy/) explain what to do if something is wrong with your item.
## Your account
Keep your login details private and give us accurate information. You are responsible for activity on your account. Do not misuse the website or try to access it without permission.
## Safe use of tools
Read and follow the manufacturer's instructions and safety warnings, and use the right protective equipment. We are not responsible for injury or damage caused by misuse.
## Website content
Text, photos and logos on this website belong to Magies or the brand owners and may not be copied without permission.
## Your rights and the law
Nothing in these terms limits your rights under Kenyan consumer law. These terms are governed by the laws of Kenya.
## Contact
Questions? Call +254 728 901605 or WhatsApp +254 719 497008."""),
}

if __name__ == "__main__":
    for slug, (title, desc, body) in PAGES.items():
        q = lambda s: "$mg$" + s + "$mg$"
        print(f"update pages set title={q(title)}, meta_title={q(title+' | Magies')}, meta_description={q(desc)}, body={q(body)}, modified_at=now() where slug={q(slug)};")
