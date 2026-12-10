"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useState, useEffect } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { PaymentMethodsSettings } from "@/components/admin/PaymentMethodsSettings";
import { Plus, X, Check, Shield, User, CreditCard, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import type { AdminPermission } from "@/lib/admin-types";
import { ALL_PERMISSIONS } from "@/lib/admin-types";
import type { PaymentGatewayHealthResult } from "@/lib/payment-gateway-health";

const PERM_LABELS: Record<string, string> = {
  dashboard: "Dashboard", orders: "Orders", customers: "Site Users",
  inventory: "Inventory", movements: "Movements", affiliates: "Affiliates",
  new_sale: "New Sale", ai_companion: "AI Companion", newsletter: "Newsletter", settings: "Settings",
};

interface AdminUser {
  _id: string; email: string; name: string; grantedBy: string;
  grantedAt: string; isActive: boolean; permissions: AdminPermission[];
  lastAccessAt?: string;
}

interface CurrentAdmin { email: string; name: string; isHeadAdmin: boolean }

export default function SettingsPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [me, setMe] = useState<CurrentAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<AdminUser | null>(null);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newPerms, setNewPerms] = useState<AdminPermission[]>([...ALL_PERMISSIONS]);
  const [saving, setSaving] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [logs, setLogs] = useState<{ email: string; name: string; action: string; timestamp: string; ipAddress: string }[]>([]);
  const [paymentTesting, setPaymentTesting] = useState(false);
  const [paymentHealth, setPaymentHealth] = useState<PaymentGatewayHealthResult | null>(null);
  const [paymentConfigLoaded, setPaymentConfigLoaded] = useState(false);
  const [paymentConfigured, setPaymentConfigured] = useState(false);

  const load = async () => {
    setLoading(true);
    const [sessionRes, usersRes, integrationsRes] = await Promise.all([
      adminDemoRequest("/api/admin/auth/session").then((r) => r.json()),
      adminDemoRequest("/api/admin/users").then((r) => r.json()),
      adminDemoRequest("/api/admin/integrations/status").then((r) => r.json()).catch(() => null),
    ]);
    setMe(sessionRes.admin ?? null);
    setUsers(usersRes.users ?? []);
    setLogs(usersRes.logs ?? []);
    setPaymentConfigured(Boolean(integrationsRes?.paymentGateway?.configured));
    setPaymentConfigLoaded(true);
    setLoading(false);
  };

  const testPaymentConnection = async () => {
    setPaymentTesting(true);
    setPaymentHealth(null);
    try {
      const res = await adminDemoRequest("/api/admin/payment/test-connection", { method: "POST" });
      const data = (await res.json()) as PaymentGatewayHealthResult & { error?: string };
      if (!res.ok && !data.config) {
        setPaymentHealth({
          config: {
            configured: false,
            missing: ["Unable to run test"],
            apiHost: null,
            siteUrl: "",
            callbackUrl: "",
          },
          connection: null,
          embeddedEndpoint: null,
          error: data.error ?? "Test request failed.",
        });
      } else {
        setPaymentHealth(data);
      }
    } catch {
      setPaymentHealth({
        config: {
          configured: paymentConfigured,
          missing: [],
          apiHost: null,
          siteUrl: "",
          callbackUrl: "",
        },
        connection: null,
        embeddedEndpoint: null,
        error: "Network error while testing payment connection.",
      });
    } finally {
      setPaymentTesting(false);
    }
  };
  useEffect(() => { load(); }, []);

  const togglePerm = (perm: AdminPermission, arr: AdminPermission[], setter: (v: AdminPermission[]) => void) => {
    if (arr.includes(perm)) setter(arr.filter((p) => p !== perm));
    else setter([...arr, perm]);
  };

  const addUser = async () => {
    if (!newUserEmail.trim() || !newUserName.trim()) { alert("Email and name required."); return; }
    setSaving(true);
    const res = await adminDemoRequest("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: newUserEmail.trim(), name: newUserName.trim(), permissions: newPerms }),
    });
    if (res.ok) { setShowAdd(false); setNewUserEmail(""); setNewUserName(""); setNewPerms([...ALL_PERMISSIONS]); load(); } else { alert((await res.json()).error ?? "Unable to save team member."); }
    setSaving(false);
  };

  const updatePerms = async (email: string, perms: AdminPermission[]) => {
    setSaving(true);
    await adminDemoRequest("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, permissions: perms }),
    });
    setModal(null);
    load();
    setSaving(false);
  };

  const revoke = async (email: string) => {
    if (!confirm(`Revoke admin access for ${email}?`)) return;
    await adminDemoRequest("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, isActive: false }),
    });
    setModal(null);
    load();
  };

  const isHead = me?.isHeadAdmin ?? false;
  const cardClass = "bg-[#ffffff] border border-[#ebe6dc] rounded-2xl";

  return (
    <AdminShell subtitle="Configuration" title="Settings">
      {/* Section: Admin users */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm font-semibold text-slate-800">Admin team</p>
            <p className="text-xs text-slate-500">Manage who has access to the control panel.</p>
          </div>
          {isHead && (
            <button
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-xs text-[var(--admin-on-surface)] font-medium transition-colors"
            >
              <Plus size={12} /> Grant access
            </button>
          )}
        </div>

        <div className={`${cardClass} divide-y divide-[#ebe6dc]`}>
          {loading ? (
            [...Array(3)].map((_, i) => <div key={i} className="px-5 py-4 h-14 animate-pulse" />)
          ) : users.length === 0 ? (
            <p className="text-xs text-slate-600 text-center py-8">No admin users configured. Add the head admin first.</p>
          ) : (
            users.map((u) => {
              const isHeadUser = u.email === "owner@example.invalid";
              return (
                <div key={u._id} className={`flex items-center gap-3 px-5 py-3.5 ${!u.isActive ? "opacity-40" : ""}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isHeadUser ? "bg-amber-600/20 border border-amber-500/30" : "bg-blue-600/15 border border-blue-500/20"}`}>
                    {isHeadUser ? <Shield size={14} className="text-amber-700" /> : <User size={14} className="text-blue-700" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-medium text-slate-800">{u.name}</p>
                      {isHeadUser && <span className="text-[9px] bg-amber-600/15 border border-amber-500/20 text-amber-700 px-1.5 rounded-full font-bold">HEAD ADMIN</span>}
                      {!u.isActive && <span className="text-[9px] bg-red-600/15 border border-red-500/20 text-red-700 px-1.5 rounded-full">REVOKED</span>}
                    </div>
                    <p className="text-[10px] text-slate-500">{u.email}</p>
                  </div>
                  <p className="text-[10px] text-slate-600 hidden lg:block">
                    {u.lastAccessAt ? `Last: ${new Date(u.lastAccessAt).toLocaleDateString()}` : "Never accessed"}
                  </p>
                  <div className="flex items-center gap-1 flex-wrap max-w-48 hidden lg:flex">
                    {u.permissions.slice(0, 3).map((p) => (
                      <span key={p} className="text-[9px] bg-[#ebe6dc] text-slate-600 rounded px-1.5 py-0.5">{PERM_LABELS[p]}</span>
                    ))}
                    {u.permissions.length > 3 && <span className="text-[9px] text-slate-500">+{u.permissions.length - 3}</span>}
                  </div>
                  {isHead && !isHeadUser && (
                    <button onClick={() => setModal(u)} className="text-xs text-blue-700 hover:underline ml-2">Edit</button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      <PaymentMethodsSettings cardClass={cardClass} />

      {/* Section: Payment gateway */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4 gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-800 flex items-center gap-2">
              <CreditCard size={15} className="text-blue-700" aria-hidden="true" />
              Payment gateway
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Review the connection status for future Applied Compounds payment services.
            </p>
          </div>
          <button
            type="button"
            onClick={testPaymentConnection}
            disabled={paymentTesting}
            className="flex items-center gap-1.5 h-9 px-4 rounded-xl bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-xs text-[var(--admin-on-surface)] font-medium transition-colors disabled:opacity-50 shrink-0"
          >
            {paymentTesting ? (
              <>
                <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                Testing…
              </>
            ) : (
              "Test payment connection"
            )}
          </button>
        </div>

        <div className={`${cardClass} px-5 py-4 space-y-3`}>
          {paymentConfigLoaded ? (
            paymentConfigured ? (
              <p className="text-xs text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 size={13} aria-hidden="true" />
                API credentials are set on this deployment.
              </p>
            ) : (
              <p className="text-xs text-amber-700 flex items-center gap-1.5">
                <AlertTriangle size={13} aria-hidden="true" />
                Not connected. Payment collection requires a new secure Applied Compounds backend.
              </p>
            )
          ) : (
            <p className="text-xs text-slate-600">Loading configuration…</p>
          )}

          {paymentHealth && (
            <div className="space-y-3 pt-2 border-t border-[#ebe6dc]">
              {paymentHealth.error && (
                <p className="text-xs text-red-700 flex items-start gap-1.5">
                  <AlertTriangle size={13} className="shrink-0 mt-0.5" aria-hidden="true" />
                  {paymentHealth.error}
                </p>
              )}

              {paymentHealth.connection && (
                <div className="space-y-2">
                  <p
                    className={`text-xs font-semibold ${
                      paymentHealth.connection.ok ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {paymentHealth.connection.ok
                      ? "Gateway connection test passed"
                      : "Gateway connection test reported issues"}
                  </p>
                  {paymentHealth.connection.merchant && (
                    <p className="text-[11px] text-slate-600">
                      Merchant: {paymentHealth.connection.merchant.business_name ?? paymentHealth.connection.merchant.id}{" "}
                      · {paymentHealth.connection.merchant.status}
                    </p>
                  )}
                  {paymentHealth.connection.checks.length > 0 && (
                    <ul className="space-y-1.5">
                      {paymentHealth.connection.checks.map((check) => (
                        <li
                          key={check.id}
                          className={`text-[11px] flex items-start gap-2 ${
                            check.status === "pass"
                              ? "text-emerald-700"
                              : check.status === "warn"
                                ? "text-amber-700"
                                : "text-red-700"
                          }`}
                        >
                          <span className="uppercase font-bold shrink-0 w-8">{check.status}</span>
                          <span className="text-slate-600">{check.message}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {paymentHealth.embeddedEndpoint && (
                <div className="rounded-xl bg-[#faf8f5] border border-[#ebe6dc] px-3 py-2.5">
                  <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wide mb-1">
                    Embedded checkout endpoint
                  </p>
                  <p
                    className={`text-xs ${
                      paymentHealth.embeddedEndpoint.ok
                        ? "text-emerald-700"
                        : paymentHealth.connection?.ok &&
                            paymentHealth.embeddedEndpoint.status === 404
                          ? "text-amber-700"
                          : "text-red-700"
                    }`}
                  >
                    HTTP {paymentHealth.embeddedEndpoint.status || "—"} — {paymentHealth.embeddedEndpoint.note}
                  </p>
                </div>
              )}

              {paymentHealth.config.apiHost && (
                <p className="text-[10px] text-slate-600">
                  API host: {paymentHealth.config.apiHost} · Callback: {paymentHealth.config.callbackUrl}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Section: Account info */}
      <div>
        <p className="text-sm font-semibold text-slate-800 mb-3">Your session</p>
        <div className={`${cardClass} px-5 py-4`}>
          {me ? (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><p className="text-slate-500">Signed in as</p><p className="text-slate-800">{me.name}</p></div>
              <div><p className="text-slate-500">Email</p><p className="text-slate-800">{me.email}</p></div>
              <div><p className="text-slate-500">Role</p><p className={me.isHeadAdmin ? "text-amber-700 font-semibold" : "text-blue-700"}>{me.isHeadAdmin ? "Head Admin" : "Staff"}</p></div>
            </div>
          ) : <p className="text-xs text-slate-600">Loading…</p>}
        </div>
      </div>

      {/* Grant access modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="w-full max-w-md bg-[#ffffff] border border-[#ebe6dc] rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-sm font-bold text-[var(--admin-on-surface)]">Grant admin access</h3>
              <button onClick={() => setShowAdd(false)} className="text-slate-500 hover:text-slate-800"><X size={16} /></button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Add a sample team member and select their workspace permissions. These are local records; real sign-in and access enforcement are not connected.
            </p>
            <div className="space-y-3 text-xs mb-4">
              <div>
                <label className="block text-slate-600 mb-1">Email</label>
                <input value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} placeholder="teammate@example.invalid" className="w-full h-9 px-3 rounded-lg bg-[#faf8f5] border border-[#ebe6dc] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Name</label>
                <input value={newUserName} onChange={(e) => setNewUserName(e.target.value)} placeholder="Full name" className="w-full h-9 px-3 rounded-lg bg-[#faf8f5] border border-[#ebe6dc] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-slate-600 mb-1.5">Permissions</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {ALL_PERMISSIONS.map((perm) => (
                    <label key={perm} className="flex items-center gap-2 cursor-pointer hover:bg-[#f6f3ee] rounded px-2 py-1.5">
                      <div
                        onClick={() => togglePerm(perm, newPerms, setNewPerms)}
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors cursor-pointer ${newPerms.includes(perm) ? "bg-blue-600 [--admin-on-surface:white] border-blue-600" : "bg-[#faf8f5] border-[#ebe6dc]"}`}
                      >
                        {newPerms.includes(perm) && <Check size={9} className="text-[var(--admin-on-surface)]" />}
                      </div>
                      <span className="text-[11px] text-slate-800">{PERM_LABELS[perm]}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowAdd(false)} className="flex-1 h-9 rounded-xl border border-[#ebe6dc] text-slate-600 text-xs hover:text-slate-800 transition-colors">Cancel</button>
              <button onClick={addUser} disabled={saving} className="flex-1 h-9 rounded-xl bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-[var(--admin-on-surface)] text-xs font-semibold transition-colors disabled:opacity-50">
                {saving ? "Adding…" : "Grant access"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit permissions modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="w-full max-w-sm bg-[#ffffff] border border-[#ebe6dc] rounded-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[var(--admin-on-surface)]">Edit {modal.name}</h3>
              <button onClick={() => setModal(null)} className="text-slate-500 hover:text-slate-800"><X size={16} /></button>
            </div>
            <p className="text-xs text-slate-500 mb-3">{modal.email}</p>
            <div className="grid grid-cols-2 gap-1.5 mb-4">
              {ALL_PERMISSIONS.map((perm) => {
                const active = modal.permissions.includes(perm);
                return (
                  <label key={perm} className="flex items-center gap-2 cursor-pointer hover:bg-[#f6f3ee] rounded px-2 py-1.5"
                    onClick={() => setModal({ ...modal, permissions: active ? modal.permissions.filter((p) => p !== perm) : [...modal.permissions, perm] })}
                  >
                    <div className={`w-4 h-4 rounded flex items-center justify-center border transition-colors cursor-pointer ${active ? "bg-blue-600 [--admin-on-surface:white] border-blue-600" : "bg-[#faf8f5] border-[#ebe6dc]"}`}>
                      {active && <Check size={9} className="text-[var(--admin-on-surface)]" />}
                    </div>
                    <span className="text-[11px] text-slate-800">{PERM_LABELS[perm]}</span>
                  </label>
                );
              })}
            </div>
            <div className="flex gap-2">
              <button onClick={() => revoke(modal.email)} className="h-9 px-3 rounded-xl border border-red-700/40 text-red-700 text-xs hover:bg-red-950/30 transition-colors">
                Revoke
              </button>
              <button onClick={() => setModal(null)} className="flex-1 h-9 rounded-xl border border-[#ebe6dc] text-slate-600 text-xs hover:text-slate-800 transition-colors">
                Cancel
              </button>
              <button onClick={() => updatePerms(modal.email, modal.permissions)} disabled={saving} className="flex-1 h-9 rounded-xl bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-[var(--admin-on-surface)] text-xs font-semibold transition-colors disabled:opacity-50">
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
