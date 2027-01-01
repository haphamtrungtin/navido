\set ON_ERROR_STOP on
\getenv password OPS_PASSWORD
begin;
select pg_advisory_xact_lock(310171);
select 'create role navido_ops login' where not exists (select from pg_roles where rolname='navido_ops') \gexec
alter role navido_ops password :'password';
create schema if not exists ops;
create table if not exists ops.accounts(
 username text primary key, role text not null check(role in ('owner','manager','staff')),
 branch text references trial.branches, secret text, enabled boolean not null default true,
 check ((role='owner' and username='owner' and branch is null) or (role<>'owner' and branch is not null and secret is not null))
);
insert into ops.accounts(username,role) values ('owner','owner') on conflict do nothing;
create table if not exists ops.sessions(
 token text primary key, username text not null references ops.accounts, expires timestamptz not null default now()+interval '8 hours'
);
create table if not exists ops.audit(
 actor text not null, action text not null, target text not null, recorded timestamptz not null default now()
);
create table if not exists navido.promo(
 id boolean primary key check(id), enabled boolean not null, starts timestamptz, ends timestamptz,
 check(starts<ends)
);
insert into navido.promo(id,enabled) values(true,true) on conflict do nothing;
create or replace view navido.current_offer as select enabled and (starts is null or starts<=now()) and (ends is null or ends>now()) as active from navido.promo;
grant select on navido.current_offer to navido_reader, navido_trial;
grant usage on schema navido,trial,ops to navido_ops;
grant select,insert,update on navido.items, navido.categories,ops.accounts to navido_ops;
grant select,insert,delete on ops.sessions to navido_ops;
grant select,insert on ops.audit, trial.events to navido_ops;
grant select,update(status,reason,version) on trial.orders to navido_ops;
grant select,update on trial.branches,navido.promo to navido_ops;
create table if not exists navido.photos(id uuid primary key, image bytea not null);
grant select,insert on navido.photos to navido_ops;
grant select on navido.photos to navido_reader;
create index if not exists orders_queue_idx on trial.orders ((status in ('completed','rejected')),created desc,reference);
create table if not exists ops.reconciliations(
 reference text primary key references trial.orders(reference),
 actor text not null references ops.accounts(username),
 amount bigint not null check(amount >= 0),
 recorded timestamptz not null default now()
);
grant select,insert on ops.reconciliations to navido_ops;
commit;
