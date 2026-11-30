import Icon from "./Icon";

function Donut({ parts }) {
  let offset = 0;
  return (
    <svg viewBox="0 0 36 36" className="h-16 w-16 shrink-0 -rotate-90" role="img" aria-label="Interaction type distribution">
      <circle cx="18" cy="18" r="15.9155" fill="none" strokeWidth="4" className="stroke-slate-100" />
      {parts.map((p) => {
        const el = (
          <circle
            key={p.key}
            cx="18" cy="18" r="15.9155" fill="none" strokeWidth="4"
            strokeDasharray={p.pct + " " + (100 - p.pct)}
            strokeDashoffset={-offset}
            className={p.stroke}
          />
        );
        offset += p.pct;
        return el;
      })}
    </svg>
  );
}

function Card({ title, icon, children }) {
  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="label">{title}</span>
        <span className="grid h-7 w-7 place-items-center rounded bg-blue-50 text-blue-700"><Icon name={icon} className="h-3.5 w-3.5" /></span>
      </div>
      {children}
    </div>
  );
}

const Delta = ({ value, suffix }) =>
  value == null ? null : (
    <span className={"rounded px-1.5 py-0.5 font-mono text-[10px] " + (value >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")}>
      {value >= 0 ? "+" : ""}{value}% {suffix}
    </span>
  );

export default function TimelineStats({ summary, totalContacts }) {
  if (!summary) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="card h-32 animate-pulse" />)}</div>;

  const { byType } = summary;
  const total = byType.call + byType.meeting + byType.email;
  const share = (n) => (total ? Math.round((n / total) * 100) : 0);
  const mix = [
    { key: "meeting", label: "Meetings", pct: share(byType.meeting), stroke: "stroke-navy-800", dot: "bg-navy-800" },
    { key: "call", label: "Calls", pct: share(byType.call), stroke: "stroke-blue-500", dot: "bg-blue-500" },
    { key: "email", label: "Email", pct: share(byType.email), stroke: "stroke-blue-200", dot: "bg-blue-200" },
  ];
  const prevMax = Math.max(summary.last30, 1);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card title="30-day volume" icon="trending-up">
        <div className="flex items-end gap-2">
          <span className="text-4xl font-semibold tracking-tight">{summary.last30}</span>
          <span className="pb-1 text-sm text-slate-500">logs</span>
          <Delta value={summary.changePct} suffix="vs prior 30d" />
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded bg-slate-100">
          <div className="h-full rounded bg-navy-800" style={{ width: Math.min(100, (summary.last30 / prevMax) * 100) + "%" }} />
        </div>
      </Card>

      <Card title="Type mix (30 days)" icon="note">
        <div className="flex items-center gap-4">
          <Donut parts={mix.filter((m) => m.pct > 0)} />
          <ul className="grid gap-1 text-xs">
            {mix.map((m) => (
              <li key={m.key} className="flex items-center gap-2">
                <span className={"h-2 w-2 rounded-sm " + m.dot} />
                <span className="font-semibold">{m.pct}%</span>
                <span className="text-slate-500">{m.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card title="Contacts reached (7 days)" icon="users">
        <div className="flex items-end gap-2">
          <span className="text-4xl font-semibold tracking-tight">{summary.weekContacts}</span>
          <span className="pb-1 text-sm text-slate-500">of {totalContacts ?? "-"} contacts</span>
        </div>
        <div className="mt-3 font-mono text-xs text-slate-500">{summary.week} interactions logged this week</div>
      </Card>

      <Card title="Pending follow-ups" icon="bell">
        <div className="flex items-end gap-2">
          <span className="text-4xl font-semibold tracking-tight">{summary.pending.total}</span>
          <span className="pb-1 text-sm text-slate-500">tasks</span>
          {summary.pending.dueToday > 0 && <span className="rounded bg-red-50 px-1.5 py-0.5 font-mono text-[10px] text-red-700">Due today {summary.pending.dueToday}</span>}
        </div>
        <div className="mt-3 font-mono text-xs text-slate-500">
          {summary.pending.overdue > 0 ? summary.pending.overdue + " overdue" : "Nothing overdue"}
        </div>
      </Card>
    </div>
  );
}
