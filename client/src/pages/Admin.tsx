/** AODA Editorial Matéria Viva — estúdio de catálogo, reservado a perfis administradores. */
import { AlertTriangle, BarChart3, Box, CheckCircle2, ChevronRight, CreditCard, ImagePlus, LayoutDashboard, Loader2, LockKeyhole, PackagePlus, Search, Settings, Shapes, ShoppingBag, Tag, UsersRound, X } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { formatKz, type Product, type ProductCategory } from "@/data/catalog";
import { useCatalog } from "@/contexts/CatalogContext";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { aodaAsset } from "@/lib/assets";
import { RemoteImage } from "@/components/RemoteImage";
import { toast } from "sonner";

const nav = [[LayoutDashboard, "Visão geral"], [Box, "Produtos"], [Shapes, "Categorias"], [Tag, "Marcas"], [ShoppingBag, "Encomendas"], [UsersRound, "Clientes"], [Settings, "Definições"]] as const;
const categories: ProductCategory[] = ["T-shirts", "Casacos", "Acessórios", "Objetos", "Edições"];

export default function Admin() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <AdminAccess title="A preparar o estúdio." message="Estamos a confirmar o teu perfil AODA." />;
  if (!isAuthenticated) return <AdminAccess title="O estúdio é reservado." message="Entra com a conta de administrador para gerir produtos, categorias e encomendas." login />;
  if (user?.role !== "admin") return <AdminAccess title="Este é um perfil Cliente." message="O teu perfil pode guardar peças e comprar. A gestão do catálogo está reservada ao administrador." />;
  return <AdminWorkspace />;
}

function AdminAccess({ title, message, login = false }: { title: string; message: string; login?: boolean }) {
  return <div className="admin-access"><div><LockKeyhole size={30} /><p className="eyebrow dark"><span /> AODA / acesso protegido</p><h1>{title}</h1><p>{message}</p><div>{login ? <button type="button" onClick={() => startLogin()} className="button button-dark">Entrar como administrador <ChevronRight size={17} /></button> : <Link href="/account" className="button button-dark">Ir para a minha conta <ChevronRight size={17} /></Link>}<Link href="/shop" className="text-link">Explorar a coleção</Link></div></div></div>;
}

function AdminWorkspace() {
  const [tab, setTab] = useState("Visão geral");
  const [category, setCategory] = useState<ProductCategory>("T-shirts");
  const [added, setAdded] = useState(false);
  const { products } = useCatalog();
  return <div className="admin-shell"><aside className="admin-sidebar"><div className="admin-logo"><img src={aodaAsset("favicon")} alt="" /> <span>AODA<br /><em>Estúdio</em></span></div><p className="admin-caption">Gestão de coleção</p><nav>{nav.map(([Icon, label]) => <button key={label} onClick={() => setTab(label)} className={tab === label ? "active" : ""}><Icon size={18} />{label}</button>)}</nav><div className="admin-owner"><div>AD</div><span>Administrador AODA<small>Gestão autorizada</small></span></div></aside><main className="admin-main"><header className="admin-top"><div><p className="eyebrow dark"><span /> Estúdio AODA / administrador</p><h1>{tab}</h1></div><div><button className="admin-search"><Search size={17} /> Procurar</button><button className="button button-dark" onClick={() => setTab("Produtos")}><PackagePlus size={17} /> Nova peça</button></div></header>{tab === "Visão geral" ? <Dashboard setTab={setTab} products={products} /> : tab === "Produtos" ? <Products category={category} setCategory={setCategory} products={products} /> : <Workspace label={tab} added={added} setAdded={setAdded} />}</main></div>;
}

function Dashboard({ setTab, products }: { setTab: (tab: string) => void; products: Product[] }) {
  const { data: lowStock = [], isLoading } = trpc.inventory.lowStock.useQuery();
  return <><section className="metrics-grid"><Metric icon={<CreditCard />} label="Vendas este mês" value="0 Kz" note="Pronto para ligar às encomendas" /><Metric icon={<ShoppingBag />} label="Encomendas" value="0" note="Nenhum pedido pendente" /><Metric icon={<Box />} label="Peças ativas" value={String(products.length)} note="Entre 5 categorias" /><Metric icon={<AlertTriangle />} label="Stock baixo" value={isLoading ? "—" : String(lowStock.length)} note={lowStock.length ? "Requer reposição" : "Inventário saudável"} /></section><section className="admin-layout"><article className="admin-panel quick-start"><p className="panel-title">Gestão autorizada</p><h2>O estúdio cresce contigo.</h2><p>Como administrador, podes criar e editar produtos, organizar categorias e preparar cada entrada da coleção.</p><div className="quick-actions"><button onClick={() => setTab("Produtos")}><PackagePlus size={18} /><span><strong>Adicionar uma peça</strong><small>Roupa, casaco, acessório ou objeto</small></span><ChevronRight size={18} /></button><button onClick={() => setTab("Categorias")}><Shapes size={18} /><span><strong>Organizar categorias</strong><small>Define como a coleção é descoberta</small></span><ChevronRight size={18} /></button></div></article><article className="admin-panel collection-status"><p className="panel-title">Estado da coleção</p><div className="collection-ring"><span>{lowStock.length}</span><small>alertas ativos</small></div><div className="status-list"><span><i /> Stock sincronizado no checkout</span><span><i /> Reserva atómica por encomenda</span><span><i /> Limiar de alerta: 5 unidades</span></div></article></section><section className="admin-panel stock-alert-panel"><div className="panel-header"><div><p className="panel-title">Inventário / atenção</p><h2>{lowStock.length ? "Peças a esgotar" : "Stock sob controlo"}</h2></div><AlertTriangle size={21} /></div>{isLoading ? <p>A atualizar inventário…</p> : lowStock.length ? <div className="stock-alert-list">{lowStock.map((item) => <article key={item.externalId}><RemoteImage src={item.image || aodaAsset("favicon")} alt="" /><div><strong>{item.name}</strong><small>{item.category} · alerta abaixo de {item.lowStockThreshold} un.</small></div><b className={item.stock === 0 ? "out" : ""}>{item.stock === 0 ? "Esgotado" : `${item.stock} un.`}</b></article>)}</div> : <p className="stock-healthy">Nenhuma peça está abaixo do limiar de 5 unidades. O estúdio está em equilíbrio.</p>}<button onClick={() => setTab("Produtos")} className="text-link">Atualizar stock no catálogo <ChevronRight size={17} /></button></section><section className="admin-panel table-panel"><div className="panel-header"><div><p className="panel-title">Peças recentes</p><h2>Catálogo publicado</h2></div><button onClick={() => setTab("Produtos")}>Gerir catálogo <ChevronRight size={17} /></button></div><table><thead><tr><th>Peça</th><th>Categoria</th><th>Preço</th><th>Estado</th></tr></thead><tbody>{products.slice(0, 4).map((product) => <tr key={product.id}><td className="product-cell"><RemoteImage src={product.image} alt="" />{product.name}</td><td>{product.category}</td><td>{formatKz(product.price)}</td><td><span className="status-pill"><CheckCircle2 size={13} /> Ativa</span></td></tr>)}</tbody></table></section></>;
}

function Metric({ icon, label, value, note }: { icon: React.ReactNode; label: string; value: string; note: string }) { return <article className="metric"><div>{icon}</div><p>{label}</p><strong>{value}</strong><span>{note}</span></article>; }

function Products({ category, setCategory, products }: { category: ProductCategory; setCategory: (category: ProductCategory) => void; products: Product[] }) {
  const { addProduct, updateProduct, uploadProductImage } = useCatalog();
  const blank = { name: "", price: "", stock: "", brand: "AODA", description: "", sizes: "", colors: "" };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<Product | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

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

  return <section className="admin-products"><div className="product-form-card"><p className="panel-title">{editing ? "Editar peça" : "Criar uma peça"}</p><h2>{editing ? editing.name : "Nova entrada de coleção"}</h2><p>{editing ? "Atualiza os detalhes editoriais, comerciais e visuais desta peça." : "Carrega imagens diretamente para a galeria do produto e publica a nova entrada."}</p><div className="form-grid"><label>Nome da peça<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ex.: T-shirt Bantu" /></label><label>Categoria<select value={category} onChange={(event) => setCategory(event.target.value as ProductCategory)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label><label>Preço em Kz<input value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} inputMode="numeric" placeholder="Ex.: 20000" /></label><label>Stock disponível<input value={form.stock} onChange={(event) => setForm({ ...form, stock: event.target.value })} inputMode="numeric" placeholder="Ex.: 12" /></label><label>Etiqueta<input value={form.brand} onChange={(event) => setForm({ ...form, brand: event.target.value })} placeholder="Ex.: Nova peça" /></label><label>Tamanhos<input value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} placeholder="Ex.: S, M, L, XL" /><small>Separar por vírgulas.</small></label><label>Cores<input value={form.colors} onChange={(event) => setForm({ ...form, colors: event.target.value })} placeholder="Ex.: Carvão, Marfim" /><small>Separar por vírgulas.</small></label><label className="wide">Descrição<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Material, corte, edição, história da peça…" /></label><label className="wide image-upload-field"><span>Galeria de imagens</span><input type="file" accept="image/*" multiple onChange={selectImages} disabled={uploading} /><div className="upload-dropzone">{uploading ? <><Loader2 className="animate-spin" size={19} /> A enviar imagens…</> : <><ImagePlus size={19} /> Escolher imagens <small>JPG, PNG ou WebP · até 10 MB cada</small></>}</div></label>{images.length > 0 && <div className="image-previews wide">{images.map((image) => <div key={image}><RemoteImage src={image} alt="Pré-visualização da galeria" /><button type="button" onClick={() => setImages((current) => current.filter((item) => item !== image))} aria-label="Remover imagem"><X size={15} /></button></div>)}</div>}</div><div className="admin-form-actions"><button type="button" onClick={save} disabled={uploading} className="button button-teal">{editing ? "Guardar alterações" : "Guardar peça"} <ChevronRight size={17} /></button>{editing && <button type="button" className="button button-outline" onClick={reset}>Cancelar edição</button>}</div></div><div className="admin-panel product-list"><div className="panel-header"><div><p className="panel-title">Coleção</p><h2>{category}</h2></div><span>{categoryProducts.length} peças</span></div>{categoryProducts.map((product) => <article key={product.id}><RemoteImage src={product.image} alt="" /><div><strong>{product.name}</strong><small>{product.tag} · {product.colors.join(", ")} · {product.sizes.join(", ")} · Stock: {product.stock ?? 0}</small></div><span>{formatKz(product.price)}</span><button onClick={() => edit(product)}>Editar</button></article>)}</div></section>;
}

function Workspace({ label, added, setAdded }: { label: string; added: boolean; setAdded: (value: boolean) => void }) { return <section className="workspace-empty"><div><BarChart3 size={30} /><p className="panel-title">{label}</p><h2>Este espaço está pronto para a tua operação.</h2><p>O perfil administrador poderá preencher esta área com informação operacional à medida que a coleção cresce.</p><button className="button button-dark" onClick={() => setAdded(true)}>{added ? "Configuração guardada" : "Configurar esta área"}<ChevronRight size={17} /></button></div></section>; }
