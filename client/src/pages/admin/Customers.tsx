import { ChevronLeft, ChevronRight, Loader2, Search, ShieldCheck, ShoppingBag, UserRound, UsersRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { formatKz } from "@/data/catalog";
import { trpc } from "@/lib/trpc";
import type { AdminCustomer } from "./types";

const dateFormatter = new Intl.DateTimeFormat("pt-PT", { day: "2-digit", month: "short", year: "numeric" });
function formatDate(value: Date | string | null) {
  if (!value) return "Sem encomendas";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "Sem encomendas" : dateFormatter.format(date);
}

export default function Customers({ onViewOrders }: { onViewOrders: (search: string) => void }) {
  const utils = trpc.useUtils();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<"client" | "admin" | "">("");
  const [page, setPage] = useState(1);
  const limit = 20;
  const query = trpc.customers.list.useQuery({ search: search || undefined, role: role || undefined, page, limit });
  const setRoleMutation = trpc.customers.setRole.useMutation();
  const customers = (query.data?.profiles ?? []) as AdminCustomer[];
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / limit));

  const applySearch = (event: React.FormEvent) => {
    event.preventDefault();
    setSearch(searchInput.trim());
    setPage(1);
  };

  const changeRole = async (customer: AdminCustomer, nextRole: "client" | "admin") => {
    if (nextRole === "client" && !window.confirm(`Remover o acesso de administrador a ${customer.name}?`)) return;
    if (nextRole === "admin" && !window.confirm(`Promover ${customer.name} a administrador? Terá acesso total ao estúdio.`)) return;
    try {
      await setRoleMutation.mutateAsync({ profileId: customer.id, role: nextRole });
      await Promise.all([utils.customers.list.invalidate(), utils.auth.me.invalidate()]);
      toast.success(nextRole === "admin" ? "Permissão de administrador atribuída." : "Permissão alterada para cliente.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível alterar a permissão.");
    }
  };

  return (
    <section className="admin-customers">
      <div className="admin-panel">
        <div className="panel-header"><div><p className="panel-title">Clientes e permissões</p><h2>Contas da loja</h2></div><UsersRound size={20} /></div>
        <form className="customers-toolbar" onSubmit={applySearch}>
          <div className="admin-search-field"><Search size={15} /><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Procurar por nome ou email…" /></div>
          <select value={role} onChange={(event) => { setRole(event.target.value as "client" | "admin" | ""); setPage(1); }} aria-label="Filtrar por permissão"><option value="">Todas as permissões</option><option value="client">Clientes</option><option value="admin">Administradores</option></select>
          <button type="submit" className="button button-dark">Procurar</button>
        </form>
        <p className="admin-list-count">{query.data?.total ?? 0} contas registadas</p>
        {query.isLoading ? <p>A carregar clientes…</p> : query.isError ? <p className="admin-error">Não foi possível carregar os clientes.</p> : customers.length ? (
          <div className="customer-table">
            <div className="customer-table-head"><span>Cliente</span><span>Encomendas</span><span>Total gasto</span><span>Última compra</span><span>Permissão</span></div>
            {customers.map((customer) => (
              <article key={customer.id} className="customer-row">
                <div className="customer-identity"><div>{customer.name.slice(0, 2).toUpperCase()}</div><span><strong>{customer.name}</strong><small>{customer.email}</small></span></div>
                <span>{customer.orderCount}</span>
                <span>{formatKz(customer.totalSpent)}</span>
                <span>{formatDate(customer.lastOrderAt)}</span>
                <div className="customer-permission">
                  <span className={`admin-badge ${customer.role === "admin" ? "success" : "muted"}`}>{customer.role === "admin" ? <><ShieldCheck size={12} /> Admin</> : <><UserRound size={12} /> Cliente</>}</span>
                  <div className="admin-row-actions">
                    {customer.orderCount > 0 && <button type="button" onClick={() => onViewOrders(customer.email)}><ShoppingBag size={13} /> Ver encomendas</button>}
                    {customer.role === "admin" ? <button type="button" className="danger" onClick={() => void changeRole(customer, "client")} disabled={setRoleMutation.isPending}>{setRoleMutation.isPending ? <Loader2 className="animate-spin" size={13} /> : null} Remover admin</button> : <button type="button" onClick={() => void changeRole(customer, "admin")} disabled={setRoleMutation.isPending}>{setRoleMutation.isPending ? <Loader2 className="animate-spin" size={13} /> : null} Promover</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : <p className="admin-empty">Nenhum cliente corresponde a esta pesquisa.</p>}
        <div className="orders-pagination">
          <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}><ChevronLeft size={15} /> Anterior</button>
          <span>Página {page} de {pages}</span>
          <button type="button" onClick={() => setPage((value) => Math.min(pages, value + 1))} disabled={page >= pages}>Seguinte <ChevronRight size={15} /></button>
        </div>
      </div>
    </section>
  );
}
