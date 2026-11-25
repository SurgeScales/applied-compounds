"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useState, useEffect } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Download, Plus, X, ChevronRight } from "lucide-react";

type Range = "today" | "7d" | "30d" | "90d" | "all";

interface OrderItem { name: string; dose: string; qty: number; unitPrice: number; lineTotal: number; sku: string }
interface Order {
  _id: string; orderRef: string; customer: string; contact?: string;
  channel: string; payment: string; items: OrderItem[];
  subtotal: number; discount: number; shipping: number; total: number;
  protection?: number; paymentFee?: number; netTotal?: number; grossTotal?: number;
  note?: string; voided: boolean; createdAt: string;
  checkoutId?: string;
  fulfillmentStatus?: string;
  trackingNumber?: string;
  fulfillmentOrderId?: number;
  fulfillmentSyncError?: string;
}

const PAYMENT_ICONS: Record<string, string> = {
  cash: "💵", zelle: "🟡", cash_app: "💚", crypto: "₿", card: "💳", other: "•••",
};

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

export default function OrdersPage() {
  const [range, setRange] = useState<Range>("30d");
  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [netTotal, setNetTotal] = useState(0);
  const [processingFees, setProcessingFees] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Order | null>(null);
  const [shipSyncLoading, setShipSyncLoading] = useState(false);
  const [shipSyncMessage, setShipSyncMessage] = useState<string | null>(null);
  const [trackingRefreshLoading, setTrackingRefreshLoading] = useState(false);

  const load = () => {
    setLoading(true);
    adminDemoRequest(`/api/admin/orders?range=${range}&search=${encodeURIComponent(search)}`)
      .then((r) => r.json())
      .then((d) => {
        setOrders(d.orders ?? []);
        setTotal(d.grossTotal ?? d.total ?? 0);
        setNetTotal(d.netTotal ?? 0);
        setProcessingFees(d.processingFees ?? 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [range]);
  useEffect(() => { const t = setTimeout(load, 400); return () => clearTimeout(t); }, [search]);

  const voidOrder = async (id: string) => {
    if (!confirm("Void this order? Stock will be restored.")) return;
    await adminDemoRequest("/api/admin/orders", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, voided: true }) });
    setSelected(null);
    load();
  };

  const syncFulfillment = async (order: Order) => {
    if (!order.checkoutId) return;
    setShipSyncLoading(true);
    setShipSyncMessage(null);
    try {
      const res = await adminDemoRequest("/api/admin/orders/sync-fulfillment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkoutId: order.checkoutId, orderId: order._id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setShipSyncMessage(data.error ?? data.message ?? "fulfillment provider sync failed.");
        return;
      }
      setShipSyncMessage(
        data.alreadySynced
          ? `Already in fulfillment provider (#${data.orderId}).`
          : `Synced to fulfillment provider (#${data.orderId}).`,
      );
      load();
      setSelected((current) =>
        current && current._id === order._id
          ? { ...current, fulfillmentOrderId: data.orderId, fulfillmentSyncError: undefined }
          : current,
      );
    } catch {
      setShipSyncMessage("Network error while syncing to fulfillment provider.");
    } finally {
      setShipSyncLoading(false);
    }
  };

  const refreshTracking = async (order: Order) => {
    if (!order.fulfillmentOrderId && !order.checkoutId) return;
    setTrackingRefreshLoading(true);
    setShipSyncMessage(null);
    try {
      const res = await adminDemoRequest("/api/admin/orders/refresh-shipment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkoutId: order.checkoutId,
          fulfillmentOrderId: order.fulfillmentOrderId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setShipSyncMessage(data.message ?? data.error ?? "Could not refresh tracking.");
        return;
      }
      setShipSyncMessage(
        data.emailSent
          ? `Shipped · tracking ${data.trackingNumber} · customer emailed`
          : `Shipped · tracking ${data.trackingNumber}`,
      );
      load();
      setSelected((current) =>
        current && current._id === order._id
          ? {
              ...current,
              trackingNumber: data.trackingNumber,
              fulfillmentStatus: "shipped",
            }
          : current,
      );
    } catch {
      setShipSyncMessage("Network error while refreshing tracking.");
    } finally {
      setTrackingRefreshLoading(false);
    }
  };

  const cardClass = "bg-[#ffffff] border border-[#ebe6dc] rounded-2xl";

  return (
    <AdminShell subtitle="Sales Log" title="Orders">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-slate-600">
          {orders.length} shown · {fmt(total)} gross · {fmt(netTotal)} net earnings
          {processingFees > 0 ? ` · ${fmt(processingFees)} fees` : ""}
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const csv = ["Date,Customer,Channel,Payment,Items,Total",
                ...orders.map(o => `${o.createdAt},${o.customer},${o.channel},${o.payment},${o.items.length},${o.total}`)
              ].join("\n");
              const blob = new Blob([csv], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a"); a.href = url; a.download = "orders.csv"; a.click();
            }}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#ffffff] border border-[#ebe6dc] text-xs text-slate-600 hover:text-slate-800 transition-colors"
          >
            <Download size={12} /> Export CSV
          </button>
          <a href="/admin/new-sale" className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-xs text-[var(--admin-on-surface)] font-medium transition-colors">
            <Plus size={12} /> New order
          </a>
        </div>
      </div>

      {/* Search + range */}
      <div className="flex gap-3 mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer, note, channel…"
          className="flex-1 h-9 px-3 rounded-lg bg-[#ffffff] border border-[#ebe6dc] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        {(["today", "7d", "30d", "90d", "all"] as Range[]).map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`h-9 px-3 rounded-lg text-xs font-medium transition-colors ${
              range === r ? "bg-blue-600 [--admin-on-surface:white] text-[var(--admin-on-surface)]" : "bg-[#ffffff] border border-[#ebe6dc] text-slate-600 hover:text-slate-800"
            }`}
          >
            {r === "today" ? "Today" : r === "all" ? "All time" : `Last ${r}`}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className={cardClass}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#ebe6dc]">
                {["When", "Customer", "Channel", "Payment", "Items", "Total", ""].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i} className="border-b border-[#ebe6dc]">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-3 bg-[#f6f3ee] rounded animate-pulse w-16" /></td>
                    ))}
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-slate-600 text-xs">No orders found.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr
                    key={o._id}
                    onClick={() => setSelected(o)}
                    className={`border-b border-[#ebe6dc] cursor-pointer hover:bg-[#faf8f5] transition-colors ${o.voided ? "opacity-40" : ""}`}
                  >
                    <td className="px-4 py-3 text-slate-600">{new Date(o.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{o.customer}</td>
                    <td className="px-4 py-3">
                      <span className="px-1.5 py-0.5 rounded bg-[#ebe6dc] text-slate-600">{o.channel.replace("_", " ")}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{PAYMENT_ICONS[o.payment] ?? ""} {o.payment}</td>
                    <td className="px-4 py-3 text-slate-600">{o.items.length}</td>
                    <td className={`px-4 py-3 ${o.voided ? "line-through opacity-60" : ""}`}>
                      <div className="leading-tight">
                        <p className="font-semibold text-slate-800">{fmt(o.grossTotal ?? o.total)}</p>
                        {o.channel === "online" && o.payment === "card" && o.netTotal != null && (
                          <p className="text-[10px] font-semibold text-emerald-700 mt-0.5">
                            {fmt(o.netTotal)} net
                          </p>
                        )}
                        {o.paymentFee != null && o.paymentFee > 0 && (
                          <p className="text-[10px] text-slate-500 mt-0.5">
                            −{fmt(o.paymentFee)} fee
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3"><ChevronRight size={12} className="text-slate-600" /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md bg-[#ffffff] border border-[#ebe6dc] rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-sm font-bold text-[var(--admin-on-surface)]">Order details</h3>
              <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-slate-800 transition-colors">
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-3 mb-5 text-xs">
              <div><p className="text-slate-500">Customer</p><p className="text-slate-800 font-medium">{selected.customer}</p></div>
              <div><p className="text-slate-500">Contact</p><p className="text-slate-800">{selected.contact ?? "—"}</p></div>
              <div><p className="text-slate-500">Channel</p><p className="text-slate-800">{selected.channel.replace("_", " ")}</p></div>
              <div><p className="text-slate-500">Payment</p><p className="text-slate-800">{PAYMENT_ICONS[selected.payment]} {selected.payment}</p></div>
              <div className="col-span-2"><p className="text-slate-500">When</p><p className="text-slate-800">{new Date(selected.createdAt).toLocaleString()}</p></div>
              {selected.checkoutId && <div className="col-span-2"><p className="text-slate-500">Web checkout ID</p><p className="text-slate-800 font-mono text-[11px]">{selected.checkoutId}</p></div>}
              {selected.trackingNumber && <div className="col-span-2"><p className="text-slate-500">Tracking</p><p className="text-slate-800 font-mono">{selected.trackingNumber}</p></div>}
              {selected.fulfillmentStatus && <div><p className="text-slate-500">Fulfillment</p><p className="text-slate-800">{selected.fulfillmentStatus.replace("_", " ")}</p></div>}
              {selected.checkoutId && (
                <div className="col-span-2">
                  <p className="text-slate-500">fulfillment provider</p>
                  <p className="text-slate-800">
                    {selected.fulfillmentOrderId
                      ? `Synced · #${selected.fulfillmentOrderId}`
                      : selected.fulfillmentSyncError
                        ? `Not synced · ${selected.fulfillmentSyncError}`
                        : "Not synced yet"}
                  </p>
                </div>
              )}
              {selected.note && <div className="col-span-2"><p className="text-slate-500">Note</p><p className="text-slate-800">{selected.note}</p></div>}
            </div>

            <div className="bg-[#faf8f5] rounded-xl p-4 space-y-2 mb-4">
              {selected.items.map((item, i) => (
                <div key={i} className="flex justify-between text-xs">
                  <div>
                    <p className="text-slate-800 font-medium">{item.name} {item.dose}</p>
                    <p className="text-slate-500">{item.qty} × {fmt(item.unitPrice)}</p>
                  </div>
                  <p className="text-slate-800 font-semibold">{fmt(item.lineTotal)}</p>
                </div>
              ))}
              <div className="border-t border-[#ebe6dc] pt-2 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{fmt(selected.subtotal)}</span></div>
                {selected.discount > 0 && <div className="flex justify-between text-amber-700"><span>Coupon discount</span><span>−{fmt(selected.discount)}</span></div>}
                {selected.shipping > 0 && <div className="flex justify-between text-slate-600"><span>Shipping</span><span>{fmt(selected.shipping)}</span></div>}
                <div className="flex justify-between text-base font-bold text-[var(--admin-on-surface)] pt-1"><span>Charged</span><span className="text-blue-700">{fmt(selected.total)}</span></div>
                {selected.netTotal != null && selected.channel === "online" && selected.payment === "card" && (
                  <>
                    <div className="flex justify-between text-emerald-700"><span>Net earnings</span><span>{fmt(selected.netTotal)}</span></div>
                    {selected.paymentFee != null && selected.paymentFee > 0 && (
                      <div className="flex justify-between text-slate-500"><span>Processing fee</span><span>−{fmt(selected.paymentFee)}</span></div>
                    )}
                  </>
                )}
              </div>
            </div>

            {!selected.voided && selected.checkoutId && !selected.fulfillmentOrderId && (
              <button
                onClick={() => syncFulfillment(selected)}
                disabled={shipSyncLoading}
                className="w-full h-9 rounded-xl border border-blue-600/40 text-blue-700 text-xs font-medium hover:bg-blue-950/30 transition-colors flex items-center justify-center gap-1.5 mb-3 disabled:opacity-60"
              >
                {shipSyncLoading ? "Syncing to fulfillment provider…" : "Push to fulfillment provider"}
              </button>
            )}
            {!selected.voided && selected.fulfillmentOrderId && (
              <button
                onClick={() => refreshTracking(selected)}
                disabled={trackingRefreshLoading}
                className="w-full h-9 rounded-xl border border-emerald-600/40 text-emerald-700 text-xs font-medium hover:bg-emerald-950/30 transition-colors flex items-center justify-center gap-1.5 mb-3 disabled:opacity-60"
              >
                {trackingRefreshLoading
                  ? "Checking fulfillment provider…"
                  : selected.trackingNumber
                    ? "Re-sync tracking from fulfillment provider"
                    : "Mark shipped & send tracking"}
              </button>
            )}
            {shipSyncMessage && (
              <p className={`text-xs mb-3 ${shipSyncMessage.includes("failed") || shipSyncMessage.includes("Not") ? "text-amber-700" : "text-emerald-700"}`}>
                {shipSyncMessage}
              </p>
            )}

            {!selected.voided && (
              <button
                onClick={() => voidOrder(selected._id)}
                className="w-full h-9 rounded-xl border border-red-700/40 text-red-700 text-xs font-medium hover:bg-red-950/30 transition-colors flex items-center justify-center gap-1.5"
              >
                🗑 Void order
              </button>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
