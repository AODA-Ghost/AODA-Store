# AODA — Guia de produção

Documento de referência para colocar a AODA Store em produção. Passos manuais do Supabase e variáveis de ambiente; não existem passos "inventados" aqui.

## 1. Pré-requisitos

- Node.js 20+ e pnpm
- Um projeto Supabase (Postgres + Auth + Storage)
- Um domínio próprio com HTTPS

## 2. Variáveis de ambiente

Copia `.env.local.example` para `.env.local` e preenche os valores reais. **Nunca** commitas `.env.local` (está no `.gitignore`).

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Sim | URL público do projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Sim | Chave anon (pública, usada no browser) |
| `SUPABASE_URL` | Sim | URL do servidor |
| `SUPABASE_ANON_KEY` | Sim | Chave anon do servidor |
| `SUPABASE_SERVICE_ROLE_KEY` | Sim | Chave service role — **nunca** no frontend |
| `SUPABASE_STORAGE_BUCKET` | Não | Bucket de imagens de produtos (default `product-images`) |
| `DATABASE_URL` | Sim em produção | Ligação Postgres directa |
| `CORS_ALLOWED_ORIGINS` | Sim em produção | Origens permitidas, separadas por vírgulas |
| `RATE_LIMIT_PER_MINUTE` | Não | Limite por minuto (default 500) |
| `TWILIO_ACCOUNT_SID` | Não | Notificações WhatsApp (Twilio) |
| `TWILIO_AUTH_TOKEN` | Não | Token da API Twilio |
| `TWILIO_WHATSAPP_FROM` | Não | Número WhatsApp do Twilio; em sandbox ou número aprovado, conforme o caso |
| `OWNER_WHATSAPP_TO` | Não | Número do dono para receber notificações |
| `TWILIO_CONTENT_SID_NEW_ORDER` | Não | Template aprovado para nova encomenda (ContentSid) |
| `TWILIO_CONTENT_SID_LOW_STOCK` | Não | Template aprovado para stock baixo |
| `TWILIO_CONTENT_SID_PROOF` | Não | Template aprovado para comprovativo recebido |

As variáveis opcionais de WhatsApp são todas-ou-nada: se alguma faltar, o servidor NÃO falha — as notificações caem para `console.info` (comportamento de desenvolvimento).

Quando existem templates aprovados, o servidor usa `ContentSid` + `ContentVariables`. Se não existirem, usa texto livre (`Body`). Os templates só funcionam quando a conversa está dentro da janela de 24h ou quando a conta tem o template aprovado para aquele uso, por isso a fallback em texto livre continua a ser a opção segura em produção para contas ainda não certificadas.

## 3. Base de dados (Supabase)

As migrations aplicam-se **manualmente** no SQL Editor do Supabase (o `drizzle/meta/_journal.json` está vazio de propósito).

1. `drizzle/0004_supabase_migration.sql` — schema inicial Postgres (profiles, inventory, orders, order_items, favorites, RLS). **Não** correr as migrations `0000–0003` (são restos MySQL).
2. `drizzle/0005_orders_management.sql` — estados de encomenda, `payment_proof_path`, `idempotency_key`.
3. `drizzle/supabase_production_setup.sql` — buckets de storage (`product-images` público, `payment-proofs` privado), policies do Storage, endurecimento RLS e instrução de promoção do primeiro administrador.

### Promover o primeiro administrador

No final de `supabase_production_setup.sql` existe um bloco comentado. Descomenta, substitui `aer-anonymous-email@exemplo.com` pelo teu e-mail de login e volta a correr. Verifica com a query de confirmação incluída.

## 4. Build e arranque

```bash
pnpm install
pnpm check      # TypeScript
pnpm test       # vitest
pnpm build      # client + server
NODE_ENV=production node dist/index.js
```

O servidor serve o bundle em `/dist/public` e a API tRPC em `/api/trpc`. Em produção usa Nginx/Caddy à frente para HTTPS e proxy para a porta do Node.

## 5. Notificações do dono (WhatsApp)

A AODA envia notificações por WhatsApp quando:

- **Nova encomenda** — número, cliente, total e método de pagamento, logo após a criação (com `idempotency_key`).
- **Comprovativo recebido** — quando o cliente anexa o comprovativo da transferência.
- **Stock baixo** — peças que descem abaixo do limiar durante uma encomenda.

O envio usa a API REST do Twilio (sem dependências extra) e é sempre **assíncrono e à prova de falhas**: corre depois do commit da encomenda, com timeout de 8s, e nunca bloqueia nem falha a criação da encomenda. Sem credenciais, cai para log.

Criar o bot: configura um número de WhatsApp no Twilio Programmable WhatsApp (https://www.twilio.com/docs/whatsapp), preenche as 4 variáveis `TWILIO_*` / `OWNER_WHATSAPP_TO` e reinicia o servidor.

## 6. Checklist de lançamento

1. Correr as 3 migrations/SQL no SQL Editor (0004 → 0005 → setup de produção).
2. Promover o teu perfil a administrador (bloco comentado do setup).
3. Preencher `.env.local` completo; confirmar que `CORS_ALLOWED_ORIGINS` tem o domínio real.
4. `pnpm check && pnpm test && pnpm build`.
5. Teste e2e (ver `docs/SETUP_SUPABASE.md` e a secção do relatório final): criar encomenda como cliente → anexar comprovativo → ver como admin → mudar estado → receber notificação.