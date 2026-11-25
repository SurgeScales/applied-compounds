"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import {shippingProtection} from "@/lib/commerce";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { Plus, X, Check, ChevronRight } from "lucide-react";

interface Product { _id: string; name: string; dose: string; sku: string; price: number; stock: number }
interface CartItem { productId: string; sku: string; name: string; dose: string; qty: number; unitPrice: number; lineTotal: number; cogs: number }

const CHANNELS = ["in_person", "private_sale", "online", "wholesale"] as const;
const PAYMENTS = ["cash", "zelle", "cash_app", "crypto", "card", "other"] as const;
const LABELS: Record<string, string> = {
  in_person: "In-person", private_sale: "Private sale", online: "Online", wholesale: "Wholesale",
  cash: "Cash", zelle: "Zelle", cash_app: "Cash App", crypto: "Crypto", card: "Card", other: "Other",
};

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

export default function NewSalePage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState("");
  const [contact, setContact] = useState("");
  const [channel, setChannel] = useState<typeof CHANNELS[number]>("in_person");
  const [payment, setPayment] = useState<typeof PAYMENTS[number]>("cash");
  const [discount, setDiscount] = useState(0);
  const [protectionEnabled,setProtectionEnabled]=useState(false);
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    adminDemoRequest("/api/admin/inventory")
      .then((r) => r.json())
      .then((d) => setProducts(d.products ?? []));
  }, []);

  const filtered = products.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.dose.toLowerCase().includes(q);
  });

  const addToCart = (p: Product) => {
    const existing = cart.find((c) => c.sku === p.sku);
    if (existing) {
      setCart(cart.map((c) => c.sku === p.sku ? { ...c, qty: c.qty + 1, lineTotal: (c.qty + 1) * c.unitPrice } : c));
    } else {
      setCart([...cart, { productId: p._id, sku: p.sku, name: p.name, dose: p.dose, qty: 1, unitPrice: p.price, lineTotal: p.price, cogs: 0 }]);
    }
  };

  const updateQty = (sku: string, qty: number) => {
    if (qty <= 0) { setCart(cart.filter((c) => c.sku !== sku)); return; }
    setCart(cart.map((c) => c.sku === sku ? { ...c, qty, lineTotal: qty * c.unitPrice } : c));
  };

  const updatePrice = (sku: string, price: number) => {
    setCart(cart.map((c) => c.sku === sku ? { ...c, unitPrice: price, lineTotal: c.qty * price } : c));
  };

  const subtotal = cart.reduce((s, c) => s + c.lineTotal, 0);
  const beforeProtection=Math.max(0,subtotal-discount);
  const protection=shippingProtection(Math.round(beforeProtection*100),protectionEnabled)/100;
  const total = beforeProtection+protection;

  const submit = async () => {
    if (cart.length === 0) { alert("Add at least one product."); return; }
    setLoading(true);
    try {
      const res = await adminDemoRequest("/api/admin/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer: customer || "Walk-in", contact, channel, payment, items: cart, subtotal, discount, total, note, protectionEnabled }),
      });
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => router.push("/admin/orders"), 2000);
      } else {
        const d = await res.json();
        alert(d.error ?? "Failed to create order.");
      }
    } finally { setLoading(false); }
  };

  if (success) {
    return (
      <AdminShell subtitle="New Sale" title="Order Created">
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <div className="w-14 h-14 rounded-full bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
            <Check size={24} className="text-emerald-700" />
          </div>
          <p className="text-base font-semibold text-slate-800">Order recorded successfully</p>
          <p className="text-xs text-slate-500">Redirecting to orders…</p>
        </div>
      </AdminShell>
    );
  }

  const inputClass = "w-full h-9 px-3 rounded-lg bg-[#faf8f5] border border-[#ebe6dc] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500";

  return (
    <AdminShell subtitle="Point of Sale" title="New Sale">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Product picker */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-slate-800">Product catalog</p>
            <p className="text-xs text-slate-500">{products.length} SKUs</p>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, dose, SKU…"
            className={`${inputClass} mb-3`}
          />
          <div className="bg-[#ffffff] border border-[#ebe6dc] rounded-2xl divide-y divide-[#ebe6dc] max-h-[400px] overflow-y-auto">
            {filtered.map((p) => {
              const inCart = cart.find((c) => c.sku === p.sku);
              return (
                <div key={p._id} className="flex items-center px-4 py-3 hover:bg-[#faf8f5] transition-colors">
                  <div className="flex-1">
                    <p className="text-xs font-medium text-slate-800">{p.name} · {p.dose}</p>
                    <p className="text-[10px] text-slate-500">{p.sku} · {p.stock} on hand</p>
                  </div>
                  <p className="text-xs text-slate-600 mr-3">{fmt(p.price)}</p>
                  {inCart ? (
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => updateQty(p.sku, inCart.qty - 1)} className="w-5 h-5 rounded bg-[#ebe6dc] text-slate-600 hover:text-blue-800 text-xs">−</button>
                      <span className="text-xs text-blue-700 font-semibold w-5 text-center">{inCart.qty}</span>
                      <button onClick={() => updateQty(p.sku, inCart.qty + 1)} className="w-5 h-5 rounded bg-[#ebe6dc] text-slate-600 hover:text-blue-800 text-xs">+</button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToCart(p)}
                      disabled={p.stock === 0}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-600/15 border border-blue-500/20 text-xs text-blue-700 hover:bg-blue-600/25 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <Plus size={10} /> Add
                    </button>
                  )}
                </div>
              );
            })}
            {filtered.length === 0 && <p className="text-xs text-slate-600 text-center py-6">No products found.</p>}
          </div>
        </div>

        {/* Order builder */}
        <div className="space-y-4">
          {/* Cart */}
          <div>
            <p className="text-sm font-semibold text-slate-800 mb-3">Cart</p>
            {cart.length === 0 ? (
              <div className="h-28 flex items-center justify-center border-2 border-dashed border-[#ebe6dc] rounded-2xl text-xs text-slate-600">
                Select products to start
              </div>
            ) : (
              <div className="bg-[#ffffff] border border-[#ebe6dc] rounded-2xl divide-y divide-[#ebe6dc]">
                {cart.map((item) => (
                  <div key={item.sku} className="px-4 py-3 flex items-center gap-2">
                    <div className="flex-1">
                      <p className="text-xs font-medium text-slate-800">{item.name} · {item.dose}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <button onClick={() => updateQty(item.sku, item.qty - 1)} className="w-5 h-5 rounded bg-[#ebe6dc] text-slate-600 text-xs">−</button>
                        <span className="text-xs text-slate-800 w-4 text-center">{item.qty}</span>
                        <button onClick={() => updateQty(item.sku, item.qty + 1)} className="w-5 h-5 rounded bg-[#ebe6dc] text-slate-600 text-xs">+</button>
                        <span className="text-[10px] text-slate-600">× $</span>
                        <input
                          type="number"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(e) => updatePrice(item.sku, Number(e.target.value))}
                          className="w-16 h-5 px-1 text-[10px] bg-[#faf8f5] border border-[#ebe6dc] rounded text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <p className="text-xs font-semibold text-slate-800">{fmt(item.lineTotal)}</p>
                    <button onClick={() => setCart(cart.filter((c) => c.sku !== item.sku))} className="text-slate-600 hover:text-red-700 transition-colors ml-1">
                      <X size={12} />
                    </button>
                  </div>
                ))}
                <div className="px-4 py-3 space-y-1">
                  <div className="flex justify-between text-xs text-slate-600"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Discount</span>
                    <div className="flex items-center gap-1">
                      <span className="text-slate-500 text-[10px]">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={discount}
                        onChange={(e) => setDiscount(Number(e.target.value))}
                        className="w-20 h-6 px-2 text-xs bg-[#faf8f5] border border-[#ebe6dc] rounded text-amber-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                  <div className="flex justify-between text-sm font-bold pt-1 border-t border-[#ebe6dc]">
                    <span className="text-slate-800">Total</span>
                    <span className="text-blue-700">{fmt(total)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Customer details */}
          <div className="bg-[#ffffff] border border-[#ebe6dc] rounded-2xl p-4 space-y-3 text-xs">
            <p className="font-semibold text-slate-600 uppercase tracking-wider text-[10px]">Customer Details</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 mb-1">Name / company</label>
                <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Walk-in" className={inputClass} />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Contact (email / phone)</label>
                <input value={contact} onChange={(e) => setContact(e.target.value)} className={inputClass} />
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-[#ebe6dc] p-3"><span>Shipping protection <strong>{fmt(shippingProtection(Math.round(beforeProtection*100),true)/100)}</strong><small className="block text-xs">Optional · $6.99 + 5% of the discounted order</small></span><input type="checkbox" role="switch" aria-label="Shipping protection" checked={protectionEnabled} onChange={e=>setProtectionEnabled(e.target.checked)}/></label>
            <p className="font-semibold text-slate-600 uppercase tracking-wider text-[10px] pt-1">Transaction</p>
            <div>
              <label className="block text-slate-500 mb-1.5">Channel</label>
              <div className="flex gap-1.5 flex-wrap">
                {CHANNELS.map((c) => (
                  <button key={c} onClick={() => setChannel(c)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${channel === c ? "bg-blue-600/15 border-blue-500/30 text-blue-700" : "border-[#ebe6dc] text-slate-500 hover:text-slate-800"}`}
                  >
                    {LABELS[c]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-slate-500 mb-1.5">Payment</label>
              <div className="flex gap-1.5 flex-wrap">
                {PAYMENTS.map((p) => (
                  <button key={p} onClick={() => setPayment(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors ${payment === p ? "bg-blue-600/15 border-blue-500/30 text-blue-700" : "border-[#ebe6dc] text-slate-500 hover:text-slate-800"}`}
                  >
                    {LABELS[p]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Note (optional)</label>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={`${inputClass} h-auto py-2`} />
            </div>
          </div>

          <button
            onClick={submit}
            disabled={loading || cart.length === 0}
            className="w-full h-12 rounded-2xl bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-[var(--admin-on-surface)] text-sm font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? "Recording order…" : <>Record sale {cart.length > 0 && <span className="font-normal">— {fmt(total)}</span>} <ChevronRight size={16} /></>}
          </button>
        </div>
      </div>
    </AdminShell>
  );
}
