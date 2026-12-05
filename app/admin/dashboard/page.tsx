"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useState, useEffect } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { DollarSign, TrendingUp, Percent, Package, AlertTriangle, ChevronRight } from "lucide-react";

type Range = "7d" | "30d" | "90d" | "ytd";

interface DashData {
  stats: {
    grossRevenue: number;
    netRevenue: number;
    processingFees: number;
    profit: number;
    margin: number;
    unitsSold: number;
    orderCount: number;
    revenue?: number;
  };
  chartData: { date: string; grossRevenue: number; netRevenue: number; profit: number }[];
  topProducts: { name: string; units: number; revenue: number }[];
  inventoryStats: { skusTracked: number; unitsOnHand: number; inventoryCost: number; reorderNow: number };
  reorderQueue: { name: string; dose: string; sku: string; stock: number }[];
  recentOrders: {
    id: string;
    orderRef: string;
    customer: string;
    channel: string;
    total: number;
    netTotal: number;
    paymentFee: number;
    createdAt: string;
  }[];
  pendingAffiliatePayouts: {
    id: string;
    affiliateDisplayName: string;
    contactEmail: string;
    contactPhone: string;
    amountCents: number;
    status: string;
    requestedAt: string;
  }[];
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n);
}
function fmtShort(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n);
}

export default function DashboardPage() {
  const [range, setRange] = useState<Range>("30d");
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    function loadDashboard() {
      setLoading(true);
      adminDemoRequest(`/api/admin/dashboard?range=${range}`)
        .then((r) => r.json())
        .then((payload) => {
          if (!cancelled) setData(payload);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    loadDashboard();
    const interval = setInterval(loadDashboard, 15_000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [range]);

  const cardClass = "bg-[#ffffff] border border-[#ebe6dc] rounded-2xl p-5";

  return (
    <AdminShell subtitle="Practice numbers — see your real orders under “Your store” in the menu" title="Sales snapshot">
      {/* Header row */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-xs text-slate-500">A practice view of profit, pipeline, and reorder intelligence. For your real sales, open Orders under “Your store.”</p>
        <div className="flex items-center gap-1 bg-[#ffffff] border border-[#ebe6dc] rounded-lg p-1">
          {(["7d", "30d", "90d", "ytd"] as Range[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                range === r ? "bg-blue-600 [--admin-on-surface:white] text-[var(--admin-on-surface)]" : "text-slate-600 hover:text-slate-800"
              }`}
            >
              {r.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-4 gap-4 mb-6 animate-pulse">
          {[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-[#ffffff] rounded-2xl" />)}
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Gross revenue", value: fmt(data?.stats.grossRevenue ?? 0), sub: `${data?.stats.orderCount ?? 0} demo orders · recorded total`, icon: DollarSign, color: "text-blue-700" },
              { label: "Net earnings", value: fmt(data?.stats.netRevenue ?? 0), sub: "Demo receipts after sample fees", icon: TrendingUp, color: "text-emerald-700" },
              { label: "Processing fees", value: fmt(data?.stats.processingFees ?? 0), sub: "Sample processing fees", icon: Percent, color: "text-violet-700" },
              { label: "Units sold", value: String(data?.stats.unitsSold ?? 0), sub: `${(data?.stats.margin ?? 0).toFixed(1)}% net margin`, icon: Package, color: "text-amber-700" },
            ].map(({ label, value, sub, icon: Icon, color }) => (
              <div key={label} className={cardClass}>
                <div className="flex items-start justify-between mb-3">
                  <Icon size={16} className={color} />
                </div>
                <p className="text-2xl font-bold text-[var(--admin-on-surface)]">{value}</p>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-1">{label}</p>
                <p className="text-xs text-slate-600 mt-0.5">{sub}</p>
              </div>
            ))}
          </div>

          {/* Chart + top products */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-6">
            <div className={`${cardClass} lg:col-span-3`}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Gross &amp; net revenue</p>
                  <p className="text-xs text-slate-500">Daily totals across the selected range.</p>
                </div>
                <div className="flex items-center gap-3 text-[10px]">
                  <span className="flex items-center gap-1 text-blue-700"><span className="w-2 h-0.5 bg-blue-400 inline-block rounded" /> Gross</span>
                  <span className="flex items-center gap-1 text-emerald-700"><span className="w-2 h-0.5 bg-emerald-400 inline-block rounded" /> Net</span>
                  <span className="flex items-center gap-1 text-violet-700"><span className="w-2 h-0.5 bg-violet-400 inline-block rounded" /> Profit</span>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={data?.chartData ?? []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ebe6dc" />
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#456b66" }} tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fontSize: 9, fill: "#456b66" }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    contentStyle={{ background: "#ffffff", border: "1px solid #ebe6dc", borderRadius: 8, fontSize: 11 }}
                    labelStyle={{ color: "#528179" }}
                  />
                  <Line type="monotone" dataKey="grossRevenue" stroke="#5bd6c7" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="netRevenue" stroke="#2eb981" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="profit" stroke="#9ee6e7" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className={`${cardClass} lg:col-span-2`}>
              <p className="text-sm font-semibold text-slate-800 mb-1">Top products</p>
              <p className="text-xs text-slate-500 mb-3">By revenue</p>
              <div className="space-y-2">
                {(data?.topProducts ?? []).map((p, i) => (
                  <div key={p.name} className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-600 w-3">{i + 1}.</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <p className="text-xs text-slate-800 truncate">{p.name}</p>
                        <p className="text-xs font-semibold text-emerald-700 ml-2">{fmtShort(p.revenue)}</p>
                      </div>
                      <div className="h-1 bg-[#ebe6dc] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500/60 rounded-full"
                          style={{ width: `${Math.min(100, (p.revenue / ((data?.topProducts[0]?.revenue ?? 1) || 1)) * 100)}%` }}
                        />
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-600 w-8 text-right">{p.units}u</p>
                  </div>
                ))}
                {(data?.topProducts ?? []).length === 0 && (
                  <p className="text-xs text-slate-600 text-center py-4">No sales in this range.</p>
                )}
              </div>
            </div>
          </div>

          {/* Bottom row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              { label: "SKUs Tracked", value: data?.inventoryStats.skusTracked ?? 0, icon: "📦" },
              { label: "Units on Hand", value: data?.inventoryStats.unitsOnHand ?? 0, icon: "📊" },
              { label: "Inventory @ Cost", value: fmtShort(data?.inventoryStats.inventoryCost ?? 0), icon: "💰" },
              { label: "Reorder Now", value: data?.inventoryStats.reorderNow ?? 0, icon: "⚠", urgent: (data?.inventoryStats.reorderNow ?? 0) > 0 },
            ].map(({ label, value, icon, urgent }) => (
              <div key={label} className={`${cardClass} ${urgent ? "border-amber-700/40" : ""}`}>
                <p className="text-2xl mb-1">{icon}</p>
                <p className={`text-2xl font-bold ${urgent ? "text-amber-700" : "text-[var(--admin-on-surface)]"}`}>{value}</p>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Reorder queue + recent sales + affiliate payouts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            <div className={cardClass}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-slate-800">Reorder queue</p>
                <a href="/admin/inventory" className="text-xs text-blue-700 hover:underline">Open →</a>
              </div>
              <div className="space-y-2">
                {(data?.reorderQueue ?? []).map((p) => (
                  <div key={p.sku} className="flex items-center justify-between rounded-lg bg-[#ffffff] px-3 py-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={12} className={p.stock === 0 ? "text-red-700" : "text-amber-700"} />
                      <div>
                        <p className="text-xs text-slate-800">{p.name} · {p.dose}</p>
                        <p className="text-[10px] text-slate-500">{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</p>
                      </div>
                    </div>
                    <a href="/admin/inventory" className="text-[10px] text-blue-700 border border-blue-600/30 rounded px-2 py-0.5 hover:bg-blue-600/10 transition-colors">
                      Manage
                    </a>
                  </div>
                ))}
                {(data?.reorderQueue ?? []).length === 0 && (
                  <p className="text-xs text-slate-600 text-center py-4">All products stocked ✓</p>
                )}
              </div>
            </div>

            <div className={cardClass}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-slate-800">Recent sales</p>
                <a href="/admin/orders" className="text-xs text-blue-700 hover:underline">All orders →</a>
              </div>
              <div className="space-y-1.5">
                {(data?.recentOrders ?? []).map((o) => (
                  <div key={o.id} className="flex items-center justify-between rounded-lg bg-[#ffffff] px-3 py-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-600/15 border border-blue-500/20 flex items-center justify-center">
                        <span className="text-[10px] font-bold text-blue-700">{o.customer[0]?.toUpperCase()}</span>
                      </div>
                      <div>
                        <p className="text-xs text-slate-800">{o.customer}</p>
                        <p className="text-[10px] text-slate-500">{new Date(o.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-right">
                      <span className="text-[10px] text-slate-500 bg-[#ebe6dc] rounded px-1.5 py-0.5">{o.channel.replace("_", " ")}</span>
                      <div>
                        <p className="text-xs font-semibold text-emerald-700">{fmt(o.netTotal)}</p>
                        {o.paymentFee > 0 && (
                          <p className="text-[10px] text-slate-500">{fmt(o.total)} gross · −{fmt(o.paymentFee)} fee</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {(data?.recentOrders ?? []).length === 0 && (
                  <p className="text-xs text-slate-600 text-center py-4">No recent orders.</p>
                )}
              </div>
            </div>
          </div>

          <div className={cardClass}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">Affiliate payout requests</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Local payout records. No payments or partner messages are sent.
                </p>
              </div>
              <a href="/admin/affiliates" className="text-xs text-blue-700 hover:underline">Manage →</a>
            </div>
            <div className="space-y-1.5">
              {(data?.pendingAffiliatePayouts ?? []).map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-lg bg-[#ffffff] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-800 truncate">{p.affiliateDisplayName}</p>
                    <p className="text-[10px] text-slate-600 truncate">{p.contactEmail}</p>
                    {p.contactPhone && (
                      <p className="text-[10px] text-slate-500 truncate">{p.contactPhone}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <p className="text-xs font-semibold text-emerald-700">{fmt(p.amountCents / 100)}</p>
                    <p className="text-[10px] text-slate-500 uppercase">{p.status}</p>
                  </div>
                </div>
              ))}
              {(data?.pendingAffiliatePayouts ?? []).length === 0 && (
                <p className="text-xs text-slate-600 text-center py-4">No pending affiliate payouts.</p>
              )}
            </div>
          </div>
        </>
      )}
    </AdminShell>
  );
}
