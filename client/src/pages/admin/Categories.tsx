import { Archive, Loader2, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { aodaAsset } from "@/lib/assets";
import { trpc } from "@/lib/trpc";
import { RemoteImage } from "@/components/RemoteImage";
import type { AdminCategory } from "./types";

type CategoryForm = { name: string; description: string; image: string };

const BLANK: CategoryForm = { name: "", description: "", image: "" };

export default function Categories() {
  const utils = trpc.useUtils();
  const query = trpc.categories.adminList.useQuery();
  const inventory = trpc.inventory.adminList.useQuery();
  const create = trpc.categories.create.useMutation();
  const update = trpc.categories.update.useMutation();
  const remove = trpc.categories.remove.useMutation();
  const [form, setForm] = useState<CategoryForm>(BLANK);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const categories = (query.data ?? []) as AdminCategory[];
  const products = inventory.data ?? [];

  const refresh = async () => {
    await Promise.all([utils.categories.adminList.invalidate(), utils.categories.list.invalidate(), utils.inventory.adminList.invalidate(), utils.inventory.list.invalidate()]);
  };

  const reset = () => {
    setEditing(null);
    setForm(BLANK);
  };

  const save = async () => {
    try {
      const name = form.name.trim();
      if (name.length < 2) throw new Error("Indica um nome com pelo menos 2 caracteres.");
      const payload = { name, description: form.description.trim() || undefined, image: form.image.trim() || undefined };
      if (editing) {
        await update.mutateAsync({ id: editing.id, ...payload });
        toast.success("Categoria atualizada.");
      } else {
        await create.mutateAsync(payload);
        toast.success("Categoria criada.");
      }
      await refresh();
      reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível guardar a categoria.");
    }
  };

  const edit = (category: AdminCategory) => {
    setEditing(category);
    setForm({ name: category.name, description: category.description, image: category.image });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggle = async (category: AdminCategory) => {
    const active = !category.active;
    if (!active && !window.confirm(`Arquivar a categoria “${category.name}”? As peças associadas continuam no catálogo, mas a categoria fica oculta.`)) return;
    try {
      await update.mutateAsync({ id: category.id, active });
      await refresh();
      toast.success(active ? "Categoria reativada." : "Categoria arquivada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível alterar a categoria.");
    }
  };

  const eliminate = async (category: AdminCategory) => {
    if (!window.confirm(`Eliminar a categoria “${category.name}”? Só é possível se não tiver peças associadas.`)) return;
    try {
      await remove.mutateAsync({ id: category.id });
      await refresh();
      if (editing?.id === category.id) reset();
      toast.success("Categoria eliminada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível eliminar a categoria.");
    }
  };

  if (query.isLoading) return <p>A carregar categorias…</p>;
  if (query.isError) return <p className="admin-error">Não foi possível carregar as categorias.</p>;

  return (
    <section className="admin-categories">
      <div className="product-form-card">
        <p className="panel-title">{editing ? "Editar categoria" : "Nova categoria"}</p>
        <h2>{editing ? editing.name : "Organizar a coleção"}</h2>
        <p>As categorias definem como as peças aparecem na loja. Uma categoria arquivada deixa de ser mostrada, mas preserva o histórico das peças.</p>
        <div className="form-grid">
          <label>Nome<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ex.: Acessórios" /></label>
          <label>Imagem (URL opcional)<input value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} placeholder="https://… ou /assets/…" /></label>
          <label className="wide">Descrição<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Como esta categoria deve ser apresentada…" /></label>
        </div>
        <div className="admin-form-actions">
          <button type="button" className="button button-teal" onClick={() => void save()} disabled={create.isPending || update.isPending}>
            {create.isPending || update.isPending ? <Loader2 className="animate-spin" size={17} /> : <Plus size={17} />}{editing ? "Guardar alterações" : "Criar categoria"}
          </button>
          {editing && <button type="button" className="button button-outline" onClick={reset}><RotateCcw size={16} /> Cancelar</button>}
        </div>
      </div>
      <div className="admin-panel">
        <div className="panel-header"><div><p className="panel-title">Categorias</p><h2>{categories.length} registos</h2></div></div>
        <div className="category-list">
          {categories.map((category) => {
            const count = products.filter((product) => product.category === category.name).length;
            return (
              <article key={category.id} className={category.active ? "" : "archived"}>
                <RemoteImage src={category.image || aodaAsset("favicon")} alt="" />
                <div><strong>{category.name} {!category.active && <span className="admin-badge muted">Arquivada</span>}</strong><small>{count} {count === 1 ? "peça" : "peças"} · {category.description || "Sem descrição"}</small></div>
                <div className="admin-row-actions">
                  <button type="button" onClick={() => edit(category)}><Pencil size={13} /> Editar</button>
                  <button type="button" onClick={() => void toggle(category)}>{category.active ? <><Archive size={13} /> Arquivar</> : <><RotateCcw size={13} /> Reativar</>}</button>
                  <button type="button" className="danger" onClick={() => void eliminate(category)}><Trash2 size={13} /> Eliminar</button>
                </div>
              </article>
            );
          })}
          {!categories.length && <p className="admin-empty">Ainda não há categorias. Cria a primeira para organizar a coleção.</p>}
        </div>
      </div>
    </section>
  );
}
