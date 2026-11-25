"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  CheckCircle2,
  XCircle,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Loader2,
  Eye,
  X,
  ExternalLink,
  Hash,
} from "lucide-react";

interface AffiliateRow {
  id: string;
  displayName: string;
  userId: string;
  status: string;
  couponCode: string;
  requestedCouponCode: string;
  usernameSnapshot: string;
  promotionPlatform: string;
  promotionLink: string;
  audienceSize: string;
  applicationMessage: string;
  payoutEmail: string;
  totalOrders: number;
  totalCommissionEarnedCents: number;
  totalCommissionPaidCents: number;
  pendingCommissionCents: number;
  availableCents: number;
  payoutPendingCents: number;
  totalClicks: number;
  createdAt: string;
  approvedAt: string | null;
  approvedBy: string;
  notes: string;
  rejectionFeedback: string;
  rejectionReason: string;
  userEmail: string;
  userFirstName: string;
  userLastName: string;
  userPhone: string;
  userOrganization: string;
  userVerificationStatus: string;
}

interface OrderRow {
  id: string;
  orderId: string;
  affiliateId: string;
  commissionAmountCents: number;
  status: string;
  createdAt: string;
}

interface PayoutRow {
  id: string;
  affiliateId: string;
  affiliateDisplayName: string;
  contactEmail: string;
  contactPhone: string;
  amountCents: number;
  status: string;
  requestedAt: string;
}

function fmtMoney(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const STATUS_TABS = ["all", "pending", "approved", "rejected", "suspended"] as const;

const REJECTION_REASONS = [
  { value: "application", label: "Application details" },
  { value: "coupon", label: "Referral coupon code" },
  { value: "other", label: "Other" },
] as const;

function RejectApplicationModal({
  affiliate,
  busy,
  onClose,
  onConfirm,
}: {
  affiliate: AffiliateRow;
  busy: boolean;
  onClose: () => void;
  onConfirm: (payload: { reason: string; feedback: string; notes: string }) => void;
}) {
  const [reason, setReason] = useState("application");
  const [feedback, setFeedback] = useState("");
  const [notes, setNotes] = useState("");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-lg rounded-xl border border-[#ebe6dc] bg-[#ffffff] shadow-xl">
        <div className="px-5 py-4 border-b border-[#ebe6dc]">
          <h3 className="text-base font-semibold text-[var(--admin-on-surface)]">Reject application</h3>
          <p className="text-xs text-slate-600 mt-1">
            {affiliate.displayName} — feedback is shown to the applicant when they re-apply.
          </p>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label htmlFor="reject-reason" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Primary reason
            </label>
            <select
              id="reject-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
              className="w-full text-sm bg-[#faf8f5] border border-[#ebe6dc] rounded-lg px-3 py-2 text-slate-800"
            >
              {REJECTION_REASONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="reject-feedback" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Feedback for applicant
            </label>
            <textarea
              id="reject-feedback"
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              disabled={busy}
              placeholder={
                reason === "coupon"
                  ? "Explain why the requested coupon code cannot be approved and what to change."
                  : "Explain what the applicant should update before re-applying."
              }
              className="w-full text-sm bg-[#faf8f5] border border-[#ebe6dc] rounded-lg px-3 py-2 text-slate-800 resize-none"
            />
          </div>
          <div>
            <label htmlFor="reject-notes" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Internal admin notes
            </label>
            <textarea
              id="reject-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={busy}
              placeholder="Optional — not shown to the applicant"
              className="w-full text-sm bg-[#faf8f5] border border-[#ebe6dc] rounded-lg px-3 py-2 text-slate-800 resize-none"
            />
          </div>
          {affiliate.requestedCouponCode && (
            <p className="text-xs text-slate-600">
              Requested code: <span className="font-mono text-blue-700">{affiliate.requestedCouponCode}</span>
            </p>
          )}
        </div>
        <div className="px-5 py-4 border-t border-[#ebe6dc] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 rounded-lg text-sm text-slate-800 hover:text-blue-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !feedback.trim()}
            onClick={() => onConfirm({ reason, feedback: feedback.trim(), notes: notes.trim() })}
            className="px-4 py-2 rounded-lg bg-red-900/80 hover:bg-red-900 text-red-100 text-sm font-medium disabled:opacity-50"
          >
            Reject application
          </button>
        </div>
      </div>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">{label}</p>
      <div className="text-sm text-slate-800">{value || "—"}</div>
    </div>
  );
}

function ApplicationPanel({
  affiliate,
  onClose,
  onApprove,
  onReject,
  onSuspend,
  onUnsuspend,
  onRegenerateCode,
  onSetCode,
  actionId,
}: {
  affiliate: AffiliateRow;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
  onSuspend: () => void;
  onUnsuspend: () => void;
  onRegenerateCode: () => void;
  onSetCode: () => void;
  actionId: string | null;
}) {
  const busy = actionId === affiliate.id;

  return (
    <div className="rounded-xl border border-blue-500/30 bg-[#faf8f5] overflow-hidden mb-6">
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#ebe6dc] bg-blue-950/20">
        <div>
          <h2 className="text-base font-semibold text-[var(--admin-on-surface)]">Application — {affiliate.displayName}</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Submitted {fmtDate(affiliate.createdAt)} · Status:{" "}
            <span className="uppercase font-semibold text-slate-800">{affiliate.status}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-600 hover:text-blue-800 hover:bg-[#ebe6dc] transition-colors"
          aria-label="Close application panel"
        >
          <X size={18} />
        </button>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Account</h3>
          <DetailField label="Email" value={affiliate.userEmail} />
          <DetailField
            label="Name"
            value={
              [affiliate.userFirstName, affiliate.userLastName].filter(Boolean).join(" ") ||
              affiliate.displayName
            }
          />
          <DetailField label="Phone" value={affiliate.userPhone} />
          <DetailField label="Organization" value={affiliate.userOrganization} />
          <DetailField
            label="Verification"
            value={
              affiliate.userVerificationStatus ? (
                <span className="uppercase text-xs font-semibold">{affiliate.userVerificationStatus}</span>
              ) : null
            }
          />
        </div>

        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Application</h3>
          <DetailField label="Display name" value={affiliate.displayName} />
          <DetailField label="Username (for auto code)" value={affiliate.usernameSnapshot} />
          {affiliate.requestedCouponCode && (
            <DetailField
              label="Requested coupon code"
              value={<span className="font-mono text-blue-700">{affiliate.requestedCouponCode}</span>}
            />
          )}
          <DetailField label="Promotion platform" value={affiliate.promotionPlatform} />
          <DetailField
            label="Social / website link"
            value={
              affiliate.promotionLink ? (
                <a
                  href={affiliate.promotionLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-700 break-all"
                >
                  {affiliate.promotionLink}
                  <ExternalLink size={12} className="shrink-0" />
                </a>
              ) : null
            }
          />
          <DetailField label="Audience size" value={affiliate.audienceSize} />
          <DetailField label="Account email" value={affiliate.userEmail || affiliate.payoutEmail} />
          <DetailField label="Phone" value={affiliate.userPhone} />
        </div>

        {affiliate.applicationMessage && (
          <div className="md:col-span-2">
            <DetailField
              label="Message / why they want to partner"
              value={
                <p className="whitespace-pre-wrap text-slate-800 leading-relaxed">
                  {affiliate.applicationMessage}
                </p>
              }
            />
          </div>
        )}

        {(affiliate.couponCode || affiliate.approvedAt || affiliate.notes || affiliate.rejectionFeedback) && (
          <div className="md:col-span-2 pt-4 border-t border-[#ebe6dc] grid grid-cols-1 sm:grid-cols-3 gap-4">
            {affiliate.couponCode && (
              <DetailField
                label="Coupon code"
                value={<span className="font-mono text-blue-700">{affiliate.couponCode}</span>}
              />
            )}
            {affiliate.approvedAt && (
              <DetailField label="Approved" value={fmtDate(affiliate.approvedAt)} />
            )}
            {affiliate.approvedBy && (
              <DetailField label="Approved by" value={affiliate.approvedBy} />
            )}
            {affiliate.rejectionFeedback && (
              <div className="sm:col-span-3">
                <DetailField
                  label={`Rejection feedback${affiliate.rejectionReason ? ` (${affiliate.rejectionReason})` : ""}`}
                  value={
                    <p className="whitespace-pre-wrap text-slate-800 leading-relaxed">
                      {affiliate.rejectionFeedback}
                    </p>
                  }
                />
              </div>
            )}
            {affiliate.notes && (
              <div className="sm:col-span-3">
                <DetailField label="Internal admin notes" value={affiliate.notes} />
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-5 py-4 border-t border-[#ebe6dc] bg-[#080e1b]/50 flex flex-wrap gap-2">
        {affiliate.status === "pending" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={onApprove}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[var(--admin-on-surface)] text-sm font-medium disabled:opacity-50"
            >
              <CheckCircle2 size={16} /> Approve application
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onReject}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-900/60 hover:bg-red-900 text-red-200 text-sm font-medium border border-red-800 disabled:opacity-50"
            >
              <XCircle size={16} /> Reject
            </button>
          </>
        )}
        {affiliate.status === "approved" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={onSetCode}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-900/60 hover:bg-blue-900 text-blue-200 text-sm font-medium border border-blue-800 disabled:opacity-50"
            >
              Set custom code
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onRegenerateCode}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#ebe6dc] hover:bg-[#254642] text-slate-800 text-sm font-medium border border-[#2c4e4a] disabled:opacity-50"
            >
              <RefreshCw size={16} /> Regenerate code
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onSuspend}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-900/60 hover:bg-amber-900 text-amber-200 text-sm font-medium border border-amber-800 disabled:opacity-50"
            >
              <PauseCircle size={16} /> Suspend
            </button>
          </>
        )}
        {affiliate.status === "suspended" && (
          <button
            type="button"
            disabled={busy}
            onClick={onUnsuspend}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-[var(--admin-on-surface)] text-sm font-medium disabled:opacity-50"
          >
            <PlayCircle size={16} /> Unsuspend
          </button>
        )}
      </div>
    </div>
  );
}

export default function AdminAffiliatesPage() {
  const [tab, setTab] = useState<(typeof STATUS_TABS)[number]>("pending");
  const [affiliates, setAffiliates] = useState<AffiliateRow[]>([]);
  const [recentOrders, setRecentOrders] = useState<OrderRow[]>([]);
  const [recentPayouts, setRecentPayouts] = useState<PayoutRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    const q = tab === "all" ? "" : `?status=${tab}`;
    adminDemoRequest(`/api/admin/affiliates${q}`, { credentials: "include" })
      .then(async (r) => {
        if (!r.ok) throw new Error("Unable to load affiliates.");
        return r.json();
      })
      .then((d) => {
        setAffiliates(d.affiliates ?? []);
        setRecentOrders(d.recentOrders ?? []);
        setRecentPayouts(d.recentPayouts ?? []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [tab]);

  const selected = affiliates.find((a) => a.id === selectedId) ?? null;
  const rejectTarget = affiliates.find((a) => a.id === rejectTargetId) ?? null;

  const balanceTotals = affiliates.reduce(
    (acc, a) => ({
      available: acc.available + a.availableCents,
      pending: acc.pending + a.pendingCommissionCents,
      earned: acc.earned + a.totalCommissionEarnedCents,
      paid: acc.paid + a.totalCommissionPaidCents,
    }),
    { available: 0, pending: 0, earned: 0, paid: 0 },
  );

  const patch = async (body: Record<string, string | undefined>) => {
    setActionId(body.id ?? body.payoutId ?? body.orderId ?? "x");
    setError("");
    try {
      const res = await adminDemoRequest("/api/admin/affiliates", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Action failed.");
      load();
      if (body.action === "reject") setRejectTargetId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setActionId(null);
    }
  };

  const handleSetCode = async (affiliate: AffiliateRow) => {
    const next = window.prompt(
      `Set a custom coupon code for ${affiliate.displayName}:`,
      affiliate.couponCode || affiliate.requestedCouponCode || "",
    );
    if (!next?.trim()) return;
    await patch({ action: "set-code", id: affiliate.id, couponCode: next.trim().toUpperCase() });
  };

  const handleRegenerateCode = async (affiliate: AffiliateRow) => {
    if (
      !window.confirm(
        `Regenerate coupon code for ${affiliate.displayName}? Their current code (${affiliate.couponCode || "none"}) will stop working.`,
      )
    ) {
      return;
    }
    await patch({ action: "regenerate-code", id: affiliate.id });
  };

  return (
    <AdminShell title="Affiliates" subtitle="Manage partner applications, commissions, and payouts">
      {rejectTarget && (
        <RejectApplicationModal
          affiliate={rejectTarget}
          busy={actionId === rejectTarget.id}
          onClose={() => setRejectTargetId(null)}
          onConfirm={({ reason, feedback, notes }) =>
            patch({
              action: "reject",
              id: rejectTarget.id,
              reason,
              feedback,
              notes,
            })
          }
        />
      )}
      {error && (
        <p className="mb-4 text-sm text-red-700 bg-red-950/40 border border-red-800 rounded-lg px-4 py-3">{error}</p>
      )}

      <div className="flex flex-wrap gap-2 mb-6">
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setTab(s);
              setSelectedId(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide transition-colors ${
              tab === s ? "bg-blue-600 [--admin-on-surface:white] text-[var(--admin-on-surface)]" : "bg-[#faf8f5] text-slate-600 border border-[#ebe6dc] hover:text-blue-800"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {!loading && affiliates.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <div className="rounded-xl border border-[#ebe6dc] bg-[#ffffff] px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Available (all shown)</p>
            <p className="text-lg font-bold text-emerald-700 mt-1">{fmtMoney(balanceTotals.available)}</p>
          </div>
          <div className="rounded-xl border border-[#ebe6dc] bg-[#ffffff] px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Pending commission</p>
            <p className="text-lg font-bold text-[var(--admin-on-surface)] mt-1">{fmtMoney(balanceTotals.pending)}</p>
          </div>
          <div className="rounded-xl border border-[#ebe6dc] bg-[#ffffff] px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Lifetime earned</p>
            <p className="text-lg font-bold text-[var(--admin-on-surface)] mt-1">{fmtMoney(balanceTotals.earned)}</p>
          </div>
          <div className="rounded-xl border border-[#ebe6dc] bg-[#ffffff] px-4 py-3">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Total paid out</p>
            <p className="text-lg font-bold text-slate-800 mt-1">{fmtMoney(balanceTotals.paid)}</p>
          </div>
        </div>
      )}

      {selected && (
        <ApplicationPanel
          affiliate={selected}
          onClose={() => setSelectedId(null)}
          onApprove={() => patch({ action: "approve", id: selected.id })}
          onReject={() => setRejectTargetId(selected.id)}
          onSuspend={() => patch({ action: "suspend", id: selected.id })}
          onUnsuspend={() => patch({ action: "unsuspend", id: selected.id })}
          onRegenerateCode={() => handleRegenerateCode(selected)}
          onSetCode={() => handleSetCode(selected)}
          actionId={actionId}
        />
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-slate-600 text-sm py-12">
          <Loader2 size={18} className="animate-spin" /> Loading…
        </div>
      ) : (
        <div className="space-y-8">
          <section className="rounded-xl border border-[#ebe6dc] bg-[#ffffff] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#ebe6dc]">
              <h2 className="text-sm font-semibold text-[var(--admin-on-surface)]">Affiliate partners</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-sm">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-[#ebe6dc]">
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Available</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Earned</th>
                    <th className="px-4 py-3">Paid out</th>
                    <th className="px-4 py-3">Orders</th>
                    <th className="px-4 py-3">Coupon</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {affiliates.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="px-4 py-8 text-center text-slate-500">No affiliates found.</td>
                    </tr>
                  ) : (
                    affiliates.map((a) => (
                      <tr
                        key={a.id}
                        className={`border-b border-[#ebe6dc]/60 hover:bg-[#faf8f5]/50 ${
                          selectedId === a.id ? "bg-blue-950/20" : ""
                        }`}
                      >
                        <td className="px-4 py-3 text-slate-800 font-medium">{a.displayName}</td>
                        <td className="px-4 py-3 text-slate-600 text-xs">{a.userEmail || "—"}</td>
                        <td className="px-4 py-3">
                          <span className="text-xs font-semibold uppercase text-slate-600">{a.status}</span>
                        </td>
                        <td className="px-4 py-3 font-medium text-emerald-700">{fmtMoney(a.availableCents)}</td>
                        <td className="px-4 py-3 text-slate-800">
                          {fmtMoney(a.pendingCommissionCents)}
                          {a.payoutPendingCents > 0 && (
                            <span className="block text-[10px] text-slate-500">
                              {fmtMoney(a.payoutPendingCents)} in payout
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-800">{fmtMoney(a.totalCommissionEarnedCents)}</td>
                        <td className="px-4 py-3 text-slate-600">{fmtMoney(a.totalCommissionPaidCents)}</td>
                        <td className="px-4 py-3 text-slate-800">{a.totalOrders}</td>
                        <td className="px-4 py-3 font-mono text-xs text-blue-700">
                          {a.couponCode || a.requestedCouponCode || "—"}
                          {a.status === "pending" && a.requestedCouponCode && (
                            <span className="block text-[10px] text-slate-500 font-sans normal-case">requested</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedId(selectedId === a.id ? null : a.id)}
                              className={`p-1.5 rounded ${
                                selectedId === a.id
                                  ? "bg-blue-600 [--admin-on-surface:white] text-[var(--admin-on-surface)]"
                                  : "bg-[#ebe6dc] text-slate-800 hover:text-blue-800"
                              }`}
                              title="View application"
                            >
                              <Eye size={14} />
                            </button>
                            {a.status === "pending" && (
                              <>
                                <button
                                  type="button"
                                  disabled={actionId === a.id}
                                  onClick={() => patch({ action: "approve", id: a.id })}
                                  className="p-1.5 rounded bg-emerald-900/40 text-emerald-700 hover:bg-emerald-900/60"
                                  title="Approve"
                                >
                                  <CheckCircle2 size={14} />
                                </button>
                                <button
                                  type="button"
                                  disabled={actionId === a.id}
                                  onClick={() => setRejectTargetId(a.id)}
                                  className="p-1.5 rounded bg-red-900/40 text-red-700 hover:bg-red-900/60"
                                  title="Reject"
                                >
                                  <XCircle size={14} />
                                </button>
                              </>
                            )}
                            {a.status === "approved" && (
                              <>
                                <button
                                  type="button"
                                  disabled={actionId === a.id}
                                  onClick={() => handleSetCode(a)}
                                  className="p-1.5 rounded bg-indigo-900/40 text-indigo-300 hover:bg-indigo-900/60"
                                  title="Set custom code"
                                >
                                  <Hash size={14} />
                                </button>
                                <button
                                  type="button"
                                  disabled={actionId === a.id}
                                  onClick={() => handleRegenerateCode(a)}
                                  className="p-1.5 rounded bg-blue-900/40 text-blue-700 hover:bg-blue-900/60"
                                  title="Regenerate coupon"
                                >
                                  <RefreshCw size={14} />
                                </button>
                                <button
                                  type="button"
                                  disabled={actionId === a.id}
                                  onClick={() => patch({ action: "suspend", id: a.id })}
                                  className="p-1.5 rounded bg-amber-900/40 text-amber-700 hover:bg-amber-900/60"
                                  title="Suspend"
                                >
                                  <PauseCircle size={14} />
                                </button>
                              </>
                            )}
                            {a.status === "suspended" && (
                              <button
                                type="button"
                                disabled={actionId === a.id}
                                onClick={() => patch({ action: "unsuspend", id: a.id })}
                                className="p-1.5 rounded bg-emerald-900/40 text-emerald-700 hover:bg-emerald-900/60"
                                title="Unsuspend"
                              >
                                <PlayCircle size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-[#ebe6dc] bg-[#ffffff] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#ebe6dc]">
              <h2 className="text-sm font-semibold text-[var(--admin-on-surface)]">Recent affiliate orders</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-[#ebe6dc]">
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Update</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="border-b border-[#ebe6dc]/60">
                      <td className="px-4 py-3 font-mono text-xs text-slate-800">{o.orderId.slice(0, 16)}…</td>
                      <td className="px-4 py-3 text-slate-800">{fmtMoney(o.commissionAmountCents)}</td>
                      <td className="px-4 py-3 text-xs uppercase text-slate-600">{o.status}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{fmtDate(o.createdAt)}</td>
                      <td className="px-4 py-3">
                        <select
                          defaultValue={o.status}
                          onChange={(e) =>
                            patch({ action: "order-status", orderId: o.orderId, status: e.target.value })
                          }
                          className="text-xs bg-[#faf8f5] border border-[#ebe6dc] rounded px-2 py-1 text-slate-800"
                        >
                          {["pending", "approved", "paid", "rejected", "refunded"].map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-[#ebe6dc] bg-[#ffffff] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#ebe6dc]">
              <h2 className="text-sm font-semibold text-[var(--admin-on-surface)]">Payout requests</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Local payout records only. No funds are transferred or partners contacted.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500 border-b border-[#ebe6dc]">
                    <th className="px-4 py-3">Partner</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Requested</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayouts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                        No payout requests yet.
                      </td>
                    </tr>
                  ) : (
                    recentPayouts.map((p) => (
                      <tr key={p.id} className="border-b border-[#ebe6dc]/60">
                        <td className="px-4 py-3 text-slate-800">{p.affiliateDisplayName || "—"}</td>
                        <td className="px-4 py-3">
                          <div className="text-xs text-slate-800">{p.contactEmail || "—"}</div>
                          {p.contactPhone && (
                            <div className="text-[10px] text-slate-500 mt-0.5">{p.contactPhone}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-800">{fmtMoney(p.amountCents)}</td>
                        <td className="px-4 py-3 text-xs uppercase text-slate-600">{p.status}</td>
                        <td className="px-4 py-3 text-slate-600 text-xs">{fmtDate(p.requestedAt)}</td>
                        <td className="px-4 py-3">
                          {p.status !== "paid" && (
                            <button
                              type="button"
                              disabled={actionId === p.id}
                              onClick={() => patch({ action: "mark-payout-paid", payoutId: p.id })}
                              className="text-xs px-2 py-1 rounded bg-emerald-900/40 text-emerald-700 hover:bg-emerald-900/60"
                            >
                              Record demo payment
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  );
}
