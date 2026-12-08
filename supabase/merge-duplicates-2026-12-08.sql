-- Duplicate products merged 2026-12-08: copies set to Draft (not deleted), photos added to the kept product's gallery,
-- and 301 redirects recorded (also in next-storefront/next.config.ts). To undo one: set published=true on the copy.
with plan(drop_id,keep_id,drop_slug,keep_slug) as (values
('2fb11c7d-728d-4a1b-a9c2-2d005dde5a81'::uuid,'49087f5d-523e-40be-b5c4-dd5964349fbb'::uuid,'coofix-safety-bootssize-41','coofix-safety-boots'),
('51ebc820-393f-469d-8b40-fa04e6637d1f'::uuid,'c7ede7e3-1d58-4f50-9e3e-35bbf870889c'::uuid,'heavy-duty-50l-aico-wet-and-dry-vacuum-cleaner','aico-avc-50l-wet-and-dry-vacuum-cleaner-50-litres'),
('9824945d-85c9-4fae-a42a-e82ab93de88b'::uuid,'897ba169-ab61-4be7-a2bc-db4219a71d6e'::uuid,'acs-30kg-digital-weighing-scale','generic-acs-30kg-digital-weighing-scale'),
('a174f70e-72fc-4187-8112-d640fb1d8eef'::uuid,'89268df6-b150-45ef-9a48-32fb610121e7'::uuid,'ingco-grinder-angle-machine-2400w','angle-grinder-machine-2400w-ingco'),
('4cb7d7cc-2ef0-4ba3-aa26-7e4fa20334a0'::uuid,'1f2401fa-4dcb-4b97-8bc3-f95ae032df01'::uuid,'ingco-grinder-angle-machine-3000w','ingco-angle-grinder-3000w'),
('2813450d-2acd-46cb-987a-f3a234db29d7'::uuid,'7f590950-7da5-44a7-a271-5c590b89e099'::uuid,'auto-air-compressor-ingco','ingco-auto-air-compressor'),
('230d5ee9-bbb6-4a31-9451-e6534722f0e5'::uuid,'a2d0c500-ecfe-452a-914b-60456c4c302b'::uuid,'rotary-sander-450w-total','total-450w-rotary-sander-tf2041506'),
('42686c8e-7291-4c3f-a394-6d8ba8df8ade'::uuid,'2feb7948-de0b-403e-b383-0fbed46ada4e'::uuid,'total-sybmersible-pump-clean-water-550w-twp65506','total-550w-submersible-pump-clean-water-twp65506'),
('d3f0db05-4bbf-4383-849f-0bc4b8f16c4b'::uuid,'335a0da7-f987-492f-a16f-70ccec4f2fb4'::uuid,'coofix-impact-drill-cf-id008','coofix-impact-drill-800w-cf-id008'),
('17ab5a9a-0eb2-4204-8cb9-ed9916ede4a7'::uuid,'335a0da7-f987-492f-a16f-70ccec4f2fb4'::uuid,'coofix-impact-drill-cf-id008-2','coofix-impact-drill-800w-cf-id008'),
('bb26860f-d9b4-4c53-9490-19ad397be700'::uuid,'335a0da7-f987-492f-a16f-70ccec4f2fb4'::uuid,'coofix-drill-710w-cf-id008','coofix-impact-drill-800w-cf-id008'),
('4c1acead-36fc-4971-a090-286de26b718f'::uuid,'2fd34800-7806-4b3d-b0a5-c63ed1cd55b8'::uuid,'angle-grinder-710w-cf-ag012','coofix-angle-grinder-750w-cf-ag012'),
('0382081e-5272-4642-a87c-9dd691967035'::uuid,'43de8f97-4f86-410f-9763-2b64ef5ab66a'::uuid,'offset-ring-spanner-set-ingco-hkspa3088','ingco-offset-ring-spanner-set-hkspa3088')),
imgs as (select pl.keep_id, jsonb_agg(distinct d.image_url) filter (where coalesce(d.image_url,'')<>'') add from plan pl join products d on d.id=pl.drop_id group by pl.keep_id),
g as (update products k set gallery=(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select distinct x from jsonb_array_elements(coalesce(k.gallery,'[]'::jsonb)||imgs.add) x where x #>> '{}' <> coalesce(k.image_url,'') limit 20) s) from imgs where k.id=imgs.keep_id returning k.id),
dr as (update products d set published=false from plan pl where d.id=pl.drop_id returning d.id),
rd as (insert into seo_redirects(source_path,destination_path,enabled) select '/product/'||drop_slug||'/','/product/'||keep_slug||'/',true from plan on conflict (source_path) do nothing returning id)
select (select count(*) from g) galleries,(select count(*) from dr) drafted,(select count(*) from rd) redirects;