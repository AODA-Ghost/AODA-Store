/** AODA Editorial Matéria Viva — estúdio de catálogo, reservado a perfis administradores. */
import { AlertTriangle, BarChart3, Box, CheckCircle2, ChevronRight, CreditCard, ExternalLink, ImagePlus, LayoutDashboard, Loader2, LockKeyhole, PackagePlus, Search, Settings, Shapes, ShoppingBag, Tag, UsersRound, X } from "lucide-react";
import { useState } from "react";
import { Link, Redirect } from "wouter";
import { formatKz, type Product, type ProductCategory } from "@/data/catalog";
import { useCatalog } from "@/contexts/CatalogContext";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { aodaAsset } from "@/lib/assets";
import { RemoteImage } from "@/components/RemoteImage";
import { toast } from "sonner";

const nav = [[LayoutDashboard, "Visão geral"], [Box, "Produtos"], [Shapes, "Categorias"], [ShoppingBag, "Encomendas"], [BarChart3, "Operações"]] as const;

export default function Admin() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  if (loading) return <AdminAccess title="A preparar o estúdio." message="Estamos a confirmar o teu perfil AODA." />;
  if (!isAuthenticated) return <Redirect to="/login" />;
  if (user?.role !== "admin") return <AdminAccess title="Este é um perfil Cliente." message="O teu perfil pode guardar peças e comprar. A gestão do catálogo está reservada ao administrador." />;
  return <AdminWorkspace logout={logout} />;
}

const ORDER_STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"] as const;
type OrderStatus = (typeof ORDER_STATUSES)[number];
const ORDER_STATUS_LABEL: Record<OrderStatus, string> = { pending: "Pendente", confirmed: "Confirmada", shipped: "Expedida", delivered: "Entregue", cancelled: "Cancelada" };
const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = { pending: ["confirmed", "cancelled"], confirmed: ["shipped", "cancelled"], shipped: ["delivered"], delivered: [], cancelled: [] };
const STATUS_FILTERS: { value: OrderStatus | null; label: string }[] = [{ value: null, label: "Todas" }, { value: "pending", label: "Pendentes" }, { value: "confirmed", label: "Confirmadas" }, { value: "shipped", label: "Expedidas" }, { value: "delivered", label: "Entregues" }, { value: "cancelled", label: "Canceladas" }];
type AdminOrder = { id: string; orderNumber: string; status: OrderStatus; paymentMethod: "transfer" | "cod"; paymentProofPath: string | null; customerName: string; customerEmail: string; customerPhone: string; shippingAddress: string; province: string; municipality: string; subtotal: number; shippingFee: number; total: number; createdAt: Date; items: { id: string; productName: string; unitPrice: number; quantity: number; selectedSize: string; selectedColor: string }[] };

function AdminAccess({ title, message }: { title: string; message: string }) {
  return <div className="admin-access"><div><LockKeyhole size={30} /><p className="eyebrow dark"><span /> AODA / acesso protegido</p><h1>{title}</h1><p>{message}</p><p style={{ marginTop: "0.5rem", opacity: 0.8 }}>O acesso de gestão é atribuído no Supabase através do perfil em <strong>public.profiles</strong>, com <strong>role = 'admin'</strong>. Se o teu email ainda não tiver essa role, o estúdio continua bloqueado até a conta ser promovida.</p><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Link href="/account" className="button button-dark">Ir para a minha conta <ChevronRight size={17} /></Link><button type="button" className="button button-ghost" onClick={() => { void (async () => { try { const { supabase } = await import("@/lib/supabase"); await supabase?.auth.signOut(); window.location.href = "/login"; } catch { window.location.href = "/login"; } })(); }}>Sair</button><Link href="/shop" className="text-link">Explorar a coleção</Link></div></div></div>;
}

function AdminWorkspace({ logout }: { logout: () => Promise<void> }) {
  const [tab, setTab] = useState("Visão geral");
  const [category, setCategory] = useState<ProductCategory>("T-shirts");
  const [added, setAdded] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const { products, categories } = useCatalog();

  const handleLogout = async () => {
    try {
      await logout();
      window.location.href = "/login";
    } catch {
      toast.error("Não foi possível sair da conta.");
    }
  };

  const visibleProducts = searchTerm.trim()
    ? products.filter((product) => product.name.toLowerCase().includes(searchTerm.trim().toLowerCase()) || product.category.toLowerCase().includes(searchTerm.trim().toLowerCase()))
    : products;

  return <div className="admin-shell"><aside className="admin-sidebar"><div className="admin-logo"><img src={aodaAsset("favicon")} alt="" /> <span>AODA<br /><em>Estúdio</em></span></div><p className="admin-caption">Gestão de coleção</p><nav>{nav.map(([Icon, label]) => <button key={label} onClick={() => setTab(label)} className={tab === label ? "active" : ""}><Icon size={18} />{label}</button>)}</nav><div className="admin-owner"><div>AD</div><span>Administrador AODA<small>Gestão autorizada</small></span></div></aside><main className="admin-main"><header className="admin-top"><div><p className="eyebrow dark"><span /> Estúdio AODA / administrador</p><h1>{tab}</h1></div><div style={{ display: "flex", alignItems: "center", gap: 12 }}><div style={{ display: showSearch ? "flex" : "none", alignItems: "center", gap: 8 }}><input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Procurar peças ou categorias" style={{ minWidth: 220, padding: "0.7rem 0.9rem", borderRadius: 999, border: "1px solid rgba(15, 23, 42, 0.12)" }} /></div><button className="admin-search" onClick={() => { setShowSearch((current) => !current); if (!showSearch) setSearchTerm(""); }}><Search size={17} /> Procurar</button><button className="button button-dark" onClick={() => setTab("Operações")}><BarChart3 size={17} /> Painel operacional</button><button className="button button-dark" onClick={() => setTab("Produtos")}><PackagePlus size={17} /> Nova peça</button><button type="button" className="button button-ghost" onClick={handleLogout}>Sair</button></div></header>{tab === "Visão geral" ? <Dashboard setTab={setTab} products={visibleProducts} /> : tab === "Produtos" ? <Products category={category} setCategory={setCategory} products={visibleProducts} categories={categories} /> : tab === "Categorias" ? <CategoryManager currentCategory={category} setCategory={setCategory} /> : tab === "Encomendas" ? <Orders /> : tab === "Operações" ? <OperationsOverview setTab={setTab} products={visibleProducts} /> : <Workspace label={tab} added={added} setAdded={setAdded} />}</main></div>;
}

function Dashboard({ setTab, products }: { setTab: (tab: string) => void; products: Product[] }) {
  const { data: lowStock = [], isLoading } = trpc.inventory.lowStock.useQuery();
  const { data: stats, isLoading: statsLoading } = trpc.orders.stats.useQuery();
  const totalRevenue = stats?.totalRevenue ?? 0;
  const pendingCount = stats?.pendingOrders ?? 0;
  const totalOrders = stats?.totalOrders ?? 0;
  return <><section className="metrics-grid"><Metric icon={<CreditCard />} label="Vendas registadas" value={statsLoading ? "—" : formatKz(totalRevenue)} note={`${pendingCount} ${pendingCount === 1 ? "aguarda" : "aguardam"} confirmação`} /><Metric icon={<ShoppingBag />} label="Encomendas" value={statsLoading ? "—" : String(totalOrders)} note="Acompanhar em Encomendas" /><Metric icon={<Box />} label="Peças ativas" value={String(products.length)} note="Entre 5 categorias" /><Metric icon={<AlertTriangle />} label="Stock baixo" value={isLoading ? "—" : String(lowStock.length)} note={lowStock.length ? "Requer reposição" : "Inventário saudável"} /></section><section className="admin-layout"><article className="admin-panel quick-start"><p className="panel-title">Gestão autorizada</p><h2>O estúdio cresce contigo.</h2><p>Como administrador, podes criar e editar produtos, organizar categorias e preparar cada entrada da coleção.</p><div className="quick-actions"><button onClick={() => setTab("Produtos")}><PackagePlus size={18} /><span><strong>Adicionar uma peça</strong><small>Roupa, casaco, acessório ou objeto</small></span><ChevronRight size={18} /></button><button onClick={() => setTab("Categorias")}><Shapes size={18} /><span><strong>Organizar categorias</strong><small>Define como a coleção é descoberta</small></span><ChevronRight size={18} /></button><button onClick={() => setTab("Operações")}><BarChart3 size={18} /><span><strong>Painel operacional</strong><small>Ver stock, pedidos e controlo de negócio</small></span><ChevronRight size={18} /></button></div></article><article className="admin-panel collection-status"><p className="panel-title">Estado da coleção</p><div className="collection-ring"><span>{lowStock.length}</span><small>alertas ativos</small></div><div className="status-list"><span><i /> Stock sincronizado no checkout</span><span><i /> Reserva atómica por encomenda</span><span><i /> Limiar de alerta: 5 unidades</span></div></article></section><section className="admin-panel stock-alert-panel"><div className="panel-header"><div><p className="panel-title">Inventário / atenção</p><h2>{lowStock.length ? "Peças a esgotar" : "Stock sob controlo"}</h2></div><AlertTriangle size={21} /></div>{isLoading ? <p>A atualizar inventário…</p> : lowStock.length ? <div className="stock-alert-list">{lowStock.map((item) => <article key={item.externalId}><RemoteImage src={item.image || aodaAsset("favicon")} alt="" /><div><strong>{item.name}</strong><small>{item.category} · alerta abaixo de {item.lowStockThreshold} un.</small></div><b className={item.stock === 0 ? "out" : ""}>{item.stock === 0 ? "Esgotado" : `${item.stock} un.`}</b></article>)}</div> : <p className="stock-healthy">Nenhuma peça está abaixo do limiar de 5 unidades. O estúdio está em equilíbrio.</p>}<button onClick={() => setTab("Produtos")} className="text-link">Atualizar stock no catálogo <ChevronRight size={17} /></button></section><section className="admin-panel table-panel"><div className="panel-header"><div><p className="panel-title">Peças recentes</p><h2>Catálogo publicado</h2></div><button onClick={() => setTab("Produtos")}>Gerir catálogo <ChevronRight size={17} /></button></div><table><thead><tr><th>Peça</th><th>Categoria</th><th>Preço</th><th>Estado</th></tr></thead><tbody>{products.slice(0, 4).map((product) => <tr key={product.id}><td className="product-cell"><RemoteImage src={product.image} alt="" />{product.name}</td><td>{product.category}</td><td>{formatKz(product.price)}</td><td><span className="status-pill"><CheckCircle2 size={13} /> Ativa</span></td></tr>)}</tbody></table></section></>;
}

function OperationsOverview({ setTab, products }: { setTab: (tab: string) => void; products: Product[] }) {
  const { data: lowStock = [], isLoading } = trpc.inventory.lowStock.useQuery();
  const { data: stats, isLoading: statsLoading } = trpc.orders.stats.useQuery();
  const totalRevenue = stats?.totalRevenue ?? 0;
  const pendingCount = stats?.pendingOrders ?? 0;
  const totalOrders = stats?.totalOrders ?? 0;
  return <><section className="metrics-grid"><Metric icon={<BarChart3 />} label="Receita total" value={statsLoading ? "—" : formatKz(totalRevenue)} note="Vendas registadas" /><Metric icon={<ShoppingBag />} label="Pedidos pendentes" value={statsLoading ? "—" : String(pendingCount)} note="Aguardam confirmação" /><Metric icon={<Box />} label="Peças em catálogo" value={String(products.length)} note="Disponíveis ao cliente" /><Metric icon={<AlertTriangle />} label="Avisos de stock" value={isLoading ? "—" : String(lowStock.length)} note={lowStock.length ? "Requisição imediata" : "Todos em equilíbrio"} /></section><section className="admin-layout"><article className="admin-panel quick-start"><p className="panel-title">Controlo do negócio</p><h2>Operações rápidas.</h2><p>O admin precisa de ver o que está em atraso, o que precisa de reposição e o que tem de avançar hoje.</p><div className="quick-actions"><button onClick={() => setTab("Encomendas")}><ShoppingBag size={18} /><span><strong>Rever pedidos</strong><small>Confirmar entregas e pagamentos</small></span><ChevronRight size={18} /></button><button onClick={() => setTab("Produtos")}><PackagePlus size={18} /><span><strong>Atualizar stock</strong><small>Corrigir inventário e entradas</small></span><ChevronRight size={18} /></button><button onClick={() => setTab("Categorias")}><Shapes size={18} /><span><strong>Organizar catálogo</strong><small>Manter a coleção clara e navegável</small></span><ChevronRight size={18} /></button></div></article><article className="admin-panel collection-status"><p className="panel-title">Resumo operacional</p><div className="collection-ring"><span>{totalOrders}</span><small>pedidos no total</small></div><div className="status-list"><span><i /> {pendingCount} pedidos pendentes de validação</span><span><i /> {lowStock.length} avisos de stock crítico</span><span><i /> Dashboard ativado para decisões rápidas</span></div></article></section><section className="admin-panel stock-alert-panel"><div className="panel-header"><div><p className="panel-title">Inventário / alertas de operação</p><h2>{lowStock.length ? "Atenção necessária" : "Estúdio em equilíbrio"}</h2></div><AlertTriangle size={21} /></div>{isLoading ? <p>A atualizar alertas…</p> : lowStock.length ? <div className="stock-alert-list">{lowStock.map((item) => <article key={item.externalId}><RemoteImage src={item.image || aodaAsset("favicon")} alt="" /><div><strong>{item.name}</strong><small>{item.category} · {item.stock} restantes</small></div><b className={item.stock === 0 ? "out" : ""}>{item.stock === 0 ? "Esgotado" : "Repor"}</b></article>)}</div> : <p className="stock-healthy">O stock está estável e não há necessidade de reposição imediata.</p>}<button onClick={() => setTab("Produtos")} className="text-link">Abrir gestão de artigos <ChevronRight size={17} /></button></section></>;
}

function Metric({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) { return <article className="metric"><div>{icon}</div><p>{label}</p><strong>{value}</strong><span>{note}</span></article>; }

function Products({ category, setCategory, products, categories }: { category: ProductCategory; setCategory: (category: ProductCategory) => void; products: Product[]; categories: { name: string; description: string; image: string }[] }) {
  const { addProduct, updateProduct, uploadProductImage, addCategory } = useCatalog();
  const blank = { name: "", price: "", stock: "", brand: "AODA", description: "", sizes: "", colors: "" };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<Product | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");

  const selectImages = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) uploaded.push(await uploadProductImage(file));
      setImages((current) => current.concat(uploaded));
      toast.success(`${uploaded.length} ${uploaded.length === 1 ? "imagem enviada" : "imagens enviadas"} para a galeria.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar as imagens.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const reset = () => { setForm(blank); setEditing(null); setImages([]); };

  const createCategory = async () => {
    const value = newCategoryName.trim();
    if (!value) {
      toast.error("Escreve um nome para a categoria.");
      return;
    }

    try {
      const result = await addCategory({ name: value });
      setCategory(result.category.name);
      setNewCategoryName("");
      toast.success(result.storedRemotely ? `Categoria “${result.category.name}” criada no Supabase.` : `Supabase indisponível. Categoria “${result.category.name}” guardada localmente como fallback.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível criar a categoria.");
    }
  };

  const save = async () => {
    if (!form.name || Number(form.price) < 0 || Number(form.stock) < 0) { toast.error("Indica nome, preço e stock válidos."); return; }
    try {
      const sizes = form.sizes.split(",").map((value) => value.trim()).filter(Boolean);
      const colors = form.colors.split(",").map((value) => value.trim()).filter(Boolean);
      const changes = {
        name: form.name,
        category,
        price: Number(form.price || 0),
        stock: Number(form.stock || 0),
        description: form.description || "Peça AODA criada no estúdio.",
        tag: form.brand || "AODA",
        sizes: sizes.length ? sizes : ["Único"],
        colors: colors.length ? colors : ["AODA"],
        image: images[0] || editing?.image || aodaAsset("heroNatureCatalog"),
        gallery: images,
      };
      if (editing) { await updateProduct(editing.id, changes); toast.success("Peça e stock atualizados no inventário."); }
      else { await addProduct(changes); toast.success("Peça criada no catálogo."); }
      reset();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível guardar a peça."); }
  };

  const edit = (product: Product) => {
    setEditing(product);
    setCategory(product.category);
    setImages(product.gallery?.length ? product.gallery : [product.image]);
    setForm({ name: product.name, price: String(product.price), stock: String(product.stock ?? 0), brand: product.tag, description: product.description, sizes: product.sizes.join(", "), colors: product.colors.join(", ") });
  };
  const categoryProducts = products.filter((product) => product.category === category);

  return <section className="admin-products"><div className="product-form-card"><p className="panel-title">{editing ? "Editar peça" : "Criar uma peça"}</p><h2>{editing ? editing.name : "Nova entrada de coleção"}</h2><p>{editing ? "Atualiza os detalhes editoriais, comerciais e visuais desta peça." : "Carrega imagens diretamente para a galeria do produto e publica a nova entrada."}</p><div className="form-grid"><label>Nome da peça<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ex.: T-shirt Bantu" /></label><label>Categoria<select value={category} onChange={(event) => setCategory(event.target.value as ProductCategory)}>{categories.map((item) => <option key={item.name}>{item.name}</option>)}</select></label><div className="wide"><label>Nova categoria<input value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} placeholder="Ex.: Casa & Objetos" /></label><button type="button" className="button button-outline" onClick={createCategory}>Adicionar categoria</button></div><label>Preço em Kz<input value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} inputMode="numeric" placeholder="Ex.: 20000" /></label><label>Stock disponível<input value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} inputMode="numeric" placeholder="Ex.: 12" /></label><label>Etiqueta<input value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} placeholder="Ex.: Nova peça" /></label><label>Tamanhos<input value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} placeholder="Ex.: S, M, L, XL" /><small>Separar por vírgulas.</small></label><label>Cores<input value={form.colors} onChange={(event) => setForm({ ...form, colors: event.target.value })} placeholder="Ex.: Carvão, Marfim" /><small>Separar por vírgulas.</small></label><label className="wide">Descrição<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Material, corte, edição, história da peça…" /></label><label className="wide image-upload-field"><span>Galeria de imagens</span><input type="file" accept="image/*" multiple onChange={selectImages} disabled={uploading} /><div className="upload-dropzone">{uploading ? <><Loader2 className="animate-spin" size={19} /> A enviar imagens…</> : <><ImagePlus size={19} /> Escolher imagens <small>JPG, PNG ou WebP · até 10 MB cada</small></>}</div></label>{images.length > 0 && <div className="image-previews wide">{images.map((image) => <div key={image}><RemoteImage src={image} alt="Pré-visualização da galeria" /><button type="button" onClick={() => setImages((current) => current.filter((item) => item !== image))} aria-label="Remover imagem"><X size={15} /></button></div>)}</div>}</div><div className="admin-form-actions"><button type="button" onClick={save} disabled={uploading} className="button button-teal">{editing ? "Guardar alterações" : "Guardar peça"} <ChevronRight size={17} /></button>{editing && <button type="button" className="button button-outline" onClick={reset}>Cancelar edição</button>}</div></div><div className="admin-panel product-list"><div className="panel-header"><div><p className="panel-title">Coleção</p><h2>{category}</h2></div><span>{categoryProducts.length} peças</span></div>{categoryProducts.map((product) => <article key={product.id}><RemoteImage src={product.image} alt="" /><div><strong>{product.name}</strong><small>{product.tag} · {product.colors.join(", ")} · {product.sizes.join(", ")} · Stock: {product.stock ?? 0}</small></div><span>{formatKz(product.price)}</span><button onClick={() => edit(product)}>Editar</button></article>)}</div></section>;
}

function CategoryManager({ currentCategory, setCategory }: { currentCategory: ProductCategory; setCategory: (category: ProductCategory) => void }) {
  const { categories, addCategory } = useCatalog();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [saving, setSaving] = useState(false);

  const add = async () => {
    const normalized = name.trim();
    if (!normalized) {
      toast.error("Escreve um nome para a categoria.");
      return;
    }

    setSaving(true);
    try {
      const result = await addCategory({ name: normalized, description, image });
      setCategory(result.category.name);
      setName("");
      setDescription("");
      setImage("");
      toast.success(result.storedRemotely ? `Categoria “${result.category.name}” criada no Supabase.` : `Supabase indisponível. Categoria “${result.category.name}” guardada localmente como fallback.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível criar a categoria.");
    } finally {
      setSaving(false);
    }
  };

  return <section className="admin-panel"><p className="panel-title">Categorias</p><h2>Gestão de seções da coleção</h2><div className="form-grid"><label className="wide">Nova categoria<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Casa & Objetos" /></label><label className="wide">Descrição<input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Uma frase curta sobre esta categoria" /></label><label className="wide">Imagem (URL)<input value={image} onChange={(event) => setImage(event.target.value)} placeholder="/assets/... ou https://..." /></label></div><div className="admin-form-actions"><button type="button" className="button button-dark" onClick={add} disabled={saving}>{saving ? "A guardar…" : "Criar categoria"}</button></div><div className="stock-alert-list">{categories.map((category) => <article key={category.name}><div><strong>{category.name}</strong><small>{category.description}</small></div><RemoteImage src={category.image} alt="" /><button type="button" className={currentCategory === category.name ? "button button-teal" : "button button-outline"} onClick={() => setCategory(category.name)}>{currentCategory === category.name ? "Selecionada" : "Usar"}</button></article>)}</div></section>;
}

function Orders() {
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data, isLoading, isError } = trpc.orders.list.useQuery(status ? { page: 1, limit: 50, status } : { page: 1, limit: 50 });
  const orders = data?.orders ?? [];
  const selected = orders.find((order) => order.id === selectedId) ?? null;

  return <section className="orders-panel"><div className="orders-filters">{STATUS_FILTERS.map((filter) => <button key={filter.label} onClick={() => setStatus(filter.value)} className={status === filter.value ? "active" : ""}>{filter.label}</button>)}</div>{isLoading ? <p>A carregar encomendas…</p> : isError ? <p>Não foi possível carregar as encomendas. Tenta novamente.</p> : !orders.length ? <section className="workspace-empty"><div><ShoppingBag size={30} /><p className="panel-title">Encomendas</p><h2>Nenhuma encomenda nesta vista.</h2><p>Quando um cliente confirmar uma encomenda, ela aparece aqui com o estado e as ações de gestão.</p><button className="button button-dark" onClick={() => setStatus(null)}>Ver todas as encomendas<ChevronRight size={17} /></button></div></section> : <div className="admin-layout"><article className="admin-panel order-list-panel"><div className="panel-header"><div><p className="panel-title">Encomendas</p><h2>{status ? ORDER_STATUS_LABEL[status] : data?.total ? `Todas · ${data.total}` : "Todas"}</h2></div></div><div className="order-list">{orders.map((order) => <button key={order.id} onClick={() => setSelectedId(order.id)} className={order.id === selectedId ? "order-row active" : "order-row"}><span className={`status-pill ${order.status}`}>{ORDER_STATUS_LABEL[order.status]}</span><div><strong>{order.orderNumber}</strong><small>{order.customerName} · {order.items.length} {order.items.length === 1 ? "peça" : "peças"}</small></div><span>{formatKz(order.total)}</span><ChevronRight size={16} /></button>)}</div></article>{selected && <OrderDetail order={selected} onUpdated={() => setStatus(null)} />}</div>}</section>;
}

function OrderDetail({ order, onUpdated }: { order: AdminOrder; onUpdated: () => void }) {
  const { data: proofUrl } = trpc.orders.getProofUrl.useQuery({ orderId: order.id }, { enabled: !!order.paymentProofPath });
  const updateStatus = trpc.orders.updateStatus.useMutation();
  const utils = trpc.useUtils();
  const [busy, setBusy] = useState(false);
  const nextActions = ORDER_STATUS_TRANSITIONS[order.status];

  const changeStatus = async (next: OrderStatus) => {
    setBusy(true);
    try {
      const updated = await updateStatus.mutateAsync({ orderId: order.id, status: next });
      await Promise.all([utils.orders.list.invalidate(), utils.orders.stats.invalidate(), utils.inventory.list.invalidate(), utils.orders.getProofUrl.invalidate()]);
      toast.success(`${updated.orderNumber} passou para “${ORDER_STATUS_LABEL[updated.status]}”.`);
      onUpdated();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o estado da encomenda.");
    } finally {
      setBusy(false);
    }
  };

  return <article className="admin-panel order-detail-panel"><div className="panel-header"><div><p className="panel-title">Encomenda</p><h2>{order.orderNumber}</h2></div><span className={`status-pill ${order.status}`}>{ORDER_STATUS_LABEL[order.status]}</span></div><dl className="order-detail-grid"><div><dt>Cliente</dt><dd>{order.customerName}</dd></div><div><dt>Contacto</dt><dd>{order.customerEmail}{order.customerPhone ? ` · ${order.customerPhone}` : ""}</dd></div><div><dt>Pagamento</dt><dd>{order.paymentMethod === "transfer" ? "Transferência" : "Na entrega"}</dd></div><div><dt>Entrega</dt><dd>{order.shippingAddress}<small>{order.province} · {order.municipality}</small></dd></div><div><dt>Data</dt><dd>{new Date(order.createdAt).toLocaleString("pt-PT")}</dd></div><div><dt>Total</dt><dd>{formatKz(order.total)}<small>Subtotal {formatKz(order.subtotal)} · Entrega {formatKz(order.shippingFee)}</small></dd></div></dl><h3>Itens</h3><div className="order-detail-items">{order.items.map((item) => <div key={item.id} className="order-row"><div><strong>{item.productName}</strong><small>{item.selectedColor} · {item.selectedSize} · {item.quantity} un.</small></div><span>{formatKz(item.unitPrice * item.quantity)}</span></div>)}</div>{order.paymentProofPath ? <div className="order-proof"><p className="panel-title">Comprovativo</p>{proofUrl ? <a href={proofUrl} target="_blank" rel="noreferrer">Ver comprovativo <ExternalLink size={14} /></a> : <p>A abrir link seguro…</p>}</div> : <p className="order-proof">Sem comprovativo associado.</p>}{nextActions.length > 0 && <div className="order-actions">{nextActions.map((next) => <button key={next} className={next === "cancelled" ? "button button-outline" : "button button-teal"} onClick={() => changeStatus(next)} disabled={busy || updateStatus.isPending}>{busy ? <Loader2 className="animate-spin" size={16} /> : null} {ORDER_STATUS_LABEL[next] === "Cancelada" ? "Cancelar encomenda" : `Marcar como ${ORDER_STATUS_LABEL[next].toLowerCase()}`}</button>)}</div>}{order.status === "cancelled" && <p className="order-proof">Stock devolvido ao inventário.</p>}</article>;
}

function Workspace({ label, added, setAdded }: { label: string; added: boolean; setAdded: (value: boolean) => void }) { return <section className="workspace-empty"><div><BarChart3 size={30} /><p className="panel-title">{label}</p><h2>Este espaço está pronto para a tua operação.</h2><p>O perfil administrador poderá preencher esta área com informação operacional à medida que a coleção cresce.</p><button className="button button-dark" onClick={() => setAdded(true)}>{added ? "Configuração guardada" : "Configurar esta área"}<ChevronRight size={17} /></button></div></section>; }
