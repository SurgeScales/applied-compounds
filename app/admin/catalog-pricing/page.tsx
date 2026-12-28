"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProductIdentityEditor,ExportCatalogChanges } from '@/components/admin/ProductIdentityEditor';
import { AddProductModal } from '@/components/admin/AddProductModal';
import { DollarSign, Eye, EyeOff, Plus, RotateCcw, Save, Search } from "lucide-react";

interface PriceRow {
  slug: string;
  urlSlug: string;
  name: string;
  shortName?: string;
  unitSize: string;
  defaultPriceCents: number | null;
  overridePriceCents: number | null;
  effectivePriceCents: number | null;
}

interface EditedPrice {
  priceDollars: string;
  reset: boolean;
}

function fmt(cents: number | null) {
  if (cents === null) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

function centsFromDollars(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100);
}

function dollarsFromCents(cents: number | null): string {
  if (cents === null) return "";
  return (cents / 100).toFixed(2);
}

const inputClass =
  "w-full h-9 px-3 rounded-lg bg-[#faf8f5] border border-[#ebe6dc] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500";

export default function CatalogPricingPage() {
  const [rows, setRows] = useState<PriceRow[]>([]);
  const [edited, setEdited] = useState<Record<string, EditedPrice>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [view, setView] = useState<"all" | "listed" | "hidden">("all");

  const rowKey = (row: PriceRow) => `${row.slug}::${row.unitSize}`;

  const load = () => {
    setLoading(true);
    Promise.all([
      adminDemoRequest("/api/admin/catalog-pricing").then((r) => r.json()),
      adminDemoRequest("/api/admin/catalog-products").then((r) => r.json()),
    ])
      .then(([pricing, catalogProducts]) => {
        setRows(pricing.rows ?? []);
        setEdited({});
        setHiddenIds(catalogProducts.hidden ?? []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  async function toggleHidden(slug: string, hidden: boolean) {
    setTogglingId(slug);
    const res = await adminDemoRequest("/api/admin/catalog-products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: slug, hidden }),
    });
    if (res.ok) load(); else setTogglingId(null);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) =>
        row.name.toLowerCase().includes(q) ||
        row.shortName?.toLowerCase().includes(q) ||
        row.slug.toLowerCase().includes(q) ||
        row.unitSize.toLowerCase().includes(q),
    );
  }, [rows, search]);

  const productIds = useMemo(() => [...new Set(rows.map((row) => row.slug))], [rows]);
  const hiddenCount = productIds.filter((id) => hiddenIds.includes(id)).length;
  const listedCount = productIds.length - hiddenCount;

  const groups = useMemo(() => {
    const map = new Map<string, PriceRow[]>();
    for (const row of filtered) {
      const hidden = hiddenIds.includes(row.slug);
      if ((view === "listed" && hidden) || (view === "hidden" && !hidden)) continue;
      const label = row.slug;
      if (!map.has(label)) map.set(label, []);
      map.get(label)!.push(row);
    }
    return [...map.entries()];
  }, [filtered, hiddenIds, view]);

  const pendingCount = Object.keys(edited).length;

  const getDisplayState = (row: PriceRow) => {
    const key = rowKey(row);
    const draft = edited[key];
    if (!draft) {
      return {
        priceDollars: dollarsFromCents(row.effectivePriceCents),
        isOverride: row.overridePriceCents !== null,
        isDirty: false,
        isReset: false,
      };
    }
    return {
      priceDollars: draft.reset ? dollarsFromCents(row.defaultPriceCents) : draft.priceDollars,
      isOverride: draft.reset ? false : row.overridePriceCents !== null || draft.priceDollars !== dollarsFromCents(row.defaultPriceCents),
      isDirty: true,
      isReset: draft.reset,
    };
  };

  const setPrice = (row: PriceRow, priceDollars: string) => {
    const key = rowKey(row);
    setEdited((prev) => ({
      ...prev,
      [key]: { priceDollars, reset: false },
    }));
    setMessage(null);
  };

  const resetRow = (row: PriceRow) => {
    const key = rowKey(row);
    setEdited((prev) => ({
      ...prev,
      [key]: { priceDollars: dollarsFromCents(row.defaultPriceCents), reset: true },
    }));
    setMessage(null);
  };

  const save = async () => {
    if (pendingCount === 0) return;
    setSaving(true);
    setMessage(null);

    const updates = Object.entries(edited).map(([key, draft]) => {
      const [slug, unitSize] = key.split("::");
      if (draft.reset) {
        return { slug, unitSize, priceCents: null };
      }
      return {
        slug,
        unitSize,
        priceCents: centsFromDollars(draft.priceDollars),
      };
    });

    if(Object.values(edited).some(draft=>!draft.reset&&centsFromDollars(draft.priceDollars)===null)){setMessage("Enter a valid price greater than zero, or use Reset.");setSaving(false);return;}
    const res = await adminDemoRequest("/api/admin/catalog-pricing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ updates }),
    });
    const data = await res.json();

    if (!res.ok) {
      setMessage(data.error ?? "Unable to save catalog prices.");
      setSaving(false);
      return;
    }

    setRows(data.rows ?? []);
    setEdited({});
    setMessage(`Saved ${data.saved ?? 0} price(s)${data.removed ? `, reset ${data.removed}` : ""}.`);
    setSaving(false);
  };

  return (
    <AdminShell subtitle="Storefront" title="Catalog & Pricing">
      <div className="space-y-4">
        <ExportCatalogChanges/>
        <div className="rounded-xl border border-[#ebe6dc] bg-[#ffffff]/80 p-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Edit product names, website URLs, and prices across the storefront.
            Changes apply in this browser preview. Product names and URLs can change while inventory, orders, and certificates remain linked.
            Use Hide and Unhide to choose which materials appear on the storefront; hidden materials keep their stock, prices and order history.
            All compounds remain labeled Reference Material. Image labels are managed separately.
          </p>
        </div>

        <div role="group" aria-label="Storefront visibility" className="inline-flex rounded-lg border border-[#ebe6dc] bg-[#ffffff]/80 p-1 gap-1">
          {([["all", `All (${productIds.length})`], ["listed", `On storefront (${listedCount})`], ["hidden", `Hidden (${hiddenCount})`]] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => setView(key)}
              className={`h-8 px-3 rounded-md text-xs font-medium transition-colors ${view === key ? "bg-[#f6f3ee] text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product or size…"
              className={`${inputClass} pl-9`}
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg border border-[#ebe6dc] text-xs font-medium text-slate-700 hover:bg-[#f6f3ee] transition-colors"
            >
              <Plus size={14} />
              Add material
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving || pendingCount === 0}
              className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 disabled:opacity-40 disabled:hover:bg-blue-600 [--admin-on-surface:white] text-xs font-medium text-[var(--admin-on-surface)] transition-colors"
            >
              <Save size={14} />
              {saving ? "Saving…" : `Save changes${pendingCount ? ` (${pendingCount})` : ""}`}
            </button>
          </div>
        </div>

        {showAdd ? <AddProductModal onClose={() => setShowAdd(false)} onCreated={load} /> : null}

        {message ? (
          <p className="text-xs text-emerald-700">{message}</p>
        ) : null}

        {loading ? (
          <p className="text-xs text-slate-500">Loading catalog prices…</p>
        ) : (
          <div className="space-y-4">
            {groups.map(([label, groupRows]) => {
              const isHidden = hiddenIds.includes(label);
              return (
              <section
                key={label}
                className={`rounded-xl border border-[#ebe6dc] bg-[#ffffff]/60 overflow-hidden ${isHidden ? "opacity-60" : ""}`}
              >
                <div className="px-4 py-3 border-b border-[#ebe6dc] flex items-center gap-2">
                  <DollarSign size={14} className="text-blue-700" />
                  <h2 className="text-sm font-semibold text-slate-800">{groupRows[0].name}</h2>
                  <span className="text-[10px] text-slate-500">Reference Material</span>
                  {isHidden ? <span className="text-[10px] text-amber-700 font-medium">Hidden from storefront</span> : <span className="text-[10px] text-emerald-700 font-medium">On storefront</span>}
                  <button
                    type="button"
                    onClick={() => toggleHidden(label, !isHidden)}
                    aria-label={`${isHidden ? "Unhide" : "Hide"} ${groupRows[0].name}`}
                    disabled={togglingId === label}
                    className="ml-auto inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-[#ebe6dc] text-[11px] text-slate-600 hover:bg-[#f6f3ee] disabled:opacity-40"
                  >
                    {isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
                    {isHidden ? "Unhide" : "Hide"}
                  </button>
                </div>
                <ProductIdentityEditor id={groupRows[0].slug} name={groupRows[0].name} urlSlug={groupRows[0].urlSlug} onSaved={detail=>setRows(current=>current.map(row=>row.slug===detail.id?{...row,name:detail.name,shortName:detail.name,urlSlug:detail.urlSlug}:row))}/>
                <div className="divide-y divide-[#ebe6dc]">
                  {groupRows.map((row) => {
                    const state = getDisplayState(row);
                    return (
                      <div
                        key={rowKey(row)}
                        className="px-4 py-3 grid grid-cols-1 sm:grid-cols-[120px_1fr_auto_auto] gap-3 sm:items-center"
                      >
                        <div>
                          <p className="text-xs font-medium text-slate-800">{row.unitSize}</p>
                          <p className="text-[10px] text-slate-500">
                            Default {fmt(row.defaultPriceCents)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500">$</span>
                          <input
                            type="number"
                            aria-label={`Price for ${row.name} ${row.unitSize}`}
                            min="0"
                            step="0.01"
                            value={state.priceDollars}
                            onChange={(e) => setPrice(row, e.target.value)}
                            className={inputClass}
                          />
                        </div>
                        <div className="text-xs">
                          {state.isReset ? (
                            <span className="text-amber-700">Reset pending</span>
                          ) : state.isOverride ? (
                            <span className="text-blue-700">Override active</span>
                          ) : (
                            <span className="text-slate-500">Using default</span>
                          )}
                          {state.isDirty ? (
                            <span className="ml-2 text-slate-600">· unsaved</span>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => resetRow(row)}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#ebe6dc] text-[11px] text-slate-600 hover:text-slate-800 hover:bg-[#f6f3ee] transition-colors"
                        >
                          <RotateCcw size={12} />
                          Reset
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
