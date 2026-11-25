"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  Mail,
  Send,
  FlaskConical,
  Megaphone,
  Tag,
  Package,
  BookOpen,
  Users,
  History,
  AlertTriangle,
  CheckCircle2,
  Percent,
  ToggleLeft,
  ToggleRight,
  Eye,
} from "lucide-react";
import {
  MESSAGE_TYPE_META,
  type NewsletterMessageType,
} from "@/lib/newsletter-types";
import {
  buildBroadcastBodyHtml,
} from "@/lib/newsletter-email-template";

interface PromoCodeRow {
  id: string;
  code: string;
  discountPercent: number;
  active: boolean;
  label: string;
  redemptionCount: number;
  createdAt: string;
  showInAnnouncementBar: boolean;
}

interface DashboardData {
  total: number;
  sources: { source: string; count: number }[];
  recentBroadcasts: {
    id?: string;
    messageType: NewsletterMessageType;
    subject: string;
    headline: string;
    sentBy: string;
    recipientCount: number;
    sentCount: number;
    failedCount: number;
    createdAt: string;
  }[];
  recentSubscribers: {
    email: string;
    source: string;
    productSlug?: string;
    createdAt: string;
  }[];
  adminEmail: string;
}

const TYPE_ICONS: Record<NewsletterMessageType, React.ComponentType<{ size?: number; className?: string }>> = {
  announcement: Megaphone,
  promotion: Tag,
  marketing: Mail,
  product_update: Package,
  research: BookOpen,
};

const inputClass =
  "w-full px-3 py-2.5 rounded-lg bg-[#faf8f5] border border-[#ebe6dc] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm";

const labelClass = "block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5";

const defaultForm = {
  messageType: "announcement" as NewsletterMessageType,
  subject: "",
  preheader: "",
  headline: "",
  body: "",
  promoCode: "",
  ctaLabel: "",
  ctaUrl: "",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function AdminNewsletterPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(defaultForm);
  const [sending, setSending] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [error, setError] = useState("");
  const [promoCodes, setPromoCodes] = useState<PromoCodeRow[]>([]);
  const [promoLoading, setPromoLoading] = useState(true);
  const [promoError, setPromoError] = useState("");
  const [promoSaving, setPromoSaving] = useState(false);
  const [promoForm, setPromoForm] = useState({
    code: "",
    discountPercent: "20",
    label: "",
  });

  const loadPromoCodes = () => {
    setPromoLoading(true);
    adminDemoRequest("/api/admin/promo-codes", { credentials: "include" })
      .then(async (r) => {
        if (!r.ok) throw new Error("Unable to load promo codes.");
        return r.json();
      })
      .then((json) => setPromoCodes(json.promoCodes ?? []))
      .catch((e) => setPromoError(e.message))
      .finally(() => setPromoLoading(false));
  };

  const load = () => {
    setLoading(true);
    adminDemoRequest("/api/admin/newsletter", { credentials: "include" })
      .then(async (r) => {
        if (!r.ok) throw new Error("Unable to load newsletter data.");
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    loadPromoCodes();
  }, []);

  const createPromoCode = async () => {
    setPromoError("");
    setPromoSaving(true);
    try {
      const res = await adminDemoRequest("/api/admin/promo-codes", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: promoForm.code,
          discountPercent: Number(promoForm.discountPercent),
          label: promoForm.label.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPromoError(json.error ?? "Unable to create promo code.");
        return;
      }
      setPromoForm({ code: "", discountPercent: "20", label: "" });
      loadPromoCodes();
    } catch {
      setPromoError("Unable to create promo code.");
    } finally {
      setPromoSaving(false);
    }
  };

  const togglePromoActive = async (id: string, active: boolean) => {
    setPromoError("");
    try {
      const res = await adminDemoRequest("/api/admin/promo-codes", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, active }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPromoError(json.error ?? "Unable to update promo code.");
        return;
      }
      setPromoCodes((rows) =>
        rows.map((row) => (row.id === id ? { ...row, active } : row)),
      );
    } catch {
      setPromoError("Unable to update promo code.");
    }
  };

  const setBannerPromo = async (id: string) => {
    setPromoError("");
    try {
      const res = await adminDemoRequest("/api/admin/promo-codes", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, showInAnnouncementBar: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPromoError(json.error ?? "Unable to update announcement banner.");
        return;
      }
      loadPromoCodes();
    } catch {
      setPromoError("Unable to update announcement banner.");
    }
  };

  const previewBodyHtml = useMemo(() => {
    const body = form.body.trim()
      ? form.body
      : "Your message will appear here.";
    return buildBroadcastBodyHtml(body, form.promoCode.trim() || undefined);
  }, [form.body, form.promoCode]);

  const submit = async (action: "test" | "send") => {
    setError("");
    setResult(null);
    action === "test" ? setTesting(true) : setSending(true);

    try {
      const res = await adminDemoRequest("/api/admin/newsletter", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...form }),
      });
      const json = await res.json();
      if (!res.ok) {
        const failureHint =
          json.failures?.[0]?.error ? ` (${json.failures[0].error})` : "";
        setError((json.error ?? "Send failed.") + failureHint);
        return;
      }
      setResult({
        ok: true,
        message: json.message,
      });
      if (action === "send") {
        setShowConfirm(false);
        setForm(defaultForm);
        load();
      }
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setTesting(false);
      setSending(false);
    }
  };

  return (
    <AdminShell
      title="Newsletter Mailroom"
      subtitle="Compose Applied Compounds email previews and manage local subscribers and offers"
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      {result && (
        <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
          {result.message}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Active subscribers", value: data?.total ?? "—", icon: Users },
          { label: "From footer", value: data?.sources.find((s) => s.source === "footer")?.count ?? 0, icon: Mail },
          { label: "From Subscribe & Save", value: data?.sources.find((s) => s.source === "subscribe-save")?.count ?? 0, icon: Tag },
          { label: "Demo broadcasts", value: data?.recentBroadcasts.length ?? 0, icon: History },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-[#ebe6dc] bg-[#ffffff] p-4">
            <div className="flex items-center gap-2 mb-2">
              <Icon size={14} className="text-blue-700" />
              <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
            </div>
            <p className="text-2xl font-bold text-slate-800 tabular-nums">{loading ? "…" : value}</p>
          </div>
        ))}
      </div>

      {/* Site-wide promo codes */}
      <div className="rounded-2xl border border-[#ebe6dc] bg-[#ffffff] p-5 sm:p-6 mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Tag size={16} className="text-blue-700" />
          <h2 className="text-sm font-bold text-slate-800">Site-wide promo codes</h2>
        </div>
        <p className="text-[11px] text-slate-500 mb-5 leading-relaxed">
          Create non-affiliate discount codes customers can apply at checkout. Use{" "}
          <strong className="text-slate-600">Show in top banner</strong> to control the
          blue announcement marquee (e.g. USE CODE: CHEM20). These are separate from
          affiliate referral coupons and newsletter email promo mentions.
        </p>

        {promoError && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
            {promoError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
          <div>
            <label className={labelClass} htmlFor="promo-code">Code</label>
            <input
              id="promo-code"
              className={`${inputClass} font-mono tracking-widest uppercase`}
              value={promoForm.code}
              onChange={(e) =>
                setPromoForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))
              }
              placeholder="CHEM20"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="promo-percent">Discount %</label>
            <div className="relative">
              <input
                id="promo-percent"
                type="number"
                min={1}
                max={100}
                step={0.1}
                className={`${inputClass} pr-8`}
                value={promoForm.discountPercent}
                onChange={(e) =>
                  setPromoForm((f) => ({ ...f, discountPercent: e.target.value }))
                }
              />
              <Percent size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
            </div>
          </div>
          <div className="sm:col-span-1 lg:col-span-2">
            <label className={labelClass} htmlFor="promo-label">Label (optional)</label>
            <input
              id="promo-label"
              className={inputClass}
              value={promoForm.label}
              onChange={(e) => setPromoForm((f) => ({ ...f, label: e.target.value }))}
              placeholder="CHEM20 — 20% off"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={promoSaving || !promoForm.code.trim()}
          onClick={createPromoCode}
          className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-blue-600 [--admin-on-surface:white] text-xs font-semibold text-[var(--admin-on-surface)] hover:bg-blue-500 transition-colors disabled:opacity-50 mb-6"
        >
          {promoSaving ? "Creating…" : "Create promo code"}
        </button>

        {promoLoading ? (
          <p className="text-xs text-slate-500">Loading promo codes…</p>
        ) : !promoCodes.length ? (
          <p className="text-xs text-slate-500">No promo codes yet.</p>
        ) : (
          <ul className="space-y-2">
            {promoCodes.map((promo) => (
              <li
                key={promo.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-[#ebe6dc] bg-[#faf8f5] px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-mono font-semibold text-slate-800 tracking-wider">
                    {promo.code}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {promo.discountPercent}% off
                    {promo.label ? ` · ${promo.label}` : ""}
                    {" · "}
                    {promo.redemptionCount} redemption{promo.redemptionCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {promo.showInAnnouncementBar ? (
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1.5 rounded-lg border border-blue-500/30 text-blue-700 bg-blue-500/10">
                      <Megaphone size={12} />
                      Top banner
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setBannerPromo(promo.id)}
                      className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1.5 rounded-lg border border-[#ebe6dc] text-slate-600 hover:text-slate-800 hover:bg-[#f6f3ee] transition-colors"
                    >
                      <Megaphone size={12} />
                      Show in top banner
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => togglePromoActive(promo.id, !promo.active)}
                    className={`inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors ${
                      promo.active
                        ? "border-emerald-500/30 text-emerald-700 hover:bg-emerald-500/10"
                        : "border-slate-600 text-slate-600 hover:bg-slate-800"
                    }`}
                  >
                    {promo.active ? (
                      <>
                        <ToggleRight size={16} />
                        Active
                      </>
                    ) : (
                      <>
                        <ToggleLeft size={16} />
                        Inactive
                      </>
                    )}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Compose */}
        <div className="xl:col-span-3 space-y-4">
          <div className="rounded-2xl border border-[#ebe6dc] bg-[#ffffff] p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-5">
              <FlaskConical size={16} className="text-blue-700" />
              <h2 className="text-sm font-bold text-slate-800">Compose broadcast</h2>
            </div>

            {/* Message type */}
            <p className={labelClass}>Message type</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mb-5">
              {(Object.keys(MESSAGE_TYPE_META) as NewsletterMessageType[]).map((type) => {
                const m = MESSAGE_TYPE_META[type];
                const Icon = TYPE_ICONS[type];
                const active = form.messageType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, messageType: type }))}
                    className={`text-left rounded-xl border p-3 transition-colors ${
                      active
                        ? "border-blue-500/40 bg-blue-500/10"
                        : "border-[#ebe6dc] bg-[#faf8f5] hover:border-[#ebe6dc]"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Icon size={14} className={active ? "text-blue-700" : "text-slate-500"} />
                      <span className={`text-xs font-semibold ${active ? "text-blue-700" : "text-slate-800"}`}>
                        {m.label}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed">{m.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className={labelClass} htmlFor="nl-subject">Email subject</label>
                <input
                  id="nl-subject"
                  className={inputClass}
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder="New lot documentation available"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="nl-preheader">Preheader (inbox preview)</label>
                <input
                  id="nl-preheader"
                  className={inputClass}
                  value={form.preheader}
                  onChange={(e) => setForm((f) => ({ ...f, preheader: e.target.value }))}
                  placeholder="Optional preview line shown in inbox"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className={labelClass} htmlFor="nl-headline">Headline</label>
              <input
                id="nl-headline"
                className={inputClass}
                value={form.headline}
                onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
                placeholder="Verified research compounds — new COAs published"
              />
            </div>

            <div className="mb-4">
              <label className={labelClass} htmlFor="nl-body">Message body</label>
              <textarea
                id="nl-body"
                rows={8}
                className={`${inputClass} resize-y min-h-[160px]`}
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="Write your message in plain text. Line breaks are preserved in the email."
              />
            </div>

            {form.messageType === "promotion" && (
              <div className="mb-4">
                <label className={labelClass} htmlFor="nl-promo">Promo / discount code</label>
                <input
                  id="nl-promo"
                  className={`${inputClass} font-mono tracking-widest uppercase`}
                  value={form.promoCode}
                  onChange={(e) => setForm((f) => ({ ...f, promoCode: e.target.value.toUpperCase() }))}
                  placeholder="RESEARCH10"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div>
                <label className={labelClass} htmlFor="nl-cta-label">CTA button label (optional)</label>
                <input
                  id="nl-cta-label"
                  className={inputClass}
                  value={form.ctaLabel}
                  onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))}
                  placeholder="Browse catalog"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="nl-cta-url">CTA button URL (optional)</label>
                <input
                  id="nl-cta-url"
                  type="url"
                  className={inputClass}
                  value={form.ctaUrl}
                  onChange={(e) => setForm((f) => ({ ...f, ctaUrl: e.target.value }))}
                  placeholder="https://appliedcompounds.com/products"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                disabled={testing || sending}
                onClick={() => submit("test")}
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg border border-[#ebe6dc] bg-[#faf8f5] text-xs font-semibold text-slate-800 hover:border-blue-500/30 hover:text-blue-700 transition-colors disabled:opacity-50"
              >
                <Eye size={14} />
                {testing ? "Saving test…" : "Save test preview"}
              </button>
              <button
                type="button"
                disabled={testing || sending || !data?.total}
                onClick={() => setShowConfirm(true)}
                className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-blue-600 [--admin-on-surface:white] text-xs font-semibold text-[var(--admin-on-surface)] hover:bg-blue-500 transition-colors disabled:opacity-50"
              >
                <Send size={14} />
                Save demo broadcast ({data?.total ?? 0})
              </button>
            </div>

            <p className="mt-3 text-[10px] text-slate-500 leading-relaxed">
              Email delivery is not connected. Preview records stay in this browser.
            </p>
          </div>
        </div>

        {/* Preview + sidebar */}
        <div className="xl:col-span-2 space-y-4">
          <div className="rounded-2xl border border-[#ebe6dc] bg-[#ffffff] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#ebe6dc] flex items-center gap-2">
              <Eye size={14} className="text-blue-700" />
              <p className="text-xs font-semibold text-slate-800">Live preview</p>
            </div>
            <div className="p-4 bg-[#f4f1ec]">
              <div className="mx-auto max-w-sm rounded-[20px] overflow-hidden border border-[#eae6dd] bg-white shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero.webp"
                  alt=""
                  className="w-full h-auto block"
                  draggable={false}
                />
                <div className="px-5 py-5">
                  <div className="flex gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/icon.svg"
                      alt=""
                      className="w-[56px] h-auto shrink-0"
                      draggable={false}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[15px] font-bold text-[#f9f7f4] leading-snug">
                        {form.headline || "Your headline"}
                      </h3>
                      <div className="h-px bg-[#eeebe4] mt-3" />
                    </div>
                  </div>
                  <div className="mt-4">
                    <div
                      className="text-[13px] text-[#333333] leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: previewBodyHtml }}
                    />
                    {form.ctaLabel.trim() && form.ctaUrl.trim() && (
                      <a
                        href={form.ctaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-6 bg-[#33ccbc] hover:bg-[#29a397] text-[var(--admin-on-surface)] text-[13px] font-semibold px-6 py-2.5 rounded-full transition-colors no-underline"
                      >
                        {form.ctaLabel}
                      </a>
                    )}
                  </div>
                </div>
                <div className="px-5 py-4 bg-[#f8f6f3] border-t border-[#eeebe4] flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/icon.svg" alt="" className="w-8 h-8 shrink-0" draggable={false} />
                  <div className="w-px h-7 bg-[#cce0dd] shrink-0" />
                  <p className="text-[8px] font-semibold text-[#81afa9] uppercase tracking-wide leading-snug">
                    FOR RESEARCH USE ONLY — NOT FOR HUMAN OR VETERINARY USE
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent broadcasts */}
          <div className="rounded-2xl border border-[#ebe6dc] bg-[#ffffff] p-4">
            <p className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-2">
              <History size={14} className="text-blue-700" />
              Recent broadcasts
            </p>
            {loading ? (
              <p className="text-xs text-slate-500">Loading…</p>
            ) : !data?.recentBroadcasts.length ? (
              <p className="text-xs text-slate-500">No broadcasts sent yet.</p>
            ) : (
              <ul className="space-y-2 max-h-48 overflow-y-auto">
                {data.recentBroadcasts.map((b) => (
                  <li key={b.id} className="rounded-lg border border-[#ebe6dc] bg-[#faf8f5] px-3 py-2">
                    <p className="text-xs font-semibold text-slate-800 truncate">{b.subject}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {MESSAGE_TYPE_META[b.messageType].label} · {b.recipientCount} demo recipients · not sent · {fmtDate(b.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recent subscribers */}
          <div className="rounded-2xl border border-[#ebe6dc] bg-[#ffffff] p-4">
            <p className="text-xs font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Users size={14} className="text-blue-700" />
              Recent subscribers
            </p>
            {loading ? (
              <p className="text-xs text-slate-500">Loading…</p>
            ) : (
              <ul className="space-y-1.5 max-h-40 overflow-y-auto">
                {data?.recentSubscribers.map((s) => (
                  <li key={s.email} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-800 truncate">{s.email}</span>
                    <span className="text-slate-600 shrink-0">{s.source}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Confirm modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-md rounded-2xl border border-[#ebe6dc] bg-[#ffffff] p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-800 mb-2">Save demo broadcast?</h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-1">
              This saves a preview for {data?.total ?? 0} local subscribers. No email is sent.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              Subject: <span className="text-slate-800">{form.subject || "—"}</span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="flex-1 h-10 rounded-lg border border-[#ebe6dc] text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={() => submit("send")}
                className="flex-1 h-10 rounded-lg bg-blue-600 [--admin-on-surface:white] text-xs font-semibold text-[var(--admin-on-surface)] hover:bg-blue-500 disabled:opacity-50"
              >
                {sending ? "Saving…" : "Save demo broadcast"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
