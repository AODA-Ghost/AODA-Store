/** AODA Editorial Matéria Viva — área de cliente com arquivo de favoritos e estado de sessão. */
import { useMemo, useState } from "react";
import { ArrowRight, Heart, Loader2, Package, Settings2, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { SiteHeader } from "@/components/SiteHeader";
import { formatKz } from "@/data/catalog";
import { useStore } from "@/contexts/StoreContext";
import { useCatalog } from "@/contexts/CatalogContext";
import { useSession } from "@/contexts/SessionContext";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const ORDER_STATUS_LABEL: Record<string, string> = { pending: "Pendente", confirmed: "Confirmada", shipped: "Expedida", delivered: "Entregue", cancelled: "Cancelada" };

export default function Account() {
  const { favorites } = useStore();
  const { products } = useCatalog();
  const { user, profile, isAdmin } = useSession();
  const utils = trpc.useUtils();
  const { data: myOrders, isLoading: ordersLoading, isError: ordersError } = trpc.orders.mine.useQuery();
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile?.name ?? "");
  const [saving, setSaving] = useState(false);
  const updateProfile = trpc.auth.updateProfile.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate();
      toast.success("Perfil atualizado com sucesso.");
      setIsEditing(false);
    },
    onError: () => {
      toast.error("Não foi possível guardar as alterações do perfil.");
    },
  });
  const saved = products.filter((product) => favorites.includes(product.id));
  const firstName = useMemo(() => profile?.name?.split(" ")[0] || user?.user_metadata?.name?.split(" ")[0] || "AODA", [profile, user]);

  const openEditor = () => {
    setDraftName(profile?.name ?? user?.user_metadata?.name ?? "");
    setIsEditing(true);
  };

  const handleSave = async () => {
    const nextName = draftName.trim();
    if (!nextName || nextName.length < 2) {
      toast.error("Escreve um nome com pelo menos 2 caracteres.");
      return;
    }

    setSaving(true);
    try {
      await updateProfile.mutateAsync({ name: nextName });
    } finally {
      setSaving(false);
    }
  };

  return <div className="paper-shell"><SiteHeader /><main className="account-main"><section className="account-hero"><div className="account-avatar">{firstName.slice(0, 2).toUpperCase()}</div><div><p className="eyebrow dark"><span /> {isAdmin ? "Perfil administrador" : "Perfil cliente"}</p><h1>Olá, <em>{firstName}.</em></h1><p>{user ? "O teu espaço para acompanhar peças, encomendas e o que guardaste." : "Guarda peças no teu arquivo local ou entra para sincronizares a tua conta AODA."}</p></div>{user ? <button type="button" className="button button-outline" onClick={openEditor}><Settings2 size={17} />Editar perfil</button> : <Link href="/login" className="button button-outline">Entrar na conta <ArrowRight size={17} /></Link>}</section><section className="account-grid">{ordersLoading ? <article className="account-card account-orders"><p className="card-label"><Package size={16} /> Encomendas</p><h2>A carregar encomendas…</h2><p><Loader2 className="animate-spin" size={15} /> A consultar o estúdio.</p></article> : ordersError ? <article className="account-card account-orders"><p className="card-label"><Package size={16} /> Encomendas</p><h2>Não conseguimos carregar as encomendas.</h2><p>Tenta novamente dentro de instantes. Se o problema continuar, entra em contacto connosco.</p><Link href="/shop" className="text-link">Explorar a coleção <ArrowRight size={17} /></Link></article> : !myOrders?.length ? <article className="account-card account-orders"><p className="card-label"><Package size={16} /> Encomendas</p><h2>Ainda não tens encomendas a caminho.</h2><p>Quando escolheres a tua primeira peça, vais acompanhar tudo aqui — da confirmação à entrega.</p><Link href="/shop" className="text-link">Explorar a coleção <ArrowRight size={17} /></Link></article> : <article className="account-card account-orders"><p className="card-label"><Package size={16} /> Encomendas · {myOrders.length}</p><div className="account-orders-list">{myOrders.slice(0, 4).map((order) => <div key={order.id} className="account-order-row"><span className="status-pill">{ORDER_STATUS_LABEL[order.status] ?? order.status}</span><div><strong>{order.orderNumber}</strong><small>{formatKz(order.total)}</small></div><ArrowRight size={15} /></div>)}</div><Link href="/account" className="text-link">{myOrders.length > 4 ? `Ver todas as ${myOrders.length} encomendas` : "Atualizar lista"} <ArrowRight size={17} /></Link></article>}<article className="account-card account-saved"><p className="card-label"><Heart size={16} /> Guardadas · {saved.length}</p><h2>{saved.length ? "O teu arquivo está a ganhar forma." : "O teu arquivo começa agora."}</h2><p>{saved.length ? saved.slice(0, 3).map((product) => product.name).join(" · ") : "Guarda peças para rever mais tarde, sem pressa."}</p><Link href="/shop" className="text-link">{saved.length ? "Ver as peças guardadas" : "Encontrar uma peça"} <ArrowRight size={17} /></Link></article><article className="account-card dark-card"><p className="card-label"><ShieldCheck size={16} /> Conta AODA</p><h2>{isAdmin ? "O estúdio está nas tuas mãos." : "A tua presença, protegida."}</h2><p>{isAdmin ? "O teu perfil administrador pode adicionar e editar produtos no Estúdio AODA." : "O perfil cliente permite guardar peças, montar o carrinho e acompanhar as tuas encomendas."}</p>{isAdmin ? <Link href="/admin" className="text-link light">Abrir o estúdio <ArrowRight size={17} /></Link> : <Link href="/login" className="text-link light">{user ? "Confirmar a conta" : "Entrar para sincronizar"} <ArrowRight size={17} /></Link>}</article></section>{isEditing && <div className="modal-backdrop" onClick={() => setIsEditing(false)}><div className="modal-card" onClick={(event) => event.stopPropagation()}><div className="modal-header"><h3>Editar perfil</h3><button type="button" className="button button-ghost" onClick={() => setIsEditing(false)}>Fechar</button></div><label className="field-label">Nome completo<input value={draftName} onChange={(event) => setDraftName(event.target.value)} placeholder="Como te devemos chamar?" /></label><div className="modal-actions"><button type="button" className="button button-ghost" onClick={() => setIsEditing(false)}>Cancelar</button><button type="button" className="button button-dark" onClick={handleSave} disabled={saving}>{saving ? "A guardar…" : "Guardar alterações"}</button></div></div></div>}</main></div>;
}
