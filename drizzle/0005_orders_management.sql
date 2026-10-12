-- 0005_orders_management.sql
-- Gestão de encomendas: novo workflow de estados, comprovativo de pagamento
-- e chave de idempotência.
--
-- CONDIÇÃO: aplicar após a migration 0004 (e NÃO as 0000–0003, que são legado
-- MySQL incompatível). É idempotente para as colunas; a reconstrução do enum é
-- segura para repetir (usa tipos temporários).

-- =============================================================================
-- 1) Novas colunas em orders
-- =============================================================================

alter table "orders" add column if not exists "payment_proof_path" text;

alter table "orders" add column if not exists "idempotency_key" varchar(128);

-- Índice único: permite múltiplos NULL (Postgres trata NULL != NULL), logo
-- encomendas sem chave não conflitam entre si.
create unique index if not exists "orders_idempotency_key_unique"
  on "orders" ("idempotency_key");

-- =============================================================================
-- 2) Reconstruir o enum order_status
--    Antigo: pending, paid, cancelled, fulfilled
--    Novo:   pending, confirmed, shipped, delivered, cancelled
--    Mapeamento de dados: paid -> confirmed · fulfilled -> delivered
-- =============================================================================

create type "order_status_new" as enum (
  'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'
);

alter table "orders" add column "status_new" "order_status_new";

update "orders" set "status_new" = 'confirmed'::"order_status_new" where "status" = 'paid';
update "orders" set "status_new" = 'delivered'::"order_status_new" where "status" = 'fulfilled';
update "orders" set "status_new" = 'cancelled'::"order_status_new" where "status" = 'cancelled';
update "orders" set "status_new" = 'pending'::"order_status_new" where "status" = 'pending';
update "orders" set "status_new" = 'pending'::"order_status_new" where "status_new" is null;

alter table "orders" drop column "status";
alter table "orders" rename column "status_new" to "status";
alter table "orders" alter column "status" set not null;
alter table "orders" alter column "status" set default 'pending'::"order_status_new";

alter type "order_status" rename to "order_status_old";
alter type "order_status_new" rename to "order_status";
drop type "order_status_old";