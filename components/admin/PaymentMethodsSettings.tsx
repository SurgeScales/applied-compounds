"use client";
import { useEffect, useState } from "react";
import { Smartphone, Loader2, Check, AlertTriangle } from "lucide-react";
import { adminDemoRequest } from "@/lib/admin-demo";
import { defaultPaymentSettings, normalizePaymentSettings, validatePaymentSettings, type PaymentSettings } from "@/lib/payment-settings";

type Mode = "loading" | "live" | "preview" | "signin";

/**
 * Zelle and Venmo details customers pay to. Saved to the database when it is connected (what every customer sees);
 * otherwise saved in this browser as a preview, like the rest of the demo admin.
 */
export function PaymentMethodsSettings({ cardClass }: { cardClass: string }) {
  const [mode, setMode] = useState<Mode>("loading");
  const [settings, setSettings] = useState<PaymentSettings>(defaultPaymentSettings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/payment-settings");
        if (res.status === 401) { setMode("signin"); return; }
        const data = await res.json();
        if (res.ok && data.configured) { setSettings(normalizePaymentSettings(data.settings)); setMode("live"); return; }
      } catch { /* No server API: fall through to the browser preview. */ }
      const local = await (await adminDemoRequest("/api/admin/payment-settings")).json();
      setSettings(normalizePaymentSettings(local.settings));
      setMode("preview");
    })();
  }, []);

  const update = <K extends keyof PaymentSettings>(method: K, patch: Partial<PaymentSettings[K]>) => {
    setMessage(null);
    setSettings(s => ({ ...s, [method]: { ...s[method], ...patch } }));
  };

  const save = async () => {
    const clean = normalizePaymentSettings(settings);
    const problem = validatePaymentSettings(clean);
    if (problem) { setMessage({ ok: false, text: problem }); return; }
    setSaving(true);
    setMessage(null);
    try {
      const init = { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ settings: clean }) };
      const res = mode === "live" ? await fetch("/api/admin/payment-settings", init) : await adminDemoRequest("/api/admin/payment-settings", init);
      const data = await res.json();
      if (!res.ok) { setMessage({ ok: false, text: data.error ?? "Unable to save." }); return; }
      setSettings(normalizePaymentSettings(data.settings));
      setMessage({ ok: true, text: mode === "live" ? "Saved. Customers will see these details at checkout." : "Saved in this browser. Checkout in this browser now uses these details." });
    } catch {
      setMessage({ ok: false, text: "Network error. Nothing was saved." });
    } finally {
      setSaving(false);
    }
  };

  const input = "w-full h-9 px-3 rounded-lg border border-[#ebe6dc] bg-white text-xs text-slate-800 disabled:opacity-50";
  const label = "flex flex-col gap-1 text-[11px] text-slate-600";
  const disabled = mode === "loading" || mode === "signin" || saving;

  return (
    <div className="mb-8">
      <div className="mb-4">
        <p className="text-sm font-semibold text-slate-800 flex items-center gap-2"><Smartphone size={15} className="text-blue-700" aria-hidden="true" />Zelle &amp; Venmo</p>
        <p className="text-xs text-slate-500">Where customers send Zelle and Venmo payments. They see these details, the order total and their order number after checkout.</p>
      </div>
      <div className={`${cardClass} p-5 space-y-5`}>
        {mode === "preview" && <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">The website database isn&apos;t connected yet, so changes here are saved in this browser only, as a preview. Customers see the defaults in config/brand.ts until the database is connected and you save here again.</p>}
        {mode === "signin" && <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Sign in to the admin panel to change the live payment details.</p>}
        {mode === "live" && <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">Connected. Saving here updates checkout for every customer.</p>}

        <fieldset className="space-y-3" disabled={disabled}>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
            <input type="checkbox" checked={settings.zelle.enabled} onChange={e => update("zelle", { enabled: e.target.checked })} /> Offer Zelle at checkout
          </label>
          <div className="grid gap-3 md:grid-cols-2">
            <label className={label}>Zelle email or U.S. mobile number<input className={input} value={settings.zelle.recipient} onChange={e => update("zelle", { recipient: e.target.value })} placeholder="payments@yourbusiness.com" /></label>
            <label className={label}>Name customers will see<input className={input} value={settings.zelle.recipientName} onChange={e => update("zelle", { recipientName: e.target.value })} placeholder="Your Business LLC" /></label>
          </div>
        </fieldset>

        <fieldset className="space-y-3 border-t border-[#ebe6dc] pt-5" disabled={disabled}>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
            <input type="checkbox" checked={settings.venmo.enabled} onChange={e => update("venmo", { enabled: e.target.checked })} /> Offer Venmo at checkout
          </label>
          <div className="grid gap-3 md:grid-cols-2">
            <label className={label}>Venmo username<input className={input} value={settings.venmo.handle} onChange={e => update("venmo", { handle: e.target.value })} placeholder="@YourBusiness" /></label>
            <label className={label}>Profile name customers will see<input className={input} value={settings.venmo.displayName} onChange={e => update("venmo", { displayName: e.target.value })} placeholder="Your Business" /></label>
          </div>
        </fieldset>

        <div className="flex items-center gap-3 border-t border-[#ebe6dc] pt-4">
          <button onClick={save} disabled={disabled} className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-xs text-[var(--admin-on-surface)] font-medium transition-colors disabled:opacity-50">
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} Save payment details
          </button>
          {message && <p role="status" className={`text-xs flex items-center gap-1.5 ${message.ok ? "text-emerald-700" : "text-red-700"}`}>{!message.ok && <AlertTriangle size={12} />}{message.text}</p>}
        </div>
      </div>
    </div>
  );
}
