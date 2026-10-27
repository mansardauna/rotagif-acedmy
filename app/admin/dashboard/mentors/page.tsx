"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, ChevronLeft, ChevronRight, FileText, ChevronDown } from "lucide-react";
import { adminService, MentorApplication } from "@/lib/services/admin.service";

const PAGE_SIZE = 20;

type Status = MentorApplication["status"];

const STATUS_LABEL: Record<Status, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
};

const STATUS_STYLE: Record<Status, string> = {
  submitted: "bg-gray-100 text-gray-600",
  under_review: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-600",
  rejected: "bg-red-50 text-red-600",
};

const formatDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";

export default function MentorApplicationsPage() {
  const [items, setItems] = useState<MentorApplication[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status | "">("");

  const fetchPage = useCallback(
    () => adminService.getMentorApplicationsPaged({ q: query || undefined, status: status || undefined, limit: PAGE_SIZE, offset }),
    [query, status, offset],
  );

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    try {
      const data = await fetchPage();
      setItems(data.applications);
      setTotal(data.total);
    } catch (err: any) {
      setError(err?.message || "Failed to load mentor applications");
    } finally {
      setIsLoading(false);
    }
  }, [fetchPage]);

  useEffect(() => {
    load();
  }, [load]);

  const applySearch = (e: React.FormEvent) => {
    e.preventDefault();
    setOffset(0);
    setQuery(search.trim());
  };

  // CV links expire after 15 minutes, so ask for a fresh one at the moment of clicking.
  const openCv = async (id: string) => {
    const tab = window.open("", "_blank");
    try {
      const data = await fetchPage();
      const fresh = data.applications.find((a) => a._id === id);
      if (!fresh?.cvUrl || !tab) throw new Error("No CV link available");
      tab.opener = null;
      tab.location.href = fresh.cvUrl;
    } catch (err: any) {
      tab?.close();
      setError(err?.message || "Could not open the CV");
    }
  };

  const changeStatus = async (a: MentorApplication, next: Status) => {
    try {
      await adminService.updateMentorApplication(a._id, { status: next });
      setItems((prev) => prev.map((x) => (x._id === a._id ? { ...x, status: next } : x)));
    } catch (err: any) {
      setError(err?.message || "Failed to update the application");
    }
  };

  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + PAGE_SIZE, total);
  const selectClass =
    "px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-black/5 focus:border-black transition-all";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl font-black text-black font-outfit tracking-tight">Mentor Applications</h1>
        <p className="text-gray-500 mt-2 font-medium">
          Applications from the mentor form. Open a CV from here: CVs are private and the link works for 15 minutes.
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
              placeholder="Search name, email or expertise"
              className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-black/5 focus:border-black transition-all"
            />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setOffset(0);
              setStatus(e.target.value as Status | "");
            }}
            className={selectClass}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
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
          <h2 className="text-lg font-bold text-gray-900">Applications</h2>
          <span className="text-sm text-gray-400 font-medium">{total} total</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50">
                {["Applicant", "Expertise", "Experience", "Submitted", "Status", "CV", ""].map((h) => (
                  <th key={h || "more"} className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">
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
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-gray-400 italic">
                    No applications match.
                  </td>
                </tr>
              ) : (
                items.map((a) => (
                  <React.Fragment key={a._id}>
                    <tr className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-5">
                        <p className="font-medium text-gray-800">{a.fullName}</p>
                        <p className="text-sm text-gray-500">{a.email}</p>
                      </td>
                      <td className="px-6 py-5 text-sm text-gray-600 max-w-[14rem]">{a.expertise}</td>
                      <td className="px-6 py-5 text-sm text-gray-600 whitespace-nowrap">{a.yearsExperience} yrs</td>
                      <td className="px-6 py-5 text-sm text-gray-500 whitespace-nowrap">{formatDate(a.createdAt)}</td>
                      <td className="px-6 py-5">
                        <select
                          value={a.status}
                          onChange={(e) => changeStatus(a, e.target.value as Status)}
                          aria-label={`Status for ${a.fullName}`}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border-0 focus:ring-2 focus:ring-black/10 ${STATUS_STYLE[a.status]}`}
                        >
                          {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
                            <option key={s} value={s}>
                              {STATUS_LABEL[s]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-5">
                        <button
                          type="button"
                          onClick={() => openCv(a._id)}
                          disabled={!a.cvUrl}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-secondary hover:bg-secondary/10 disabled:opacity-40 transition-colors"
                        >
                          <FileText size={16} />
                          View CV
                        </button>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button
                          type="button"
                          onClick={() => setOpenId(openId === a._id ? null : a._id)}
                          aria-label={openId === a._id ? "Hide details" : "Show details"}
                          aria-expanded={openId === a._id}
                          className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
                        >
                          <ChevronDown size={18} className={openId === a._id ? "rotate-180 transition-transform" : "transition-transform"} />
                        </button>
                      </td>
                    </tr>
                    {openId === a._id && (
                      <tr className="bg-gray-50/60">
                        <td colSpan={7} className="px-6 py-5">
                          <dl className="grid gap-4 sm:grid-cols-2 text-sm">
                            <div>
                              <dt className="font-bold text-gray-400 uppercase text-xs tracking-wider">Phone</dt>
                              <dd className="text-gray-700 mt-1">{a.phone}</dd>
                            </div>
                            <div>
                              <dt className="font-bold text-gray-400 uppercase text-xs tracking-wider">Location</dt>
                              <dd className="text-gray-700 mt-1">{a.location}</dd>
                            </div>
                            <div>
                              <dt className="font-bold text-gray-400 uppercase text-xs tracking-wider">LinkedIn</dt>
                              <dd className="mt-1">
                                <a href={a.linkedInUrl} target="_blank" rel="noopener noreferrer" className="text-secondary underline break-all">
                                  {a.linkedInUrl}
                                </a>
                              </dd>
                            </div>
                            <div className="sm:col-span-2">
                              <dt className="font-bold text-gray-400 uppercase text-xs tracking-wider">Motivation</dt>
                              <dd className="text-gray-700 mt-1 whitespace-pre-wrap">{a.motivation}</dd>
                            </div>
                          </dl>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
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
