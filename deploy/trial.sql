\set ON_ERROR_STOP on
\getenv writer_password WRITER_PASSWORD
begin;
create role navido_trial login password :'writer_password';
grant usage on schema navido to navido_trial;
grant select on navido.public_menu to navido_trial;
create schema trial;
create table trial.branches(
 id text primary key, opens int not null default 420, closes int not null default 1320,
 lead int not null default 15, paused boolean not null default false, blocked text[] not null default '{}',
 check(opens>=0 and closes<=1440 and lead>0 and opens+lead<closes)
);
insert into trial.branches(id) values ('nam-quang'), ('hung-phuoc');
create table trial.orders(
 reference text primary key, guest uuid not null, intent uuid not null, fingerprint text not null,
 store text not null references trial.branches, pickup timestamptz not null,
 customer text not null, phone text not null, note text not null, summary jsonb not null check(jsonb_typeof(summary)='object'),
 status text not null default 'received' check(status in ('received','accepted','preparing','ready','completed','rejected')),
 payment text not null default 'unpaid' check(payment='unpaid'), reason text, version int not null default 1,
 created timestamptz not null default now(), unique(guest,intent),
 check((summary->>'total')::bigint>=0 and (summary->>'total')::bigint=(summary->>'subtotal')::bigint-(summary->>'discount')::bigint)
);
create index branch_queue on trial.orders(store,created desc);
-- Transactional branch inbox. No external messages in the local trial.
create table trial.events(
 reference text references trial.orders,version int not null, status text not null,
 store text not null references trial.branches, recorded timestamptz not null default now(), primary key(reference,version)
);
grant usage on schema trial to navido_trial;
grant select on trial.branches to navido_trial;
grant select, insert, update(status,reason,version) on trial.orders to navido_trial;
grant insert on trial.events to navido_trial;
commit;
