-- Explicit demonstration fixtures only. Never publish as real inventory.
insert into public.products(name,slug,sku,category_id,description,short_description,price,stock,published,noindex,featured,verified_best_seller)
select v.name,v.slug,v.sku,c.id,v.description,'Sample record for catalogue testing only.',v.price,v.stock,false,true,false,false
from (values
('DEMO — Workshop Storage Box','demo-storage-box','DEMO-CAT-001','generic','DEMONSTRATION ONLY. Plastic storage container with a carry handle. Price and stock are fictional test values.',1250,24),
('DEMO — Small Parts Organizer','demo-parts-organizer','DEMO-CAT-002','generic','DEMONSTRATION ONLY. Compartment organizer for general workshop supplies. Price and stock are fictional test values.',850,15),
('DEMO — Canvas Tool Bag','demo-canvas-bag','DEMO-CAT-003','generic','DEMONSTRATION ONLY. Fabric storage bag with multiple pockets. Price and stock are fictional test values.',1800,7),
('DEMO — Plastic Storage Bin','demo-storage-bin','DEMO-CAT-004','generic','DEMONSTRATION ONLY. Stackable storage container. Price and stock are fictional test values.',450,40),
('DEMO — Measuring Tape','demo-measuring-tape','DEMO-CAT-005','hand-tools','DEMONSTRATION ONLY. General-purpose measuring accessory. Price and stock are fictional test values.',350,30),
('DEMO — Spirit Level','demo-spirit-level','DEMO-CAT-006','hand-tools','DEMONSTRATION ONLY. Manual levelling reference accessory. Price and stock are fictional test values.',750,12),
('DEMO — Measuring Ruler','demo-measuring-ruler','DEMO-CAT-007','hand-tools','DEMONSTRATION ONLY. Straight measuring ruler. Price and stock are fictional test values.',250,3),
('DEMO — Digital Parcel Scale','demo-parcel-scale','DEMO-CAT-008','weighing-scales','DEMONSTRATION ONLY. Digital display weighing scale for general parcels. Price and stock are fictional test values.',3200,9),
('DEMO — Digital Kitchen Scale','demo-kitchen-scale','DEMO-CAT-009','weighing-scales','DEMONSTRATION ONLY. Compact household weighing scale. Price and stock are fictional test values.',1100,0),
('DEMO — Desktop Cable Organizer','demo-cable-organizer','DEMO-CAT-010','generic','DEMONSTRATION ONLY. Reusable cable management accessory. Price and stock are fictional test values.',300,20),
('DEMO — Storage Label Set','demo-storage-labels','DEMO-CAT-011','generic','DEMONSTRATION ONLY. Labels for organizing storage containers. Price and stock are fictional test values.',200,5),
('DEMO — Microfibre Cleaning Cloth Set','demo-cleaning-cloths','DEMO-CAT-012','generic','DEMONSTRATION ONLY. Reusable cleaning cloth set. Price and stock are fictional test values.',500,18)
) as v(name,slug,sku,category_slug,description,price,stock)
join public.categories c on c.slug=v.category_slug
on conflict(sku) do nothing;
