import { useOutletContext } from "react-router-dom";
import { formatUptime } from "../utils";

const FLOW = [
  ["Browser", "React 18 SPA"],
  ["Axios", "adds the JWT token"],
  ["Express", "helmet, cors, rate limit"],
  ["requireAuth", "verifies token, sets userId"],
  ["Validation", "express-validator"],
  ["Route handler", "asyncHandler"],
  ["Mongoose", "models + indexes"],
  ["MongoDB", "every query filters by userId"],
];

const STACK = [
  ["Frontend", ["React 18 + Vite", "React Router v6 (URL state)", "Tailwind CSS", "TanStack Table", "react-hook-form", "Axios + Papa Parse (CSV preview)"]],
  ["Backend", ["Node.js + Express", "JWT login + bcrypt password hashing", "express-validator + central error handler", "multer + csv-parse (CSV import)", "helmet, rate limiting, morgan", "Cloudinary photo uploads"]],
  ["Database & ops", ["MongoDB (local or Atlas)", "Mongoose models + indexes", "Aggregation pipelines", "Jest + Supertest tests, GitHub Actions CI", "Deploy: Vercel + Render + Atlas"]],
];

const MODELS = [
  ["User", "name, email (unique), passwordHash, role"],
  ["Contact", "userId, firstName, lastName, email, phone, company, designation, tags[], lists[], photoUrl, favourite, isDeleted, lastViewedAt"],
  ["Interaction", "userId, contactId, type (call | email | meeting), subject, note, sentiment, date, followUpDate, followUpDone"],
  ["List", "userId, name (unique per user), description"],
];

const INDEXES = [
  "Contact { userId, email } unique for live contacts with an email (partial index)",
  "Contact { userId, isDeleted, createdAt } default list, newest first",
  "Contact { userId, isDeleted, firstName, lastName } name sort",
  "Contact { userId, isDeleted, tags } tag filter",
  "Contact { userId, lists } list filter",
  "Interaction { contactId, date } history of one contact",
  "Interaction { userId, date } timeline range",
  "Interaction { userId, followUpDone, followUpDate } follow-ups",
  "List { userId, name } unique list names",
];

const ENDPOINTS = [
  ["POST", "/api/auth/register", "Create an account, returns a token"],
  ["POST", "/api/auth/login", "Sign in, returns a token"],
  ["GET", "/api/auth/me", "Current user (restores the session)"],
  ["GET", "/api/contacts", "Paginated list: page, limit, sort, search, tag, company, list, favourite, urgent, trash"],
  ["GET", "/api/contacts/export", "CSV of everything matching the current filters"],
  ["POST", "/api/contacts/import", "Bulk CSV upload with a row-by-row error report"],
  ["GET", "/api/contacts/tags", "Distinct tags"],
  ["GET", "/api/contacts/companies", "Distinct companies"],
  ["GET", "/api/contacts/company-stats", "Contacts per company"],
  ["GET", "/api/contacts/recent", "Recently viewed"],
  ["PATCH", "/api/contacts/bulk", "Trash, restore or favourite many contacts"],
  ["POST", "/api/contacts", "Create (409 on duplicate email or phone)"],
  ["GET", "/api/contacts/:id", "One contact, records a view"],
  ["PUT", "/api/contacts/:id", "Update"],
  ["DELETE", "/api/contacts/:id", "Soft delete"],
  ["PATCH", "/api/contacts/:id/restore", "Restore from trash"],
  ["PATCH", "/api/contacts/:id/favourite", "Toggle favourite"],
  ["GET", "/api/contacts/:id/interactions", "Interaction history"],
  ["POST", "/api/contacts/:id/interactions", "Log an interaction"],
  ["GET", "/api/lists", "Lists with contact counts"],
  ["POST", "/api/lists", "Create a list"],
  ["PUT", "/api/lists/:id", "Rename or edit a list"],
  ["DELETE", "/api/lists/:id", "Delete a list (contacts are kept)"],
  ["PATCH", "/api/lists/:id/contacts", "Add or remove contacts from a list"],
  ["GET", "/api/interactions", "Timeline: from, to, type, sentiment, search"],
  ["GET", "/api/interactions/summary", "Timeline stat cards (aggregation)"],
  ["GET", "/api/interactions/followups", "Pending follow-ups"],
  ["PATCH", "/api/interactions/:id/done", "Mark follow-up done or undone"],
  ["PATCH", "/api/interactions/:id/snooze", "Push a follow-up later"],
  ["GET", "/api/uploads/status", "Is photo upload configured?"],
  ["POST", "/api/uploads/photo", "Upload a contact photo to Cloudinary"],
  ["GET", "/api/dashboard/summary", "Contact counts (aggregation)"],
  ["GET", "/api/health", "Uptime and database latency (public)"],
];

const METHOD_CLS = {
  GET: "bg-emerald-50 text-emerald-700",
  POST: "bg-blue-50 text-blue-700",
  PUT: "bg-amber-50 text-amber-700",
  PATCH: "bg-violet-50 text-violet-700",
  DELETE: "bg-red-50 text-red-700",
};

export default function ArchitecturePage() {
  const { health } = useOutletContext();
  const ok = health?.status === "ok";

  return (
    <div className="grid gap-6">
      <div>
        <div className="label"><span className="text-blue-700">System</span> • How it is built</div>
        <h1 className="mt-1 text-[32px] font-semibold leading-tight tracking-tight">Architecture & API</h1>
        <p className="mt-1 text-sm text-slate-600">The stack, data model and endpoints behind this app, plus a live health check of the running server.</p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Live status">
        {[
          ["API status", ok ? "Live" : health ? "Offline" : "Checking", ok ? "text-emerald-600" : "text-red-600"],
          ["Server uptime", health?.uptimeSeconds != null ? formatUptime(health.uptimeSeconds) : "-", ""],
          ["Database", health?.db === "connected" ? "Connected" : health ? "Down" : "-", health?.db === "connected" ? "text-emerald-600" : ""],
          ["DB latency", health?.dbLatencyMs != null ? health.dbLatencyMs + " ms" : "-", ""],
        ].map(([k, v, cls]) => (
          <div key={k} className="card p-4">
            <div className="label">{k}</div>
            <div className={"mt-2 text-3xl font-semibold tracking-tight " + cls}>{v}</div>
          </div>
        ))}
      </section>

      <section className="card p-5">
        <h2 className="label mb-4">Request flow</h2>
        <ol className="flex flex-wrap items-stretch gap-2">
          {FLOW.map(([name, sub], i) => (
            <li key={name} className="flex items-center gap-2">
              <div className="rounded-md border border-slate-200 bg-canvas px-3 py-2">
                <div className="text-sm font-semibold">{name}</div>
                <div className="font-mono text-[11px] text-slate-500">{sub}</div>
              </div>
              {i < FLOW.length - 1 && <span className="text-slate-300" aria-hidden="true">→</span>}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-slate-500">Errors thrown anywhere in this chain reach one central error handler, which replies with clean JSON ({"{ message }"}) and the right status code.</p>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {STACK.map(([title, list]) => (
          <div key={title} className="card p-5">
            <h2 className="label mb-3">{title}</h2>
            <ul className="grid gap-1.5 text-sm">
              {list.map((x) => <li key={x} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-blue-600" />{x}</li>)}
            </ul>
          </div>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="label mb-3">Data models</h2>
          <div className="grid gap-3">
            {MODELS.map(([name, fields]) => (
              <div key={name}>
                <div className="text-sm font-semibold">{name}</div>
                <p className="font-mono text-[11px] leading-5 text-slate-500">{fields}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="label mb-3">Indexes</h2>
          <ul className="grid gap-1.5 font-mono text-[11px] leading-5 text-slate-600">
            {INDEXES.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>
      </section>

      <section className="card overflow-hidden">
        <h2 className="label border-b border-slate-200 bg-slate-100 px-5 py-3">API endpoints</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <tbody>
              {ENDPOINTS.map(([method, path, purpose]) => (
                <tr key={method + path} className="border-t border-slate-100 first:border-t-0">
                  <td className="w-24 px-5 py-2"><span className={"rounded px-2 py-0.5 font-mono text-[11px] font-semibold " + METHOD_CLS[method]}>{method}</span></td>
                  <td className="px-2 py-2 font-mono text-xs">{path}</td>
                  <td className="px-5 py-2 text-slate-600">{purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
