"use client";

import { FormEvent, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import axios from "axios";
import { AlertCircle, Building2, LoaderCircle, LogOut, Search, ShieldCheck, Users } from "lucide-react";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const rawAdminApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:7000";
const adminApiUrl = rawAdminApiUrl.endsWith("/api") ? rawAdminApiUrl : `${rawAdminApiUrl.replace(/\/+$/, "")}/api`;
const api = axios.create({ baseURL: adminApiUrl, headers: { "Content-Type": "application/json" } });
type Organization = { id: string; name: string; slug: string; emailDomain: string; ownerEmail: string; status: string; createdAt: string; _count: { users: number }; subscriptions: { plan: string; status: string; trialEndsAt?: string | null; currentPeriodEnd?: string | null }[] };
type Dashboard = { summary: { total: number; active: number; pending: number }; organizations: Organization[] };
const statusOptions = ["PENDING_VERIFICATION", "TRIAL", "ACTIVE", "SUSPENDED", "CANCELLED"];
const planOptions = ["STARTER", "GROWTH", "BUSINESS"];
const subscriptionOptions = ["TRIALING", "ACTIVE", "PAST_DUE", "CANCELLED", "EXPIRED"];
const tokenEvent = "hrms-platform-token-change";
const asOptions = (values: string[]) => values.map((value) => ({ value, label: value.replaceAll("_", " ") }));
function getStoredToken() { return typeof window === "undefined" ? "" : localStorage.getItem("platform_token") || ""; }
function subscribeToToken(callback: () => void) { window.addEventListener(tokenEvent, callback); window.addEventListener("storage", callback); return () => { window.removeEventListener(tokenEvent, callback); window.removeEventListener("storage", callback); }; }
function saveToken(value: string) { if (value) localStorage.setItem("platform_token", value); else localStorage.removeItem("platform_token"); window.dispatchEvent(new Event(tokenEvent)); }

export default function PlatformConsole() {
  const token = useSyncExternalStore(subscribeToToken, getStoredToken, () => "");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    api.get<Dashboard>("/organizations/platform", { headers: { Authorization: `Bearer ${token}` } }).then((result) => { if (active) setData(result.data); }).catch((err) => {
      if (!active) return;
      if (axios.isAxiosError(err) && err.response?.status === 401) saveToken("");
      setError(getError(err));
    });
    return () => { active = false; };
  }, [token]);

  async function load(current: string) { const result = await api.get<Dashboard>("/organizations/platform", { headers: { Authorization: `Bearer ${current}` } }); setData(result.data); }
  async function signIn(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { const { data: auth } = await api.post("/auth/platform-login", { identifier, password }); saveToken(auth.accessToken); setPassword(""); }
    catch (err) { setError(getError(err)); } finally { setBusy(false); }
  }
  async function update(org: Organization, patch: Record<string, string>) {
    setError("");
    try { await api.patch(`/organizations/platform/${org.id}`, patch, { headers: { Authorization: `Bearer ${token}` } }); await load(token); }
    catch (err) { setError(getError(err)); }
  }
  function signOut() { saveToken(""); setData(null); }
  const rows = useMemo(() => (data?.organizations || []).filter((org) => `${org.name} ${org.slug} ${org.emailDomain} ${org.ownerEmail}`.toLowerCase().includes(query.toLowerCase())), [data, query]);

  if (!token) return <main className="grid min-h-screen place-items-center bg-slate-50 px-5 py-12"><section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-9">
    <div className="mb-7 flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-700 text-white"><ShieldCheck/></span><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-emerald-700">Private console</p><h1 className="mt-1 text-2xl font-bold tracking-tight">Platform administrator</h1></div></div>
    <p className="mb-6 text-sm leading-6 text-slate-500">Sign in with the platform admin account. Organization owners and HR accounts cannot access this console.</p>
    {error && <ErrorBox>{error}</ErrorBox>}
    <form onSubmit={signIn} className="space-y-5">
      <div className="space-y-2"><Label htmlFor="platform-email">Platform admin email</Label><Input id="platform-email" type="email" required autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} className="h-11 rounded-xl"/></div>
      <div className="space-y-2"><Label htmlFor="platform-password">Password</Label><PasswordInput id="platform-password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 rounded-xl border border-slate-200 bg-white px-3 font-normal shadow-sm"/></div>
      <Button disabled={busy} className="h-11 w-full rounded-xl">{busy && <LoaderCircle className="animate-spin" size={17}/>}Sign in to console</Button>
    </form>
  </section></main>;

  return <main className="min-h-screen bg-slate-50"><header className="bg-navy-950 text-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 py-3"><div className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-md bg-emerald-600 text-white"><ShieldCheck size={18}/></span><div><p className="text-[10px] font-semibold uppercase tracking-[.17em] text-emerald-400">HRMS Pro</p><p className="text-sm font-semibold">Platform console</p></div></div><button onClick={signOut} className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"><LogOut size={15}/>Sign out</button></div></header>
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-9"><div className="mb-8"><p className="text-sm font-medium text-emerald-700">Platform owner</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Organizations</h1><p className="mt-2 text-slate-500">Review tenants and manage subscription access.</p></div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="mb-8 grid gap-4 sm:grid-cols-3"><Metric icon={<Building2/>} label="Total organizations" value={data?.summary.total ?? "—"}/><Metric icon={<Users/>} label="Active or trial" value={data?.summary.active ?? "—"}/><Metric icon={<ShieldCheck/>} label="Awaiting verification" value={data?.summary.pending ?? "—"}/></div>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-semibold text-slate-900">Tenant directory</h2><p className="mt-1 text-xs text-slate-500">{rows.length} organization{rows.length === 1 ? "" : "s"}</p></div><div className="relative w-full sm:w-72"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tenants" className="h-10 rounded-xl pl-9"/></div></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Organization</th><th className="px-5 py-3">Owner / employees</th><th className="px-5 py-3">Access status</th><th className="px-5 py-3">Plan</th><th className="px-5 py-3">Subscription</th><th className="px-5 py-3">Registered</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.map((org) => { const sub = org.subscriptions?.[0]; return <tr key={org.id} className="align-middle hover:bg-slate-50/70"><td className="px-5 py-4"><p className="font-semibold text-slate-900">{org.name}</p><p className="mt-1 text-xs text-slate-500">{org.slug} · {org.emailDomain}</p></td><td className="px-5 py-4"><p>{org.ownerEmail}</p><p className="mt-1 text-xs text-slate-500">{org._count.users} accounts</p></td>
          <td className="px-5 py-4"><Select value={org.status} onValueChange={(value) => update(org, {status:value})} options={asOptions(statusOptions)} triggerClassName="h-9 min-w-44 rounded-lg text-xs"/></td>
          <td className="px-5 py-4"><Select value={sub?.plan || "STARTER"} onValueChange={(value) => update(org, {plan:value})} options={asOptions(planOptions)} triggerClassName="h-9 min-w-32 rounded-lg text-xs"/></td>
          <td className="px-5 py-4"><Select value={sub?.status || "TRIALING"} onValueChange={(value) => update(org, {subscriptionStatus:value})} options={asOptions(subscriptionOptions)} triggerClassName="h-9 min-w-36 rounded-lg text-xs"/>{sub?.trialEndsAt && <p className="mt-1 text-[11px] text-slate-500">Trial to {new Date(sub.trialEndsAt).toLocaleDateString()}</p>}</td><td className="px-5 py-4 text-xs text-slate-500">{new Date(org.createdAt).toLocaleDateString()}</td></tr>; })}{rows.length === 0 && <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-500">No organizations match your search.</td></tr>}</tbody></table></div>
      </section>
    </div>
  </main>;
}

function Metric({icon, label, value}: {icon: React.ReactNode; label: string; value: string | number}) { return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between text-slate-500"><span className="text-sm">{label}</span><span className="text-emerald-700">{icon}</span></div><p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">{value}</p></div>; }
function ErrorBox({children}: {children: React.ReactNode}) { return <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><AlertCircle size={17} className="mt-0.5 shrink-0"/>{children}</div>; }
function getError(err: unknown) { if (axios.isAxiosError(err)) { const msg = err.response?.data?.message; return Array.isArray(msg) ? msg.join(", ") : msg || err.message; } return "Unexpected error. Please retry."; }
