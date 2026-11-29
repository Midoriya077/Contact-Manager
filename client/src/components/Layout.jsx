import { useCallback, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { api } from "../api";
import { APP_NAME, APP_TAGLINE } from "../config";
import { useAuth } from "../AuthContext";
import { formatUptime } from "../utils";
import Icon from "./Icon";

const NAV = [
  { to: "/contacts", label: "Contacts", icon: "users", badge: true },
  { to: "/groups", label: "Companies & Groups", icon: "building" },
  { to: "/timeline", label: "Interaction Timeline", icon: "list" },
  { to: "/import", label: "Bulk CSV Import", icon: "repeat" },
  { to: "/architecture", label: "Architecture & API", icon: "terminal" },
];

function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" className="h-9 w-9" aria-hidden="true">
      <rect width="32" height="32" rx="8" className="fill-navy-800" />
      <circle cx="13" cy="16" r="6" fill="none" stroke="white" strokeWidth="2" />
      <circle cx="19" cy="16" r="6" fill="none" stroke="#93b4ff" strokeWidth="2" />
    </svg>
  );
}

function SystemHealth({ health }) {
  const ok = health?.status === "ok";
  const rows = [
    ["Server uptime", health?.uptimeSeconds != null ? formatUptime(health.uptimeSeconds) : "-"],
    ["DB latency", health?.dbLatencyMs != null ? health.dbLatencyMs + "ms" : "-"],
    ["Database", health?.db === "connected" ? "Connected" : health ? "Down" : "-"],
  ];
  return (
    <div className="rounded-lg border border-slate-200 bg-canvas p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="label">System health</span>
        <span className={"h-2 w-2 rounded-full " + (ok ? "bg-emerald-500" : "bg-red-500")} />
      </div>
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between font-mono text-[11px] leading-6 text-slate-500">
          <span>{k}</span>
          <span className={k === "Database" && ok ? "text-blue-700" : "text-slate-700"}>{v}</span>
        </div>
      ))}
    </div>
  );
}

const navClass = ({ isActive }) =>
  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium " +
  (isActive ? "bg-navy-800 text-white" : "text-slate-600 hover:bg-slate-100");

export default function Layout() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const searchRef = useRef(null);
  const [summary, setSummary] = useState(null);
  const [health, setHealth] = useState(null);
  const [quick, setQuick] = useState("");

  const refreshSummary = useCallback(async () => {
    try { setSummary(await api.summary()); } catch { /* the page shows its own errors */ }
  }, []);

  useEffect(() => { refreshSummary(); }, [refreshSummary]);

  // poll the health endpoint every 20 seconds
  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try { const h = await api.health(); if (alive) setHealth(h); }
      catch { if (alive) setHealth({ status: "offline" }); }
    };
    poll();
    const id = setInterval(poll, 20000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  // Ctrl+K / Cmd+K focuses quick search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const goSearch = (e) => {
    e.preventDefault();
    navigate("/contacts" + (quick.trim() ? "?search=" + encodeURIComponent(quick.trim()) : ""));
  };

  const live = health?.status === "ok";

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <LogoMark />
          <div>
            <div className="text-[17px] font-semibold leading-tight tracking-tight">{APP_NAME}</div>
            <div className="label">{APP_TAGLINE}</div>
          </div>
        </div>

        <nav className="px-3" aria-label="Main">
          <div className="label px-3 pb-2 pt-3">Main workspace</div>
          <ul className="grid gap-1">
            {NAV.map((item) => (
              <li key={item.label}>
                {item.soon ? (
                  <span className="flex cursor-default items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-400" title="Planned for the next phase">
                    <Icon name={item.icon} className="h-[18px] w-[18px]" />
                    {item.label}
                    <span className="ml-auto rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-slate-400">Soon</span>
                  </span>
                ) : (
                  <NavLink to={item.to} className={navClass}>
                    <Icon name={item.icon} className="h-[18px] w-[18px]" />
                    {item.label}
                    {item.badge && summary && (
                      <span className="ml-auto rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px]">{summary.total}</span>
                    )}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto p-4"><SystemHealth health={health} /></div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:px-6">
          <form onSubmit={goSearch} className="relative max-w-md flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="search" /></span>
            <input
              ref={searchRef}
              value={quick}
              onChange={(e) => setQuick(e.target.value)}
              aria-label="Quick search contacts"
              placeholder="Quick search contacts..."
              className="w-full rounded-md border border-slate-200 bg-canvas py-2 pl-9 pr-14 text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 font-mono text-[10px] text-slate-400">Ctrl K</kbd>
          </form>

          <div className="ml-auto hidden items-center gap-2 rounded-md border border-slate-200 bg-canvas px-3 py-1.5 font-mono text-[11px] text-slate-600 xl:flex">
            <span className={"h-2 w-2 rounded-full " + (live ? "bg-emerald-500" : "bg-red-500")} />
            Express + Mongoose API {live ? "Live" : "Offline"} · React 18 SPA
          </div>

          <button onClick={() => navigate("/contacts?new=1")} className="btn btn-primary ml-auto xl:ml-0">
            <Icon name="plus" /> <span className="hidden sm:inline">New Contact</span>
          </button>

          <div className="hidden items-center gap-3 border-l border-slate-200 pl-4 sm:flex">
            <div className="text-right leading-tight">
              <div className="text-sm font-medium">{user.name}</div>
              <div className="label">{user.role}</div>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-navy-800 text-white"><Icon name="user" /></span>
            <button onClick={logout} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Sign out" title="Sign out"><Icon name="logout" /></button>
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 lg:hidden" aria-label="Main (mobile)">
          {NAV.filter((n) => !n.soon).map((n) => (
            <NavLink key={n.label} to={n.to} className={navClass}>{n.label}</NavLink>
          ))}
        </nav>

        <main className="mx-auto max-w-[1400px] px-4 py-6 lg:px-6">
          <Outlet context={{ summary, refreshSummary, health }} />
        </main>
      </div>
    </div>
  );
}
