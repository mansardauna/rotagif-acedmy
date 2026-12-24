"use client";
import Link from "@/components/lms/Link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useApi } from "@/lib/lms/api";
import { type Account, AccountPill, ChildPill } from "@/lib/lms/accounts";
import { Loading } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import { ROLE_NAMES } from "@/components/lms/Shell";

const FILTERS = [["all", "Everyone"], ["staff", "Staff"], ["consent", "Waiting for guardian"], ["disabled", "Disabled"], ["merged", "Joined"]];

export default function Accounts() {
  return <Suspense fallback={<Loading error={null} />}><List /></Suspense>;
}

function List() {
  const asked = useSearchParams().get("show");
  const [show, setShow] = useState(FILTERS.some(([key]) => key === asked) ? asked! : "all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, error } = useApi<{ total: number; page: number; pages: number; users: Account[] }>(`/admin/users?${new URLSearchParams({ show, q, page: String(page) })}`);

  return (
    <>
      <PageHead title="Accounts" note="Staff join by registering as an adult; give them their role here. Each viewing and change is logged.">
        <Link href="/admin/duplicates" className="btn-quiet">Duplicate learners</Link>
      </PageHead>
      <div className="page grid gap-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
          {FILTERS.map(([key, label]) => (
            <button key={key} aria-pressed={show === key} onClick={() => { setShow(key); setPage(1); }} className="pill">{label}</button>
          ))}
        </div>
        <form className="flex max-w-lg gap-3" role="search" onSubmit={(e) => { e.preventDefault(); setQ(String(new FormData(e.currentTarget).get("q") ?? "")); setPage(1); }}>
          <label className="flex-1"><span className="sr-only">Search by name, email or username</span>
            <input type="search" name="q" className="field !mt-0" placeholder="Name, email or username" maxLength={100} />
          </label>
          <button className="btn">Search</button>
        </form>
        {!data ? <Loading error={error} /> : !data.users.length ? <p className="panel">No accounts match.</p> : (
          <>
            <div className="panel overflow-x-auto !p-0">
              <table className="w-full text-left">
                <thead className="border-b border-line text-xs uppercase tracking-wider">
                  <tr><th className="p-4">Name</th><th className="p-4 max-md:hidden">Signs in as</th><th className="p-4 max-sm:hidden">Role</th><th className="p-4">Status</th></tr>
                </thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u.id} className="border-b border-line last:border-0 hover:bg-pale/30">
                      <td className="p-4"><Link href={`/admin/users/${u.id}`} className="font-semibold text-plum hover:text-brand-dark">{u.name}</Link>{u.child && <span className="ml-2"><ChildPill /></span>}</td>
                      <td className="break-all p-4 text-sm max-md:hidden">{u.signIn}</td>
                      <td className="p-4 text-sm max-sm:hidden">{u.roles.map((r) => ROLE_NAMES[r] ?? r).join(", ")}</td>
                      <td className="p-4"><AccountPill status={u.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span role="status">{data.total} account{data.total === 1 ? "" : "s"} · page {data.page} of {data.pages}</span>
              {data.pages > 1 && <>
                <button className="btn-quiet" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>Previous</button>
                <button className="btn-quiet" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>Next</button>
              </>}
            </div>
          </>
        )}
      </div>
    </>
  );
}
