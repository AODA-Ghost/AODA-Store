import { ArrowUpRight, BarChart3, ChevronRight, Package, ShoppingBag, TrendingUp } from "lucide-react";
import { formatKz } from "@/data/catalog";
import { trpc } from "@/lib/trpc";
import { Metric } from "./Dashboard";
import type { OrderStatus } from "./types";

const monthFormatter = new Intl.DateTimeFormat("pt-PT", { month: "short", year: "2-digit" });

function formatMonth(value: string) {
  const date = new Date(`${value}-01T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? value : monthFormatter.format(date);
}

export default function Operations({ onNavigate, onOpenOrders }: { onNavigate: (tab: string) => void; onOpenOrders: (search: string, status?: OrderStatus) => void }) {
  const statsQuery = trpc.orders.stats.useQuery();
  const stats = statsQuery.data;
  const months = stats?.revenueByMonth ?? [];
  const peak = Math.max(1, ...months.map((item) => item.revenue));
  const top = stats?.topProducts ?? [];

  if (statsQuery.isError) return <p className="admin-error">Não foi possível carregar o painel operacional. Verifica a base de dados e tenta novamente.</p>;

  return (
    <section className="operations-panel">
      <div className="metrics-grid">
        <Metric icon={<TrendingUp />} label="Receita total" value={statsQuery.isLoading ? "—" : formatKz(stats?.totalRevenue ?? 0)} note={`${formatKz(stats?.monthlyRevenue ?? 0)} este mês`} />
        <Metric icon={<ShoppingBag />} label="Encomendas válidas" value={statsQuery.isLoading ? "—" : String(stats?.paidOrders ?? 0)} note={`${stats?.cancelledOrders ?? 0} canceladas de ${stats?.totalOrders ?? 0}`} />
        <Metric icon={<BarChart3 />} label="Ticket médio" value={statsQuery.isLoading ? "—" : formatKz(stats?.averageOrderValue ?? 0)} note="Receita dividida por encomendas válidas" />
        <Metric icon={<Package />} label="Entregues" value={statsQuery.isLoading ? "—" : String(stats?.completedOrders ?? 0)} note={`${stats?.pendingOrders ?? 0} pendentes de confirmação`} />
      </div>

      <div className="operations-grid">
        <article className="admin-panel revenue-chart">
          <div className="panel-header"><div><p className="panel-title">Receita / últimos 6 meses</p><h2>Ritmo de vendas</h2></div><BarChart3 size={20} /></div>
          {statsQuery.isLoading ? <p>A carregar gráfico…</p> : months.length ? (
            <>
              <div className="bar-chart">
                {months.map((month) => (
                  <div key={month.month} className="bar-column">
                    <span className="bar-value">{formatKz(month.revenue)}</span>
                    <div className="bar-track"><div className="bar-fill" style={{ height: `${Math.max(4, Math.round((month.revenue / peak) * 100))}%` }} /></div>
                    <small>{formatMonth(month.month)}</small>
                  </div>
                ))}
              </div>
              <p className="admin-muted">Apenas encomendas não canceladas entram no cálculo.</p>
            </>
          ) : <p className="admin-empty">Ainda não há receita registada em encomendas válidas.</p>}
        </article>

        <article className="admin-panel top-products">
          <div className="panel-header"><div><p className="panel-title">Mais vendidos</p><h2>Peças que puxam a coleção</h2></div><ArrowUpRight size={20} /></div>
          {statsQuery.isLoading ? <p>A carregar produtos…</p> : top.length ? (
            <ol>
              {top.map((product, index) => (
                <li key={product.name}>
                  <span className="rank">{String(index + 1).padStart(2, "0")}</span>
                  <div><strong>{product.name}</strong><small>{product.quantity} unidades vendidas</small></div>
                  <b>{formatKz(product.revenue)}</b>
                </li>
              ))}
            </ol>
          ) : <p className="admin-empty">Ainda não existem vendas para calcular os mais vendidos.</p>}
        </article>
      </div>

      <div className="operations-grid">
        <article className="admin-panel">
          <div className="panel-header"><div><p className="panel-title">Ações rápidas</p><h2>Continuar a operação</h2></div></div>
          <div className="quick-actions">
            <button type="button" onClick={() => onOpenOrders("", "pending")}><ShoppingBag size={18} /><span><strong>Encomendas pendentes</strong><small>Confirmar pagamentos e preparar envios</small></span><ChevronRight size={18} /></button>
            <button type="button" onClick={() => onNavigate("Produtos")}><Package size={18} /><span><strong>Repor stock</strong><small>Rever peças abaixo do limiar</small></span><ChevronRight size={18} /></button>
            <button type="button" onClick={() => onNavigate("Auditoria")}><BarChart3 size={18} /><span><strong>Auditoria</strong><small>Consultar alterações administrativas</small></span><ChevronRight size={18} /></button>
          </div>
        </article>
        <article className="admin-panel operational-notes">
          <div className="panel-header"><div><p className="panel-title">Notas</p><h2>Como ler estes números</h2></div></div>
          <ul>
            <li><strong>Receita</strong> soma o total de todas as encomendas não canceladas, incluindo portes.</li>
            <li><strong>Ticket médio</strong> divide essa receita pelo número de encomendas válidas.</li>
            <li><strong>Entregues</strong> conta apenas encomendas no estado final “Entregue”.</li>
            <li>O gráfico cobre os últimos seis meses, agrupados por mês de criação.</li>
          </ul>
        </article>
      </div>
    </section>
  );
}
