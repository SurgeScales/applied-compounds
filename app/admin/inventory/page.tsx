"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useState, useEffect } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Plus, X, Download, MoreHorizontal } from "lucide-react";
import { getProductBySlug, getStockTrackedProducts } from "@/lib/products";

interface Product {
  _id: string; name: string; dose: string; unit: string; sku: string;
  sold30?:number; category?: string; price: number; cost: number; stock: number;
  minStock: number; leadDays: number; notes?: string;
  catalogSlug?: string; catalogUnitSize?: string;
}

type Filter = "all" | "critical" | "reorder" | "healthy";

function getStatus(p: Product): { label: string; color: string; filterKey: Filter } {
  if (p.stock === 0) return { label: "Critical", color: "bg-red-500/15 text-red-700 border-red-600/30", filterKey: "critical" };
  if (p.stock <= p.minStock) return { label: "Reorder", color: "bg-amber-500/15 text-amber-700 border-amber-600/30", filterKey: "reorder" };
  return { label: "Healthy", color: "bg-emerald-500/15 text-emerald-700 border-emerald-600/30", filterKey: "healthy" };
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

const BLANK: Omit<Product, "_id"> = { name: "", dose: "", unit: "vial", sku: "", price: 0, cost: 0, stock: 0, minStock: 0, leadDays: 21 };

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<Partial<Product> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    adminDemoRequest("/api/admin/inventory")
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = products.filter((p) => {
    if (filter !== "all" && getStatus(p).filterKey !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.dose.toLowerCase().includes(q);
    }
    return true;
  });

  // Group by name
  const groups: Record<string, Product[]> = {};
  for (const p of filtered) {
    if (!groups[p.name]) groups[p.name] = [];
    groups[p.name].push(p);
  }

  const counts = { all: products.length, critical: 0, reorder: 0, healthy: 0 };
  for (const p of products) {
    const s = getStatus(p).filterKey;
    counts[s]++;
  }

  const save = async () => {
    if (!modal) return;
    setSaving(true);
    const isNew = !modal._id;
    const res = await adminDemoRequest("/api/admin/inventory", {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isNew ? modal : { id: modal._id, ...modal }),
    });
    if (res.ok) { setModal(null); load(); } else { const result=await res.json(); alert(result.error ?? "Unable to save inventory."); }
    setSaving(false);
  };

  const del = async (id: string) => {
    if (!confirm("Delete this SKU? This cannot be undone.")) return;
    const result=await adminDemoRequest(`/api/admin/inventory?id=${id}`, { method: "DELETE" });
    if(!result.ok){alert((await result.json()).error);return;}
    setModal(null);
    load();
  };

  const adjustStock = async (id: string, delta: number) => {
    const p = products.find((x) => x._id === id);
    if (!p) return;
    const newStock = Math.max(0, p.stock + delta);
    await adminDemoRequest("/api/admin/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, stock: newStock }),
    });
    load();
  };

  const inputClass = "w-full h-9 px-3 rounded-lg bg-[#faf8f5] border border-[#ebe6dc] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500";
  const cardClass = "bg-[#ffffff] border border-[#ebe6dc] rounded-2xl";
  const catalogProducts = getStockTrackedProducts();
  const linkedCatalog = modal?.catalogSlug
    ? getProductBySlug(modal.catalogSlug)
    : undefined;
  const inventoryNameHint = linkedCatalog?.inventoryNames?.length
    ? linkedCatalog.inventoryNames.join(" or ")
    : linkedCatalog?.shortName;

  return (
    <AdminShell subtitle="Catalog" title="Inventory">
      {/* Header stats */}
      <div className="grid grid-cols-4 gap-3 mb-5">
        {(["all", "critical", "reorder", "healthy"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`${cardClass} px-4 py-3 text-left transition-colors ${filter === f ? "border-blue-500/40 bg-[#f6f3ee]" : "hover:bg-[#faf8f5]"}`}
          >
            <p className="text-lg font-bold text-[var(--admin-on-surface)]">{counts[f]}</p>
            <p className="text-[10px] text-slate-500 capitalize">{f === "all" ? "Products" : f}</p>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex gap-3 mb-4">
        <input
          value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, SKU, dose, category…"
          className="flex-1 h-9 px-3 rounded-lg bg-[#ffffff] border border-[#ebe6dc] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <button onClick={() => {
          const csv = ["SKU,Name,Dose,Price,Cost,Stock,Status",
            ...products.map(p => `${p.sku},${p.name},${p.dose},${p.price},${p.cost},${p.stock},${getStatus(p).label}`)
          ].join("\n");
          const blob = new Blob([csv], { type: "text/csv" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a"); a.href = url; a.download = "inventory.csv"; a.click();
        }} className="h-9 px-3 rounded-lg bg-[#ffffff] border border-[#ebe6dc] text-xs text-slate-600 hover:text-slate-800 flex items-center gap-1.5 transition-colors">
          <Download size={12} /> Export
        </button>
        <button onClick={() => setModal({ ...BLANK })}
          className="h-9 px-3 rounded-lg bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-xs text-[var(--admin-on-surface)] font-medium flex items-center gap-1.5 transition-colors"
        >
          <Plus size={12} /> Add product
        </button>
        <button
          onClick={async () => {
            if (!confirm("Check supplier pricing connection?")) return;
            const res = await adminDemoRequest("/api/admin/inventory/sync-supplier-prices", { method: "POST" });
            const data = await res.json();
            if (res.ok) {
              alert(`Updated ${data.updated} SKU costs.${data.unmatchedCount ? ` ${data.unmatchedCount} items had no price match.` : ""}`);
              load();
            } else {
              alert(data.error ?? "Sync failed.");
            }
          }}
          className="h-9 px-3 rounded-lg bg-[#ffffff] border border-[#ebe6dc] text-xs text-slate-600 hover:text-slate-800 flex items-center gap-1.5 transition-colors"
        >
          Supplier pricing
        </button>
      </div>

      {/* Product list */}
      <div className={`${cardClass} divide-y divide-[#ebe6dc]`}>
        {loading ? (
          [...Array(5)].map((_, i) => (
            <div key={i} className="px-5 py-4 animate-pulse flex items-center gap-3">
              <div className="h-3 w-24 bg-[#f6f3ee] rounded" />
              <div className="h-3 w-16 bg-[#f6f3ee] rounded" />
            </div>
          ))
        ) : Object.keys(groups).length === 0 ? (
          <div className="py-12 text-center text-slate-600 text-xs">No products found.</div>
        ) : (
          Object.entries(groups).map(([name, variants]) => {
            const totalStock = variants.reduce((s, v) => s + v.stock, 0);
            const sold30 = variants.reduce((sum,v)=>sum+(v.sold30??0),0);
            const groupStatus = variants.some((v) => v.stock === 0) ? "critical" :
              variants.some((v) => v.stock <= v.minStock) ? "reorder" : "healthy";
            const groupColor = groupStatus === "critical" ? "bg-red-500" : groupStatus === "reorder" ? "bg-amber-500" : "bg-emerald-500";

            return (
              <div key={name}>
                {variants.length > 1 && (
                  <div className="px-5 py-2 flex items-center gap-2 bg-[#ffffff]">
                    <span className={`w-1.5 h-1.5 rounded-full ${groupColor}`} />
                    <p className="text-xs font-semibold text-slate-800">{name}</p>
                    <p className="text-[10px] text-slate-500">{variants.length} variants · {totalStock} vial total · {sold30} sold 30d</p>
                  </div>
                )}
                {variants.map((p) => {
                  const { label, color } = getStatus(p);
                  return (
                    <div key={p._id} className="admin-inventory-row px-5 py-3 flex items-center gap-3 hover:bg-[#faf8f5] transition-colors">
                      {variants.length === 1 && <span className={`w-1.5 h-1.5 rounded-full ${groupColor}`} />}
                      {variants.length > 1 && <span className="w-1.5" />}
                      <div className="flex items-center gap-2 w-20">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ebe6dc] text-slate-600">{p.dose}</span>
                      </div>
                      <p className="text-xs text-slate-800 w-32 truncate">{variants.length === 1 ? p.name : ""} {p.dose}</p>
                      <p className="text-xs text-slate-600">{fmt(p.price)}<span className="text-slate-600">/vial</span></p>
                      <div className="flex-1" />
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${color}`}>{label}</span>
                      <div className="flex items-center gap-2">
                        <button aria-label={`Decrease ${p.name} ${p.dose} stock`} onClick={() => adjustStock(p._id, -1)} className="w-6 h-6 rounded bg-[#f6f3ee] text-slate-600 hover:text-blue-800 text-sm leading-none">−</button>
                        <span className="text-xs text-slate-800 w-10 text-center">{p.stock} vial</span>
                        <button aria-label={`Increase ${p.name} ${p.dose} stock`} onClick={() => adjustStock(p._id, 1)} className="w-6 h-6 rounded bg-[#f6f3ee] text-slate-600 hover:text-blue-800 text-sm leading-none">+</button>
                      </div>
                      <button aria-label={`Edit ${p.name} ${p.dose}`} onClick={() => setModal({ ...p })} className="ml-2 text-slate-600 hover:text-slate-600 transition-colors">
                        <MoreHorizontal size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="w-full max-w-md bg-[#ffffff] border border-[#ebe6dc] rounded-2xl p-6 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-sm font-bold text-[var(--admin-on-surface)]">{modal._id ? `Edit ${modal.name} · ${modal.dose}` : "New product"}</h3>
              <button onClick={() => setModal(null)} className="text-slate-500 hover:text-slate-800"><X size={16} /></button>
            </div>
            {modal._id && (
              <div className="flex gap-1.5 mb-4 p-1 bg-[#ffffff] rounded-lg">
                <button className="flex-1 py-1.5 rounded text-xs font-medium bg-[#ffffff] text-slate-800">{modal.dose}</button>
                <button className="flex items-center gap-1 px-2 py-1.5 text-xs text-blue-700 hover:text-blue-700">+ Add dose</button>
              </div>
            )}
            {!modal._id && <p className="text-[10px] text-slate-500 mb-4">Each dose is its own product — share the name across variants.</p>}

            <div className="space-y-3 text-xs">
              <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px]">Identity</p>
              <div>
                <label className="block text-slate-600 mb-1">Name *</label>
                <input value={modal.name ?? ""} onChange={(e) => setModal((m) => ({ ...m, name: e.target.value }))} placeholder="e.g. BPC-157" className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">Dose</label>
                  <input value={modal.dose ?? ""} onChange={(e) => setModal((m) => ({ ...m, dose: e.target.value }))} placeholder="10mg" className={inputClass} />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Unit</label>
                  <input value={modal.unit ?? "vial"} onChange={(e) => setModal((m) => ({ ...m, unit: e.target.value }))} className={inputClass} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">SKU</label>
                  <input value={modal.sku ?? ""} onChange={(e) => setModal((m) => ({ ...m, sku: e.target.value }))} className={inputClass} />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Category</label>
                  <input value={modal.category ?? ""} onChange={(e) => setModal((m) => ({ ...m, category: e.target.value }))} className={inputClass} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">Catalog product</label>
                  <select
                    value={modal.catalogSlug ?? ""}
                    onChange={(e) => {
                      const slug = e.target.value;
                      setModal((m) =>
                        m
                          ? {
                              ...m,
                              catalogSlug: slug || undefined,
                              catalogUnitSize: m.dose || m.catalogUnitSize,
                            }
                          : m,
                      );
                    }}
                    className={inputClass}
                  >
                    <option value="">— Not linked —</option>
                    {catalogProducts.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.shortName ?? p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Catalog size</label>
                  <select
                    value={modal.catalogUnitSize ?? modal.dose ?? ""}
                    onChange={(e) =>
                      setModal((m) => ({
                        ...m,
                        catalogUnitSize: e.target.value || undefined,
                      }))
                    }
                    className={inputClass}
                    disabled={!modal.catalogSlug}
                  >
                    <option value="">— Select size —</option>
                    {(linkedCatalog?.unitSizes ?? []).map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Catalog slug (advanced)</label>
                <input value={modal.catalogSlug ?? ""} onChange={(e) => setModal((m) => ({ ...m, catalogSlug: e.target.value }))} placeholder="retatrutide-reference-material" className={inputClass} />
              </div>
              <p className="text-[10px] text-slate-600">
                Links this SKU to the storefront.
                {inventoryNameHint
                  ? ` Use inventory name "${inventoryNameHint}" or set catalog slug + size above.`
                  : " Auto-matches by name + dose when blank."}
              </p>

              <p className="font-semibold text-slate-500 uppercase tracking-wider text-[10px] pt-2">Pricing &amp; Supply</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">Price (retail)</label>
                  <input type="number" step="0.01" value={modal.price ?? 0} onChange={(e) => setModal((m) => ({ ...m, price: Number(e.target.value) }))} className={inputClass} />
                  {modal.cost && modal.price ? <p className="text-[10px] text-emerald-500 mt-0.5">Margin: {fmt((modal.price - modal.cost))} ({(((modal.price - modal.cost) / modal.price) * 100).toFixed(1)}%)</p> : null}
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Cost</label>
                  <input type="number" step="0.01" value={modal.cost ?? 0} onChange={(e) => setModal((m) => ({ ...m, cost: Number(e.target.value) }))} className={inputClass} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">Lead days</label>
                  <input type="number" value={modal.leadDays ?? 21} onChange={(e) => setModal((m) => ({ ...m, leadDays: Number(e.target.value) }))} className={inputClass} />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Min stock</label>
                  <input type="number" value={modal.minStock ?? 0} onChange={(e) => setModal((m) => ({ ...m, minStock: Number(e.target.value) }))} className={inputClass} />
                </div>
              </div>
              {modal._id && (
                <div>
                  <label className="block text-slate-600 mb-1">Stock</label>
                  <input type="number" value={modal.stock ?? 0} onChange={(e) => setModal((m) => ({ ...m, stock: Number(e.target.value) }))} className={inputClass} />
                </div>
              )}
              <div>
                <label className="block text-slate-600 mb-1">Notes</label>
                <textarea value={modal.notes ?? ""} onChange={(e) => setModal((m) => ({ ...m, notes: e.target.value }))} rows={2} className={`${inputClass} h-auto py-2`} />
              </div>
            </div>

            <div className="flex gap-2 mt-5">
              {modal._id && (
                <button onClick={() => del(modal._id!)} className="h-9 px-3 rounded-xl border border-red-700/40 text-red-700 text-xs hover:bg-red-950/30 transition-colors">
                  Delete
                </button>
              )}
              <button onClick={() => setModal(null)} className="flex-1 h-9 rounded-xl border border-[#ebe6dc] text-slate-600 text-xs hover:text-slate-800 transition-colors">
                Cancel
              </button>
              <button onClick={save} disabled={saving} className="flex-1 h-9 rounded-xl bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-[var(--admin-on-surface)] text-xs font-semibold transition-colors disabled:opacity-50">
                {saving ? "Saving…" : modal._id ? "Save changes" : "Create product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
