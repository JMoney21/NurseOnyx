create table public.nox_products (
 id int generated always as identity primary key,
 name text not null check(length(trim(name)) between 1 and 90),
 description text not null check(length(trim(description)) between 1 and 500),
 cents int not null check(cents between 0 and 99999999),
 category text not null check(category in ('Digital learning','Study materials','Simulation equipment','Software')),
 icon text not null check(icon in ('prep','book','med','kit','scan','monitor','cards')),
 published boolean not null default false,
 revision uuid not null default gen_random_uuid(),
 check(id<>1 or category='Digital learning')
);
alter table public.nox_products enable row level security;
revoke all on public.nox_products from public, anon, authenticated;
grant select on public.nox_products to anon, authenticated;
grant insert(name,description,cents,category,icon,published),update(name,description,cents,category,icon,published,revision),delete on public.nox_products to authenticated;
create policy storefront on public.nox_products for select to anon,authenticated using(published);
create policy store_owner on public.nox_products for all to authenticated
 using ((select public.nox_my_admin()->>'owner')='true')
 with check ((select public.nox_my_admin()->>'owner')='true');
insert into public.nox_products(name,description,cents,category,icon,published) values
('NCLEX-RN® Prep + QBank','Eight lessons, 2,000 practice questions with rationales, and an unfolding patient case.',4900,'Digital learning','prep',true),
('PharmMaster','200 medication study cards covering drug classes and nursing considerations.',4999,'Study materials','cards',true),
('Nursing School Survival Kit','Study guides, reference cards and dosage practice in one bundle.',19999,'Study materials','kit',true),
('Clinical Cards','Pocket-sized laminated clinical reference cards.',2499,'Study materials','cards',true),
('Dosage Mastery','Practice calculations with worked explanations.',2499,'Study materials','book',true),
('Pocket RN','Compact clinical reference guide.',2999,'Study materials','book',true),
('OnyxMed','Clearly labeled simulated medication packages and barcode labels.',14999,'Simulation equipment','med',true),
('OnyxScan','Barcode scanner for simulation workflows.',8999,'Simulation equipment','scan',true),
('OnyxMonitor','Dedicated simulation bedside display.',49999,'Simulation equipment','monitor',true),
('OnyxSkills','At-home clinical skills practice supplies.',12999,'Simulation equipment','kit',true),
('OnyxID','Simulation patient identification wristbands.',3999,'Simulation equipment','scan',true),
('ECG Learning Simulator','Interactive rhythm recognition practice.',2900,'Digital learning','monitor',true),
('NurseOnyx EHR','Hospital-style clinical simulation for nursing programs.',5000,'Software','monitor',true);
