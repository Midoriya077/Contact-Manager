import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import Icon from "./Icon";
import { fullName, followUpStatus, SENTIMENT_CLS, SENTIMENTS, timeOf, TONE, TYPE_META } from "../utils";

export default function TimelineItem({ item }) {
  const c = item.contact;
  const meta = TYPE_META[item.type];
  const st = item.followUpDate ? followUpStatus(item.followUpDate, item.followUpDone) : null;

  return (
    <li className="relative pl-12">
      <span className="absolute left-0 top-5 grid h-7 w-7 place-items-center rounded-full border border-slate-200 bg-white text-navy-800">
        <Icon name={meta.icon} className="h-3.5 w-3.5" />
      </span>

      <article className="card p-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar contact={c} variant="light" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Link to={"/contacts?search=" + encodeURIComponent(fullName(c))} className="text-base font-semibold hover:text-blue-700 hover:underline">
                  {fullName(c)}
                </Link>
                {c.company && <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">{c.company}</span>}
              </div>
              <div className="text-xs text-slate-500">{c.designation || "No designation"}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500">{timeOf(item.date)}</span>
            <span className="rounded bg-blue-50 px-2 py-1 font-mono text-[11px] font-medium text-blue-700">{meta.label}</span>
          </div>
        </header>

        <div className="mt-3 rounded-md bg-canvas p-3">
          {item.subject && <div className="mb-1 font-mono text-[11px] font-medium uppercase tracking-wider text-blue-700">{item.subject}</div>}
          <p className="text-sm text-slate-700">{item.note}</p>
        </div>

        {(item.sentiment || st) && (
          <footer className="mt-3 flex flex-wrap items-center gap-2">
            {item.sentiment && (
              <span className={"tag " + SENTIMENT_CLS[item.sentiment]}>Sentiment: {SENTIMENTS.find((s) => s.value === item.sentiment)?.label}</span>
            )}
            {st && <span className={"tag " + TONE[st.tone]}>Follow-up: {st.label}</span>}
          </footer>
        )}
      </article>
    </li>
  );
}
