"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useState, useEffect, useRef } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { FileCheck, Upload, Download, CheckCircle2, AlertCircle, FlaskConical, Loader2 } from "lucide-react";
import { getCatalogProducts } from "@/lib/products";
import type { CoaSummary } from "@/lib/coa-types";

const PRODUCTS = getCatalogProducts().map((p) => ({ slug: p.slug, name: p.name }));

const BLANK = {
  productSlug: "",
  productName: "",
  lotNumber: "",
  coaNumber: "",
  purity: "",
  analysisDate: "",
  lab: "Independent laboratory",
};

export default function AdminCoaPage() {
  const [coas, setCoas] = useState<CoaSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [file, setFile] = useState<File | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }

  const load = () => {
    setLoading(true);
    adminDemoRequest("/api/admin/coa")
      .then((r) => r.json())
      .then((data) => setCoas(data.coas ?? []))
      .catch(() => showToast("error", "Failed to load COAs."))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  function handleProductChange(slug: string) {
    const product = PRODUCTS.find((p) => p.slug === slug);
    setForm((f) => ({ ...f, productSlug: slug, productName: product?.name ?? "" }));
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) { showToast("error", "Please select a PDF file."); return; }
    if (!form.productSlug) { showToast("error", "Please select a product."); return; }

    setUploading(true);
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    fd.append("pdf", file);

    try {
      const res = await adminDemoRequest("/api/admin/coa", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) { showToast("error", data.error ?? "Upload failed."); return; }
      showToast("success", `COA for ${data.coa.productName} uploaded successfully.`);
      setForm(BLANK);
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      load();
    } catch {
      showToast("error", "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  const INPUT = "w-full h-10 px-3 rounded-xl border border-[#ebe6dc] bg-[#ffffff] text-sm text-[var(--admin-on-surface)] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
  const LABEL = "block text-xs font-semibold text-slate-600 mb-1";

  return (
    <AdminShell title="COA Management" icon={<FileCheck size={18} />}>
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium shadow-lg ${
          toast.type === "success"
            ? "bg-emerald-900/80 border-emerald-700 text-emerald-200"
            : "bg-red-900/80 border-red-700 text-red-200"
        }`}>
          {toast.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          {toast.message}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6">

        {/* COA table */}
        <div className="bg-[#ffffff] border border-[#ebe6dc] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#ebe6dc] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--admin-on-surface)]">Current COAs</h2>
            <button onClick={load} className="text-xs text-slate-600 hover:text-blue-800 transition-colors">Refresh</button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16 text-slate-600">
              <Loader2 size={20} className="animate-spin mr-2" /> Loading…
            </div>
          ) : coas.length === 0 ? (
            <p className="text-center text-slate-500 py-16 text-sm">No COAs found. Upload one to get started.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-600 border-b border-[#ebe6dc]">
                    {["Product", "Lot #", "COA #", "Purity", "Analysis Date", "Lab", ""].map((h) => (
                      <th key={h} className="px-4 py-3 text-left font-medium whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {coas.map((coa) => (
                    <tr key={coa.id} className="border-b border-[#ebe6dc] hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3 text-[var(--admin-on-surface)] font-medium whitespace-nowrap max-w-[200px] truncate">
                        {coa.productName}
                      </td>
                      <td className="px-4 py-3 text-slate-800 font-mono text-xs whitespace-nowrap">{coa.lotNumber}</td>
                      <td className="px-4 py-3 text-slate-800 font-mono text-xs whitespace-nowrap">{coa.coaNumber}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-900/30 border border-emerald-700/40 px-2 py-0.5 rounded-full">
                          <FlaskConical size={10} />
                          {coa.purity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-800 text-xs whitespace-nowrap">
                        {new Date(coa.analysisDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs whitespace-nowrap">{coa.lab ?? "—"}</td>
                      <td className="px-4 py-3">
                        <a
                          href={coa.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-blue-700 hover:text-blue-700 transition-colors font-medium"
                        >
                          <Download size={12} />
                          PDF
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Upload form */}
        <div className="bg-[#ffffff] border border-[#ebe6dc] rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-5 pb-4 border-b border-[#ebe6dc]">
            <Upload size={16} className="text-blue-700" />
            <h2 className="text-sm font-semibold text-[var(--admin-on-surface)]">Upload New COA</h2>
          </div>

          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className={LABEL}>Product *</label>
              <select
                className={INPUT}
                value={form.productSlug}
                onChange={(e) => handleProductChange(e.target.value)}
                required
              >
                <option value="">Select a product…</option>
                {PRODUCTS.map((p) => (
                  <option key={p.slug} value={p.slug}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL}>Lot Number *</label>
                <input
                  className={INPUT}
                  placeholder="2026-001"
                  value={form.lotNumber}
                  onChange={(e) => setForm((f) => ({ ...f, lotNumber: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className={LABEL}>COA # *</label>
                <input
                  className={INPUT}
                  placeholder="COA-2026-XXXXX"
                  value={form.coaNumber}
                  onChange={(e) => setForm((f) => ({ ...f, coaNumber: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={LABEL}>Purity *</label>
                <input
                  className={INPUT}
                  placeholder="99.90%"
                  value={form.purity}
                  onChange={(e) => setForm((f) => ({ ...f, purity: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className={LABEL}>Analysis Date *</label>
                <input
                  type="date"
                  className={INPUT}
                  value={form.analysisDate}
                  onChange={(e) => setForm((f) => ({ ...f, analysisDate: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <label className={LABEL}>Lab</label>
              <input
                className={INPUT}
                placeholder="Independent laboratory"
                value={form.lab}
                onChange={(e) => setForm((f) => ({ ...f, lab: e.target.value }))}
              />
            </div>

            <div>
              <label className={LABEL}>COA PDF *</label>
              <div className="relative">
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  id="coa-pdf-input"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  required
                />
                <label
                  htmlFor="coa-pdf-input"
                  className="flex items-center gap-3 w-full h-10 px-3 rounded-xl border border-dashed border-[#ebe6dc] bg-[#ffffff] text-sm cursor-pointer hover:border-blue-500 transition-colors"
                >
                  <Upload size={14} className="text-slate-600 shrink-0" />
                  <span className={file ? "text-[var(--admin-on-surface)]" : "text-slate-500"}>
                    {file ? file.name : "Choose PDF…"}
                  </span>
                </label>
              </div>
              {file && (
                <p className="text-xs text-slate-600 mt-1">{(file.size / 1024).toFixed(1)} KB</p>
              )}
            </div>

            <button
              type="submit"
              disabled={uploading}
              className="w-full h-10 rounded-xl bg-blue-600 [--admin-on-surface:white] hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-[var(--admin-on-surface)] text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              {uploading ? <><Loader2 size={14} className="animate-spin" /> Uploading…</> : <><Upload size={14} /> Upload COA</>}
            </button>
          </form>
        </div>
      </div>
    </AdminShell>
  );
}
