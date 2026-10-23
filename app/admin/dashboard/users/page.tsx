"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, ShieldCheck, ShieldOff, ChevronLeft, ChevronRight } from "lucide-react";
import { adminService, AccountUser, AccountStatus } from "@/lib/services/admin.service";
import { useAdmin } from "@/context/AdminContext";

const PAGE_SIZE = 25;

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  content_manager: "Content Manager",
  cohort_manager: "Cohort Manager",
  learner: "Learner",
};

const ROLE_STYLE: Record<string, string> = {
  admin: "bg-red-50 text-red-600",
  content_manager: "bg-amber-50 text-amber-700",
  cohort_manager: "bg-amber-50 text-amber-700",
};

const STATUS_STYLE: Record<AccountStatus, string> = {
  active: "bg-emerald-50 text-emerald-600",
  pending: "bg-gray-100 text-gray-500",
  disabled: "bg-red-50 text-red-600",
};

const formatDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "Never";

export default function UsersPage() {
  const { user: me } = useAdmin();
  const [users, setUsers] = useState<AccountUser[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState<AccountStatus | "">("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await adminService.getUsers({
        q: query || undefined,
        role: role || undefined,
        status: status || undefined,
        limit: PAGE_SIZE,
        offset,
      });
      setUsers(data.users);
      setTotal(data.total);
    } catch (err: any) {
      setError(err?.message || "Failed to load users");
    } finally {
      setIsLoading(false);
    }
  }, [query, role, status, offset]);

  useEffect(() => {
    load();
  }, [load]);

  const applySearch = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0);
    setQuery(search.trim());
  };

  const handleToggleStatus = async (u: AccountUser) => {
    const next: AccountStatus = u.status === "disabled" ? "active" : "disabled";
    const verb = next === "disabled" ? "Disable" : "Re-activate";
    if (!confirm(`${verb} ${u.email}?`)) return;
    try {
      await adminService.setUserStatus(u._id, next);
      load();
    } catch (err: any) {
      setError(err?.message || "Failed to update the account");
    }
  };

  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + PAGE_SIZE, total);

  const selectClass =
    "px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-black/5 focus:border-black transition-all";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-black text-black font-outfit tracking-tight">Users</h1>
        <p className="text-gray-500 mt-2 font-medium">
          Every account in the database, including learners, staff and admins. Filter by role to check who has admin
          access.
        </p>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
        <form onSubmit={applySearch} className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email"
              className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-black/5 focus:border-black transition-all"
            />
          </div>
          <select
            value={role}
            onChange={(e) => {
              setOffset(0);
              setRole(e.target.value);
            }}
            className={selectClass}
            aria-label="Filter by role"
          >
            <option value="">All roles</option>
            <option value="admin">Admin</option>
            <option value="content_manager">Content Manager</option>
            <option value="cohort_manager">Cohort Manager</option>
            <option value="learner">Learner</option>
          </select>
          <select
            value={status}
            onChange={(e) => {
              setOffset(0);
              setStatus(e.target.value as AccountStatus | "");
            }}
            className={selectClass}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="disabled">Disabled</option>
          </select>
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-secondary text-white text-sm font-bold hover:bg-secondary/90 transition-colors"
          >
            Search
          </button>
        </form>
      </div>

      {error && <p className="text-sm text-red-600 font-medium">{error}</p>}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-50 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Accounts</h2>
          <span className="text-sm text-gray-400 font-medium">{total} total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50">
                {["Name", "Email", "Roles", "Status", "Joined", "Last login", ""].map((h) => (
                  <th key={h || "actions"} className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-gray-400">
                    Loading...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-gray-400 italic">
                    No accounts match.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isMe = !!me?.email && u.email.toLowerCase() === me.email.toLowerCase();
                  return (
                    <tr key={u._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-5 font-medium text-gray-700 whitespace-nowrap">
                        {u.firstName} {u.lastName}
                        {isMe && <span className="ml-2 text-xs text-gray-400">(you)</span>}
                      </td>
                      <td className="px-6 py-5 text-sm text-gray-600">
                        {u.email}
                        {!u.emailVerified && <span className="ml-2 text-xs text-amber-600">unverified</span>}
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-wrap gap-1.5">
                          {u.roles.map((r) => (
                            <span
                              key={r}
                              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${ROLE_STYLE[r] ?? "bg-slate-100 text-slate-600"}`}
                            >
                              {ROLE_LABEL[r] ?? r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${STATUS_STYLE[u.status]}`}>
                          {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-sm text-gray-500 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                      <td className="px-6 py-5 text-sm text-gray-500 whitespace-nowrap">{formatDate(u.lastLoginAt)}</td>
                      <td className="px-6 py-5 text-right">
                        {!isMe && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            title={u.status === "disabled" ? "Re-activate account" : "Disable account"}
                            aria-label={u.status === "disabled" ? "Re-activate account" : "Disable account"}
                            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors"
                          >
                            {u.status === "disabled" ? <ShieldCheck size={18} /> : <ShieldOff size={18} />}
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
        <div className="px-8 py-4 border-t border-gray-50 flex items-center justify-between text-sm text-gray-500">
          <span>
            {from}–{to} of {total}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              disabled={offset === 0 || isLoading}
              aria-label="Previous page"
              className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => setOffset(offset + PAGE_SIZE)}
              disabled={offset + PAGE_SIZE >= total || isLoading}
              aria-label="Next page"
              className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
