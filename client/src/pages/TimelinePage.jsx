import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { api } from "../api";
import { csvCell, dayWord, downloadText, fullName, SENTIMENTS, timeOf, toDayInput, TYPE_META } from "../utils";
import { useToast } from "../components/Toast";
import Icon from "../components/Icon";
import TimelineStats from "../components/TimelineStats";
import TimelineItem from "../components/TimelineItem";
import FollowUpsPanel from "../components/FollowUpsPanel";
import LogInteractionModal from "../components/LogInteractionModal";

const TYPE_CHIPS = [["", "All interactions"], ["call", "Call"], ["email", "Email"], ["meeting", "Meeting"]];

function groupByDay(items) {
  const groups = [];
  const byKey = new Map();
  items.forEach((i) => {
    const d = new Date(i.date);
    const key = d.toDateString();
    if (!byKey.has(key)) {
      const g = { key, date: d, items: [] };
      byKey.set(key, g);
      groups.push(g);
    }
    byKey.get(key).items.push(i);
  });
  return groups;
}

export default function TimelinePage() {
  const { summary: contactSummary, refreshSummary } = useOutletContext();
  const toast = useToast();

  const [from, setFrom] = useState(() => { const d = new Date(); d.setDate(d.getDate() - 6); return toDayInput(d); });
  const [to, setTo] = useState(() => toDayInput(new Date()));
  const [type, setType] = useState("");
  const [sentiment, setSentiment] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [followups, setFollowups] = useState([]);
  const [showLog, setShowLog] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(new Date());

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.timeline({ from, to, type, sentiment, search, limit: 150 });
      setItems(res.items);
      setUpdatedAt(new Date());
    } catch (e) { toast(e.message, true); }
    finally { setLoading(false); }
  }, [from, to, type, sentiment, search, toast]);

  const loadSide = useCallback(async () => {
    try {
      const [s, f] = await Promise.all([api.timelineSummary(), api.followups()]);
      setStats(s); setFollowups(f);
    } catch (e) { toast(e.message, true); }
  }, [toast]);

  useEffect(() => { loadItems(); }, [loadItems]);
  useEffect(() => { loadSide(); }, [loadSide]);

  const reloadAll = () => { loadItems(); loadSide(); refreshSummary(); };

  const toggleFollowUp = async (id) => {
    try { await api.toggleFollowUp(id); toast("Follow-up marked done"); reloadAll(); } catch (e) { toast(e.message, true); }
  };
  const snooze = async (id) => {
    try { await api.snooze(id, 1); toast("Snoozed by 1 day"); reloadAll(); } catch (e) { toast(e.message, true); }
  };

  const groups = useMemo(() => groupByDay(items), [items]);
  const contactCount = useMemo(() => new Set(items.map((i) => i.contact._id)).size, [items]);

  const exportLog = () => {
    const head = ["Date", "Time", "Contact", "Company", "Type", "Subject", "Note", "Sentiment", "Follow-up date", "Follow-up done"];
    const rows = items.map((i) => [
      new Date(i.date).toISOString().slice(0, 10), timeOf(i.date), fullName(i.contact), i.contact.company,
      TYPE_META[i.type].label, i.subject, i.note, i.sentiment,
      i.followUpDate ? new Date(i.followUpDate).toISOString().slice(0, 10) : "", i.followUpDate ? (i.followUpDone ? "yes" : "no") : "",
    ]);
    downloadText([head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n"), "interaction-log-" + from + "-to-" + to + ".csv");
    toast("Log exported (" + items.length + " rows)");
  };

  const cadence = !stats ? null : {
    title: stats.weekChangePct == null ? "Building your cadence" : stats.weekChangePct >= 0 ? "Momentum is building" : "Activity has slowed",
    text:
      stats.week + " interactions in the last 7 days" +
      (stats.weekChangePct == null ? "." : ", " + Math.abs(stats.weekChangePct) + "% " + (stats.weekChangePct >= 0 ? "more" : "fewer") + " than the week before.") +
      (stats.pending.overdue > 0 ? " " + stats.pending.overdue + " follow-up" + (stats.pending.overdue === 1 ? " is" : "s are") + " overdue." : ""),
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label flex items-center gap-2"><span className="text-blue-700">Activity ledger</span> • Interaction log</div>
          <h1 className="mt-1 text-[32px] font-semibold leading-tight tracking-tight">Interaction Timeline</h1>
          <p className="mt-1 text-sm text-slate-600">
            <strong>{items.length} interactions</strong> in this range across <strong>{contactCount} contacts</strong>.
            <span className="font-mono text-xs text-slate-500"> Updated {timeOf(updatedAt)}.</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={exportLog} className="btn" disabled={items.length === 0}><Icon name="download" /> Export log CSV</button>
          <div className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm">
            <Icon name="calendar" className="h-4 w-4 text-slate-500" />
            <input type="date" aria-label="From date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} className="bg-transparent font-mono text-xs focus:outline-none" />
            <span className="text-slate-400">to</span>
            <input type="date" aria-label="To date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} className="bg-transparent font-mono text-xs focus:outline-none" />
          </div>
          <button onClick={() => setShowLog(true)} className="btn btn-primary"><Icon name="plus" /> Log interaction</button>
        </div>
      </div>

      <TimelineStats summary={stats} totalContacts={contactSummary?.total} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <div className="card mb-6 flex flex-wrap items-center gap-2 p-3">
            <div className="relative min-w-[200px] flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="search" /></span>
              <input className="input pl-9" aria-label="Search notes" placeholder="Search notes (e.g. pricing, demo)" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
            </div>
            {TYPE_CHIPS.map(([value, label]) => (
              <button key={value} aria-pressed={type === value} onClick={() => setType(value)} className={"chip " + (type === value ? "chip-on" : "")}>{label}</button>
            ))}
            <select aria-label="Filter by sentiment" value={sentiment} onChange={(e) => setSentiment(e.target.value)} className="input w-auto">
              <option value="">Any sentiment</option>
              {SENTIMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>

          {loading && items.length === 0 && <div className="card h-40 animate-pulse" />}

          {!loading && items.length === 0 && (
            <div className="card px-6 py-16 text-center text-slate-500">
              No interactions in this range. Widen the dates, clear the filters, or log a new interaction.
            </div>
          )}

          <div className={loading && items.length > 0 ? "opacity-60 transition-opacity" : ""}>
            {groups.map((g) => {
              const word = dayWord(g.date);
              const badge = word === "Today" ? "TD" : word === "Yesterday" ? "YD" : word.slice(0, 2).toUpperCase();
              return (
                <section key={g.key} className="mb-8" aria-label={word}>
                  <div className="mb-4 flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-md bg-navy-800 font-mono text-[11px] font-semibold text-white">{badge}</span>
                    <h2 className="text-xl font-semibold tracking-tight">{word}</h2>
                    <span className="font-mono text-xs text-slate-500">
                      · {g.date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} ({g.date.toLocaleDateString(undefined, { weekday: "long" })})
                    </span>
                  </div>
                  <div className="relative">
                    <div className="absolute bottom-2 left-[13px] top-2 w-px bg-slate-200" aria-hidden="true" />
                    <ol className="grid gap-4">
                      {g.items.map((i) => <TimelineItem key={i._id} item={i} />)}
                    </ol>
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 xl:sticky xl:top-20">
          <FollowUpsPanel items={followups} onToggle={toggleFollowUp} onSnooze={snooze} onAdd={() => setShowLog(true)} />

          {cadence && (
            <section className="rounded-lg bg-navy-800 p-5 text-white">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-blue-200">Weekly cadence</span>
                <Icon name="trending-up" className="h-4 w-4 text-blue-200" />
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">{cadence.title}</h2>
              <p className="mt-2 text-sm text-blue-100">{cadence.text}</p>
              <Link to="/contacts?urgent=true" className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-white hover:underline">
                Review urgent contacts <Icon name="arrow-right" className="h-3.5 w-3.5" />
              </Link>
            </section>
          )}
        </div>
      </div>

      {showLog && (
        <LogInteractionModal
          onClose={() => setShowLog(false)}
          onSaved={(contact) => { setShowLog(false); toast("Interaction logged for " + fullName(contact)); reloadAll(); }}
        />
      )}
    </div>
  );
}
