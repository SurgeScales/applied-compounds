"use client";
import { adminDemoRequest } from "@/lib/admin-demo";
import { useRef, useState } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";

interface VariantDraft {
  size: string;
  price: string; // dollars, as typed
  stock: string;
}

const BLANK_VARIANT: VariantDraft = { size: "", price: "", stock: "" };
const CATEGORIES = ["Single compounds", "Blends", "Solutions"];

const INPUT =
  "w-full h-10 px-3 rounded-xl border border-[#ebe6dc] bg-[#ffffff] text-sm text-[var(--admin-on-surface)] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
const LABEL = "block text-xs font-semibold text-slate-600 mb-1";

export function AddProductModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [variants, setVariants] = useState<VariantDraft[]>([{ ...BLANK_VARIANT }]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function updateVariant(i: number, patch: Partial<VariantDraft>) {
    setVariants((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function addVariant() {
    setVariants((rows) => [...rows, { ...BLANK_VARIANT }]);
  }
  function removeVariant(i: number) {
    setVariants((rows) => (rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows));
  }
  function pickImage(f: File | null) {
    setFile(f);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) { setError("Enter a material name."); return; }
    if (description.trim().length < 5) { setError("Add a short description."); return; }
    const parsedVariants = variants.map((v) => ({
      size: v.size.trim(),
      price: Math.round(Number(v.price) * 100),
      stock: Math.round(Number(v.stock)),
    }));
    if (parsedVariants.some((v) => !v.size)) { setError("Every presentation needs a size."); return; }
    if (parsedVariants.some((v) => !Number.isFinite(v.price) || v.price <= 0)) { setError("Enter a valid price for every presentation."); return; }
    if (parsedVariants.some((v) => !Number.isFinite(v.stock) || v.stock < 0)) { setError("Enter a valid stock count for every presentation."); return; }

    setSaving(true);
    const fd = new FormData();
    fd.append("name", name.trim());
    fd.append("category", category);
    fd.append("description", description.trim());
    fd.append("variants", JSON.stringify(parsedVariants));
    if (file) fd.append("image", file);
    try {
      const res = await adminDemoRequest("/api/admin/catalog-products", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Unable to add this material."); setSaving(false); return; }
      onCreated();
      onClose();
    } catch {
      setError("Unable to add this material. Please try again.");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg max-h-[90vh] overflow-auto rounded-2xl bg-white border border-[#ebe6dc] shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#ebe6dc]">
          <h2 className="text-sm font-semibold text-slate-800">Add a new material</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="h-8 w-8 grid place-items-center rounded-lg hover:bg-[#f6f3ee] text-slate-500">
            <X size={16} />
          </button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-4">
          <div>
            <label className={LABEL}>Material name</label>
            <input className={INPUT} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Selank" required />
          </div>
          <div>
            <label className={LABEL}>Category</label>
            <select className={INPUT} value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className={LABEL}>Description</label>
            <textarea className={`${INPUT} h-20 py-2`} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Reference material for qualified in-vitro laboratory research." required />
          </div>
          <div>
            <label className={LABEL}>Product image</label>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 h-10 px-3 rounded-xl border border-[#ebe6dc] text-xs text-slate-600 hover:bg-[#f6f3ee]">
                <Upload size={14} /> {file ? "Change image" : "Upload image"}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => pickImage(e.target.files?.[0] ?? null)} />
              {preview ? <img src={preview} alt="" className="h-12 w-12 rounded-lg object-cover border border-[#ebe6dc]" /> : <span className="text-[11px] text-slate-500">Optional · defaults to the standard reference-vial photo</span>}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={LABEL + " mb-0"}>Vial presentations</label>
              <button type="button" onClick={addVariant} className="inline-flex items-center gap-1 text-[11px] text-blue-700 hover:text-blue-600">
                <Plus size={12} /> Add size
              </button>
            </div>
            <div className="space-y-2">
              {variants.map((v, i) => (
                <div key={i} className="grid grid-cols-[1fr_90px_80px_auto] gap-2 items-center">
                  <input className={INPUT} placeholder="Size, e.g. 10mg" value={v.size} onChange={(e) => updateVariant(i, { size: e.target.value })} required />
                  <input className={INPUT} type="number" min="0" step="0.01" placeholder="Price $" value={v.price} onChange={(e) => updateVariant(i, { price: e.target.value })} required />
                  <input className={INPUT} type="number" min="0" step="1" placeholder="Stock" value={v.stock} onChange={(e) => updateVariant(i, { stock: e.target.value })} required />
                  <button type="button" onClick={() => removeVariant(i)} disabled={variants.length === 1} aria-label="Remove size" className="h-8 w-8 grid place-items-center rounded-lg text-slate-400 hover:text-red-600 disabled:opacity-30">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
          {error ? <p className="text-xs text-red-600">{error}</p> : null}
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="h-9 px-4 rounded-lg text-xs text-slate-600 hover:bg-[#f6f3ee]">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-xs font-medium text-white">
              {saving ? "Adding…" : "Add material"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
