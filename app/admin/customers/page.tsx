"use client";
import { adminDemoRequest } from "@/lib/admin-demo";

import { useState, useEffect } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  Download, Mail, Building2, CheckCircle2, Clock, XCircle,
  Pencil, Trash2, X, Check, Shield,
} from "lucide-react";
import { ALL_PERMISSIONS, type AdminPermission } from "@/lib/admin-types";
import { ORGANIZATION_TYPES, type OrganizationType } from "@/lib/organization-types";

type VerificationStatus = "all" | "pending" | "verified" | "rejected";

interface AdminAccess {
  isActive: boolean;
  permissions: AdminPermission[];
  isHeadAdmin: boolean;
}

interface SiteUser {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  organizationType: OrganizationType | null;
  organization: string | null;
  organizationDisplay: string | null;
  role: "customer" | "admin";
  emailVerified: boolean;
  verificationStatus: "pending" | "verified" | "rejected";
  marketingOptIn: boolean;
  createdAt: string;
  updatedAt: string;
  isHeadAdmin: boolean;
  adminAccess: AdminAccess | null;
}

const PERM_LABELS: Record<string, string> = {
  dashboard: "Dashboard", orders: "Orders", customers: "Site Users",
  inventory: "Inventory", movements: "Movements", affiliates: "Affiliates",
  new_sale: "New Sale", ai_companion: "AI Companion", newsletter: "Newsletter", settings: "Settings",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const STATUS_STYLES: Record<SiteUser["verificationStatus"], string> = {
  verified: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
  pending: "bg-amber-500/10 text-amber-700 border-amber-500/20",
  rejected: "bg-red-500/10 text-red-700 border-red-500/20",
};

const STATUS_ICONS: Record<SiteUser["verificationStatus"], React.ComponentType<{ size?: number; className?: string }>> = {
  verified: CheckCircle2,
  pending: Clock,
  rejected: XCircle,
};

const inputClass =
  "w-full h-9 px-3 rounded-lg bg-[#faf8f5] border border-[#ebe6dc] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 text-xs";

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<VerificationStatus>("all");
  const [users, setUsers] = useState<SiteUser[]>([]);
  const [total, setTotal] = useState(0);
  const [verified, setVerified] = useState(0);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isHeadAdmin, setIsHeadAdmin] = useState(false);
  const [editing, setEditing] = useState<SiteUser | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Edit form state
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    organizationType: "" as "" | OrganizationType,
    organization: "",
    verificationStatus: "pending" as SiteUser["verificationStatus"],
    emailVerified: false,
    role: "customer" as SiteUser["role"],
    marketingOptIn: false,
    adminEnabled: false,
    adminPermissions: [...ALL_PERMISSIONS] as AdminPermission[],
  });

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ search, status });
    Promise.all([
      adminDemoRequest(`/api/admin/customers?${params}`).then((r) => r.json()),
      adminDemoRequest("/api/admin/auth/session").then((r) => r.json()),
    ])
      .then(([data, session]) => {
        setUsers(data.users ?? []);
        setTotal(data.total ?? 0);
        setVerified(data.verified ?? 0);
        setPending(data.pending ?? 0);
        setIsHeadAdmin(!!session.admin?.isHeadAdmin);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, [status]);
  useEffect(() => {
    const t = setTimeout(load, 400);
    return () => clearTimeout(t);
  }, [search]);

  const openEdit = (user: SiteUser) => {
    setError("");
    setEditing(user);
    setForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      organizationType: user.organizationType ?? "",
      organization: user.organization ?? "",
      verificationStatus: user.verificationStatus,
      emailVerified: user.emailVerified,
      role: user.role,
      marketingOptIn: user.marketingOptIn,
      adminEnabled: user.adminAccess?.isActive ?? false,
      adminPermissions: user.adminAccess?.permissions ?? [...ALL_PERMISSIONS],
    });
  };

  const togglePerm = (perm: AdminPermission) => {
    setForm((f) => ({
      ...f,
      adminPermissions: f.adminPermissions.includes(perm)
        ? f.adminPermissions.filter((p) => p !== perm)
        : [...f.adminPermissions, perm],
    }));
  };

  const saveUser = async () => {
    if (!editing) return;
    setSaving(true);
    setError("");
    const res = await adminDemoRequest("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editing._id,
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        organizationType: form.organizationType || null,
        organization: form.organization.trim() || null,
        verificationStatus: form.verificationStatus,
        emailVerified: form.emailVerified,
        role: form.role,
        marketingOptIn: form.marketingOptIn,
        adminAccess: editing.isHeadAdmin
          ? undefined
          : { enabled: form.adminEnabled, permissions: form.adminPermissions },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to save.");
      setSaving(false);
      return;
    }
    setEditing(null);
    load();
    setSaving(false);
  };

  const deleteUser = async () => {
    if (!editing) return;
    if (editing.isHeadAdmin) return;
    if (!confirm(`Permanently delete ${editing.firstName} ${editing.lastName} (${editing.email})? This cannot be undone.`)) return;

    setSaving(true);
    setError("");
    const res = await adminDemoRequest("/api/admin/customers", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: editing._id }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to delete.");
      setSaving(false);
      return;
    }
    setEditing(null);
    load();
    setSaving(false);
  };

  const exportCsv = () => {
    const rows = [
      "Name,Email,Phone,Organization,Email Verified,Account Status,Role,Admin Access,Joined",
      ...users.map((u) =>
        [
          `"${u.firstName} ${u.lastName}"`,
          u.email,
          u.phone,
          `"${u.organizationDisplay ?? u.organization ?? ""}"`,
          u.emailVerified ? "yes" : "no",
          u.verificationStatus,
          u.role,
          u.adminAccess?.isActive ? "yes" : "no",
          u.createdAt,
        ].join(","),
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site-users.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const cardClass = "bg-[#ffffff] border border-[#ebe6dc] rounded-2xl";

  return (
    <AdminShell subtitle="Accounts" title="Site Users">
      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        {[
          { label: "Total accounts", value: total },
          { label: "Verified", value: verified },
          { label: "Pending review", value: pending },
        ].map(({ label, value }) => (
          <div key={label} className={`${cardClass} px-4 py-3`}>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">{label}</p>
            <p className="text-xl font-bold text-[var(--admin-on-surface)] mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, organization, phone…"
          className="flex-1 h-9 px-3 rounded-lg bg-[#ffffff] border border-[#ebe6dc] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        <div className="flex gap-2 flex-wrap">
          {(["all", "verified", "pending", "rejected"] as VerificationStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`h-9 px-3 rounded-lg text-xs font-medium capitalize transition-colors ${
                status === s
                  ? "bg-blue-600 [--admin-on-surface:white] text-[var(--admin-on-surface)]"
                  : "bg-[#ffffff] border border-[#ebe6dc] text-slate-600 hover:text-slate-800"
              }`}
            >
              {s === "all" ? "All" : s}
            </button>
          ))}
        </div>
        <button
          onClick={exportCsv}
          disabled={users.length === 0}
          className="flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg bg-[#ffffff] border border-[#ebe6dc] text-xs text-slate-600 hover:text-slate-800 transition-colors disabled:opacity-40"
        >
          <Download size={12} /> Export CSV
        </button>
      </div>

      {/* Table */}
      <div className={cardClass}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#ebe6dc]">
                {["User", "Contact", "Organization", "Email verified", "Status", "Admin", "Joined", ""].map((h) => (
                  <th
                    key={h || "actions"}
                    className="text-left px-4 py-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i} className="border-b border-[#ebe6dc]">
                    {[...Array(8)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-3 bg-[#f6f3ee] rounded animate-pulse w-20" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const StatusIcon = STATUS_ICONS[user.verificationStatus];
                  return (
                    <tr
                      key={user._id}
                      className="border-b border-[#ebe6dc] hover:bg-[#f6f3ee]/50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <p className="font-medium text-slate-800">
                            {user.firstName} {user.lastName}
                          </p>
                          {user.isHeadAdmin && (
                            <Shield size={11} className="text-amber-700 shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 capitalize mt-0.5">{user.role}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-slate-800">
                          <Mail size={11} className="text-slate-500 shrink-0" />
                          {user.email}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{user.phone}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {user.organizationDisplay ? (
                          <span className="flex items-center gap-1.5">
                            <Building2 size={11} className="text-slate-500 shrink-0" />
                            {user.organizationDisplay}
                          </span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            user.emailVerified
                              ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20"
                              : "bg-slate-500/10 text-slate-600 border-slate-500/20"
                          }`}
                        >
                          {user.emailVerified ? "Verified" : "Unverified"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border capitalize ${STATUS_STYLES[user.verificationStatus]}`}
                        >
                          <StatusIcon size={10} />
                          {user.verificationStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {user.adminAccess?.isActive ? (
                          <span className="text-[10px] text-blue-700 font-semibold">Panel access</span>
                        ) : (
                          <span className="text-[10px] text-slate-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {fmtDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        {isHeadAdmin && (
                          <button
                            onClick={() => openEdit(user)}
                            className="flex items-center gap-1 text-blue-700 hover:text-blue-700 transition-colors"
                          >
                            <Pencil size={12} />
                            <span className="text-[10px] font-medium">Manage</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit modal */}
      {editing && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          onClick={() => !saving && setEditing(null)}
        >
          <div
            className="w-full max-w-lg bg-[#ffffff] border border-[#ebe6dc] rounded-2xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-on-surface)] flex items-center gap-2">
                  Manage account
                  {editing.isHeadAdmin && (
                    <span className="text-[9px] bg-amber-600/15 border border-amber-500/20 text-amber-700 px-1.5 py-0.5 rounded-full">
                      HEAD ADMIN
                    </span>
                  )}
                </h3>
                <p className="text-[10px] text-slate-500 mt-0.5">Joined {fmtDate(editing.createdAt)}</p>
              </div>
              <button
                onClick={() => !saving && setEditing(null)}
                className="text-slate-500 hover:text-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-950/30 border border-red-800/40 rounded-lg px-3 py-2 mb-4">
                {error}
              </p>
            )}

            {/* Profile */}
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Account info</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-slate-600 text-[10px] mb-1">First name</label>
                <input
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  className={inputClass}
                  disabled={saving}
                />
              </div>
              <div>
                <label className="block text-slate-600 text-[10px] mb-1">Last name</label>
                <input
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  className={inputClass}
                  disabled={saving}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-slate-600 text-[10px] mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={inputClass}
                  disabled={saving || editing.isHeadAdmin}
                />
              </div>
              <div>
                <label className="block text-slate-600 text-[10px] mb-1">Phone</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={inputClass}
                  disabled={saving}
                />
              </div>
              <div>
                <label className="block text-slate-600 text-[10px] mb-1">Organization type</label>
                <select
                  value={form.organizationType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      organizationType: e.target.value as "" | OrganizationType,
                    })
                  }
                  className={inputClass}
                  disabled={saving}
                >
                  <option value="">None</option>
                  {ORGANIZATION_TYPES.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-slate-600 text-[10px] mb-1">Organization / lab name</label>
                <input
                  value={form.organization}
                  onChange={(e) => setForm({ ...form, organization: e.target.value })}
                  className={inputClass}
                  disabled={saving}
                  placeholder="Specific institution or entity name"
                />
              </div>
            </div>

            {/* Account status */}
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Account status</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-slate-600 text-[10px] mb-1">Verification status</label>
                <select
                  value={form.verificationStatus}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      verificationStatus: e.target.value as SiteUser["verificationStatus"],
                    })
                  }
                  className={inputClass}
                  disabled={saving}
                >
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-600 text-[10px] mb-1">Site role</label>
                <select
                  value={form.role}
                  onChange={(e) =>
                    setForm({ ...form, role: e.target.value as SiteUser["role"] })
                  }
                  className={inputClass}
                  disabled={saving || editing.isHeadAdmin}
                >
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 mb-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.emailVerified}
                  onChange={(e) => setForm({ ...form, emailVerified: e.target.checked })}
                  disabled={saving}
                  className="rounded border-[#ebe6dc]"
                />
                <span className="text-[11px] text-slate-800">Email verified</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.marketingOptIn}
                  onChange={(e) => setForm({ ...form, marketingOptIn: e.target.checked })}
                  disabled={saving}
                  className="rounded border-[#ebe6dc]"
                />
                <span className="text-[11px] text-slate-800">Marketing opt-in</span>
              </label>
            </div>

            {/* Admin panel permissions */}
            {!editing.isHeadAdmin && (
              <>
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Admin panel access
                </p>
                <label className="flex items-center gap-2 cursor-pointer mb-3">
                  <input
                    type="checkbox"
                    checked={form.adminEnabled}
                    onChange={(e) => setForm({ ...form, adminEnabled: e.target.checked })}
                    disabled={saving}
                    className="rounded border-[#ebe6dc]"
                  />
                  <span className="text-[11px] text-slate-800">
                    Grant access to the admin control panel
                  </span>
                </label>
                {form.adminEnabled && (
                  <div className="grid grid-cols-2 gap-1.5 mb-5 p-3 rounded-xl bg-[#faf8f5] border border-[#ebe6dc]">
                    {ALL_PERMISSIONS.map((perm) => {
                      const active = form.adminPermissions.includes(perm);
                      return (
                        <label
                          key={perm}
                          className="flex items-center gap-2 cursor-pointer hover:bg-[#f6f3ee] rounded px-2 py-1.5"
                          onClick={() => !saving && togglePerm(perm)}
                        >
                          <div
                            className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                              active ? "bg-blue-600 [--admin-on-surface:white] border-blue-600" : "bg-[#faf8f5] border-[#ebe6dc]"
                            }`}
                          >
                            {active && <Check size={9} className="text-[var(--admin-on-surface)]" />}
                          </div>
                          <span className="text-[11px] text-slate-800">{PERM_LABELS[perm]}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-2 border-t border-[#ebe6dc]">
              {!editing.isHeadAdmin && (
                <button
                  onClick={deleteUser}
                  disabled={saving}
                  className="flex items-center gap-1.5 h-9 px-3 rounded-xl border border-red-700/40 text-red-700 text-xs hover:bg-red-950/30 transition-colors disabled:opacity-50"
                >
                  <Trash2 size={12} /> Delete
                </button>
              )}
              <button
                onClick={() => setEditing(null)}
                disabled={saving}
                className="flex-1 h-9 rounded-xl border border-[#ebe6dc] text-slate-600 text-xs hover:text-slate-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={saveUser}
                disabled={saving}
                className="flex-1 h-9 rounded-xl bg-blue-600 [--admin-on-surface:white] hover:bg-blue-500 text-[var(--admin-on-surface)] text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
