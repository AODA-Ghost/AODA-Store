import { ChevronLeft, ChevronRight, ScrollText } from "lucide-react";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import type { AdminAuditLog } from "./types";

const dateFormatter = new Intl.DateTimeFormat("pt-PT", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const actionLabels: Record<string, string> = {
  "category.create": "Criou categoria",
  "category.update": "Atualizou categoria",
  "category.remove": "Eliminou categoria",
  "product.create": "Criou peça",
  "product.update": "Atualizou peça",
  "product.setStock": "Ajustou stock",
  "product.activate": "Reativou peça",
  "product.archive": "Arquivou peça",
  "product.remove": "Eliminou peça",
  "product.uploadImage": "Carregou imagem",
  "product.removeImage": "Removeu imagem",
  "order.updateStatus": "Alterou encomenda",
  "order.resendNotification": "Reenviou notificação",
  "customer.setRole": "Alterou permissão",
  "settings.update": "Atualizou definições",
};

function formatDate(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

export default function Audit() {
  const [page, setPage] = useState(1);
  const limit = 25;
  const query = trpc.audit.list.useQuery({ page, limit });
  const logs = (query.data?.logs ?? []) as AdminAuditLog[];
  const pages = Math.max(1, Math.ceil((query.data?.total ?? 0) / limit));

  return (
    <section className="admin-panel audit-panel">
      <div className="panel-header"><div><p className="panel-title">Auditoria</p><h2>Alterações administrativas</h2></div><ScrollText size={20} /></div>
      <p className="admin-muted">Registo imutável das ações de gestão: catálogo, encomendas, permissões e definições. O histórico ajuda a reconstruir o que mudou e por quem.</p>
      {query.isLoading ? <p>A carregar auditoria…</p> : query.isError ? <p className="admin-error">Não foi possível carregar o registo de auditoria.</p> : logs.length ? (
        <div className="audit-list">
          {logs.map((log) => (
            <details key={log.id} className="audit-entry">
              <summary>
                <span className="audit-action">{actionLabels[log.action] ?? log.action}</span>
                <span className="audit-entity">{log.entityType}{log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ""}</span>
                <span className="audit-actor">{log.actorName || "Sistema"}<small>{log.actorEmail || "sem email"}</small></span>
                <time>{formatDate(log.createdAt)}</time>
              </summary>
              <div className="audit-meta">
                <p><strong>Ação:</strong> {log.action}</p>
                <p><strong>Entidade:</strong> {log.entityType} {log.entityId ? `(${log.entityId})` : ""}</p>
                {log.metadata && <pre>{log.metadata}</pre>}
              </div>
            </details>
          ))}
        </div>
      ) : <p className="admin-empty">Ainda não existem ações registadas. Assim que a equipa alterar o catálogo ou as encomendas, aparecerão aqui.</p>}
      <div className="orders-pagination">
        <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}><ChevronLeft size={15} /> Anterior</button>
        <span>Página {page} de {pages}</span>
        <button type="button" onClick={() => setPage((value) => Math.min(pages, value + 1))} disabled={page >= pages}>Seguinte <ChevronRight size={15} /></button>
      </div>
    </section>
  );
}
