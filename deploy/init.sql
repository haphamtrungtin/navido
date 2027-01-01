\set ON_ERROR_STOP on
\getenv reader_password READER_PASSWORD
begin;
create role navido_reader login password :'reader_password';
create schema navido;
create table navido.categories (
  id text primary key,
  name jsonb not null check (name->>'vi' <> ''),
  sort_order integer not null unique
);
create table navido.items (
  id text primary key,
  category_id text not null references navido.categories,
  name jsonb not null check (name->>'vi' <> ''),
  price_vnd integer not null check (price_vnd > 0),
  description jsonb not null,
  image_path text,
  option_groups jsonb not null default '[]',
  source_page text not null,
  sort_order integer not null,
  published boolean not null default false,
  available boolean not null default true
);

create temporary table seed on commit drop as
select pg_read_file('/seed/menu.json')::jsonb as menu;
insert into navido.categories
select c->>'id', c->'name', (c->>'sortOrder')::int
from seed, jsonb_array_elements(menu->'categories') c;
insert into navido.items
select i->>'id', i->>'categoryId', i->'name', (i->>'priceVnd')::int,
       i->'description', i->>'imagePath', coalesce(i->'optionGroups','[]'),
       i->>'source', (i->>'sortOrder')::int, true, (i->>'isAvailable')::boolean
from seed, jsonb_array_elements(menu->'items') i;

create view navido.public_menu as
with visible as (
  select * from navido.items where published
)
select jsonb_build_object(
  'categories', coalesce((select jsonb_agg(jsonb_build_object(
    'id',c.id,'name',c.name,'sortOrder',c.sort_order
  ) order by c.sort_order) from navido.categories c
  where exists(select 1 from visible i where i.category_id=c.id)), '[]'),
  'items', coalesce((select jsonb_agg(jsonb_build_object(
    'id',i.id,'categoryId',i.category_id,'name',i.name,'description',i.description,
    'priceVnd',i.price_vnd,'imagePath',i.image_path,'sortOrder',i.sort_order,
    'isAvailable',i.available,'optionGroups',i.option_groups
  ) order by i.sort_order,i.id) from visible i), '[]')
) as menu;
grant usage on schema navido to navido_reader;
grant select on navido.public_menu to navido_reader;
commit;
