import Icon from "./Icon";
import { fullName, followUpStatus, titleOf, TONE, TYPE_META } from "../utils";

export default function FollowUpsPanel({ items, onToggle, onSnooze, onAdd }) {
  const dueSoon = items.filter((i) => followUpStatus(i.followUpDate, false).tone !== "later").length;

  return (
    <section className="card p-4" aria-label="Follow-ups">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <Icon name="clock" className="mt-1 h-4 w-4 text-blue-700" />
          <div>
            <h2 className="text-lg font-semibold leading-tight tracking-tight">Follow-ups</h2>
            <div className="label">Action items & reminders</div>
          </div>
        </div>
        <span className="rounded bg-navy-800 px-2 py-1 font-mono text-[10px] text-white">{dueSoon} due soon</span>
      </div>

      <ul className="grid gap-2">
        {items.length === 0 && <li className="rounded-md bg-canvas px-3 py-6 text-center text-sm text-slate-500">All caught up. No follow-ups pending.</li>}
        {items.map((i) => {
          const st = followUpStatus(i.followUpDate, false);
          return (
            <li key={i._id} className="rounded-md border border-slate-200 p-3">
              <div className="flex items-start gap-2">
                <button
                  onClick={() => onToggle(i._id)}
                  className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border border-slate-400 text-transparent hover:border-emerald-600 hover:text-emerald-600"
                  aria-label={"Mark done: " + titleOf(i)}
                  title="Mark done"
                >
                  <Icon name="check" className="h-3 w-3" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium leading-snug">{titleOf(i)}</span>
                    <span className={"shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ring-1 ring-inset " + TONE[st.tone]}>{st.label}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">To: {fullName(i.contact)}{i.contact.company ? " (" + i.contact.company + ")" : ""}</div>
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    <span>Ref: {TYPE_META[i.type].label}</span>
                    <button onClick={() => onSnooze(i._id)} className="inline-flex items-center gap-1 normal-case tracking-normal text-slate-500 hover:text-slate-900">
                      <Icon name="clock" className="h-3 w-3" /> Snooze +1d
                    </button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <button onClick={onAdd} className="btn mt-3 w-full border-dashed font-mono text-xs"><Icon name="plus" className="h-3.5 w-3.5" /> Add action reminder</button>
    </section>
  );
}
