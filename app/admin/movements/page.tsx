"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useState, useEffect } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ArrowUpCircle, ArrowDownCircle } from "lucide-react";

interface Movement {
  _id: string; productId?: string; sku: string; name: string; dose?: string;
  direction: "in" | "out"; qty: number;
  reason: "order" | "adjustment" | "void" | "damage";
  note?: string; orderRef?: string; createdAt: string;
}

const REASON_LABEL: Record<string, string> = {
  order: "Sale", adjustment: "Manual adj.", void: "Void", damage: "Damage",
};
const REASON_COLOR: Record<string, string> = {
  order: "text-blue-700", adjustment: "text-violet-700", void: "text-amber-700", damage: "text-red-700",
};

export default function MovementsPage() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    adminDemoRequest("/api/admin/movements")
      .then((r) => r.json())
      .then((d) => setMovements(d.movements ?? []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = movements.filter((m) => {
    if (filter !== "all" && m.direction !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return m.name?.toLowerCase().includes(q) || m.sku?.toLowerCase().includes(q) || (m.orderRef ?? "").toLowerCase().includes(q);
    }
    return true;
  });

  const totalIn = movements.filter((m) => m.direction === "in").reduce((s, m) => s + m.qty, 0);
  const totalOut = movements.filter((m) => m.direction === "out").reduce((s, m) => s + m.qty, 0);

  return (
    <AdminShell subtitle="Stock Audit" title="Movements">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        {[
          { label: "Total entries", value: movements.length, color: "text-slate-800" },
          { label: "Units received", value: `+${totalIn}`, color: "text-emerald-700" },
          { label: "Units dispatched", value: `−${totalOut}`, color: "text-red-700" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-[#ffffff] border border-[#ebe6dc] rounded-2xl px-5 py-4">
            <p className={`text-xl font-bold ${color}`}>{value}</p>
            <p className="text-[10px] text-slate-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Filter row */}
      <div className="flex items-center gap-3 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, SKU, ref…"
          className="flex-1 h-9 px-3 rounded-lg bg-[#ffffff] border border-[#ebe6dc] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        {(["all", "in", "out"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`h-9 px-3 rounded-lg text-xs font-medium transition-colors ${
              filter === f ? "bg-blue-600 [--admin-on-surface:white] text-[var(--admin-on-surface)]" : "bg-[#ffffff] border border-[#ebe6dc] text-slate-600 hover:text-slate-800"
            }`}
          >
            {f === "all" ? "All" : f === "in" ? "↑ In" : "↓ Out"}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-[#ffffff] border border-[#ebe6dc] rounded-2xl overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#ebe6dc]">
              {["Direction", "Product", "Qty", "Reason", "Reference", "When"].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(8)].map((_, i) => (
                <tr key={i} className="border-b border-[#ebe6dc]">
                  {[...Array(6)].map((_, j) => (
                    <td key={j} className="px-4 py-3"><div className="h-3 bg-[#f6f3ee] rounded animate-pulse w-16" /></td>
                  ))}
                </tr>
              ))
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-12 text-slate-600">No movements found.</td></tr>
            ) : (
              filtered.map((m) => (
                <tr key={m._id} className="border-b border-[#ebe6dc] hover:bg-[#faf8f5] transition-colors">
                  <td className="px-4 py-3">
                    {m.direction === "in" ? (
                      <div className="flex items-center gap-1.5 text-emerald-700"><ArrowUpCircle size={13} />In</div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-red-700"><ArrowDownCircle size={13} />Out</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-slate-800 font-medium">{m.name} {m.dose}</p>
                    <p className="text-slate-600">{m.sku}</p>
                  </td>
                  <td className={`px-4 py-3 font-bold ${m.direction === "in" ? "text-emerald-700" : "text-red-700"}`}>
                    {m.direction === "in" ? "+" : "−"}{m.qty}
                  </td>
                  <td className={`px-4 py-3 font-medium ${REASON_COLOR[m.reason] ?? "text-slate-600"}`}>
                    {REASON_LABEL[m.reason] ?? m.reason}
                  </td>
                  <td className="px-4 py-3 text-slate-500 font-mono text-[10px]">
                    {m.orderRef ?? "—"}
                    {m.note && <p className="text-slate-600">{m.note}</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(m.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
