create table if not exists ruang (kode text primary key, data jsonb not null, diubah timestamptz not null default now());
create table if not exists tokoh (ruang text not null references ruang on delete cascade, pemain text not null, gambar jsonb not null, primary key (ruang, pemain));
create table if not exists goresan (urut bigserial primary key, ruang text not null references ruang on delete cascade, ke int not null, op jsonb not null);
create index if not exists goresan_ruang on goresan (ruang, ke, urut);
create table if not exists batas (kunci text primary key, jumlah int not null, habis timestamptz not null);
