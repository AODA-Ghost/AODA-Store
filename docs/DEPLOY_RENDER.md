# Deploy no Render — auth local + storage em disco

Este projeto já não usa Supabase. A autenticação é própria (cookie HttpOnly + scrypt) e os ficheiros ficam em disco.

## 1. Antes de começar

> ⚠️ A base de dados PostgreSQL gratuita do Render expira a **6 de janeiro de 2027**. Faz upgrade para um plano pago ou migra os dados antes dessa data, senão a base é apagada.

> ⚠️ A password da base foi partilhada em conversa. Roda as credenciais em **Render → aoda-postgres → Credential Rotation** e atualiza o `DATABASE_URL`.

## 2. Variáveis no Render (Environment)

O `.env.local` é local e **não** é usado pelo Render. Define no painel do serviço Web:

```env
DATABASE_URL=postgresql://aoda:<password>@<internal-host>/aoda_store
SESSION_SECRET=<openssl rand -hex 32>
UPLOADS_DIR=/var/data/uploads
NODE_ENV=production
TRUST_PROXY=1
CORS_ALLOWED_ORIGINS=https://aoda-store.onrender.com
RATE_LIMIT_PER_MINUTE=500

VITE_WHATSAPP_NUMBER=+244956308694
VITE_BANK_NAME=Banco Atlântico
VITE_BANK_ACCOUNT_HOLDER=Stefanio Elisandro Suluka Costa
VITE_BANK_IBAN=AO06005500005258779510183
```

Opcional, só para o primeiro arranque:

```env
ADMIN_EMAIL=teu-email@exemplo.com
ADMIN_PASSWORD=uma-password-forte
ADMIN_NAME=Administrador AODA
```

Depois do primeiro deploy bem-sucedido, remove `ADMIN_PASSWORD` (enquanto estiver definida, o arranque volta a repor essa password).

As variáveis `VITE_*` são embutidas no build: se mudarem, tens de fazer **Manual Deploy → Clear build cache & deploy**.

## 3. Disco persistente

No Render, o filesystem do Web Service é efémero. Para as imagens e comprovativos sobreviverem a deploys:

1. Web Service → **Disks** → Add Disk.
2. Mount path: `/var/data`.
3. Size: 1 GB ou mais.

Sem disco, `UPLOADS_DIR=/var/data/uploads` não persiste e os uploads desaparecem no próximo deploy.

## 4. Criar/atualizar o schema da base

Com a **External Database URL** do Render (a interna só funciona dentro do Render):

```bash
DATABASE_URL="postgresql://...external..." pnpm db:sync
```

Isto aplica `drizzle/schema.ts` (inclui `profiles`, `orders`, `inventory_products`, `user_credentials`, etc.).

Se preferires SQL manual, aplica também:

```bash
psql "$DATABASE_URL" -f drizzle/0008_local_auth.sql
```

## 5. Criar o administrador

**Opção A — por variáveis de ambiente (recomendado no Render):**

Define `ADMIN_EMAIL` + `ADMIN_PASSWORD` e faz deploy. O arranque cria/atualiza o perfil com `role = 'admin'`. Depois remove `ADMIN_PASSWORD`.

**Opção B — por comando (local ou Render Shell):**

```bash
DATABASE_URL="postgresql://...external..." pnpm create-admin email@exemplo.com "password-forte" "Nome"
```

## 6. Deploy e validação

1. Deploy do código.
2. Abre `/login` e confirma:
   - login com o admin criado;
   - `/admin` acessível;
   - upload de imagem de produto (aparece em `/uploads/...`);
   - encomenda com comprovativo (o admin consegue abrir o comprovativo).
3. Confirma os logs do Render: `hasDatabaseUrl: true`, `hasSessionSecret: true`, `uploadsDir: /var/data/uploads`.

## 7. Migrar imagens antigas do Supabase (se existirem)

Os produtos seed usam imagens em `client/public/assets` e continuam a funcionar. Só precisas de migrar imagens que tenhas enviado pelo admin para o Supabase Storage:

1. Descarrega os ficheiros do bucket `product-images`.
2. Copia para `/var/data/uploads/public/products/...` mantendo o caminho.
3. Atualiza no catálogo as URLs que comecem por `https://<projeto>.supabase.co/storage/v1/object/public/product-images/` para `/uploads/products/...`.

## 8. Só depois apagar o Supabase

Checklist:

- [ ] `SESSION_SECRET` e `DATABASE_URL` definidos no Render.
- [ ] Schema aplicado (`pnpm db:sync`).
- [ ] Disco montado em `/var/data`.
- [ ] Admin criado e login testado.
- [ ] Upload de imagem testado.
- [ ] Comprovativo enviado e visto pelo admin.
- [ ] Imagens antigas migradas (se existirem).
- [ ] Base gratuita do Render com upgrade (expira a 6 de jan. de 2027).

Cumprido isto, podes apagar o projeto Supabase sem perder autenticação, imagens ou comprovativos.

## Notas

- Contas antigas do Supabase não têm password local. Cria-as de novo ou define a password com `pnpm create-admin` (promove a admin) — para clientes, o registo normal em `/login` cria uma conta nova.
- O reset de password por e-mail ainda não está implementado; o botão mostra uma mensagem para contactar o suporte. Podes adicionar SMTP mais tarde.
- `pnpm db:push` continua a existir, mas o `drizzle-kit migrate` depende de migrations antigas específicas do Supabase. No Render, usa `pnpm db:sync`.
