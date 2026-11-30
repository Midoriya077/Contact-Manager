import { useEffect } from "react";
import Avatar from "./Avatar";
import Icon from "./Icon";
import InteractionForm from "./InteractionForm";
import { fullName, followUpStatus, formatWhen, longDate, SENTIMENT_CLS, SENTIMENTS, tagClass, titleOf, TONE, TYPE_META } from "../utils";

const sentimentLabel = (v) => SENTIMENTS.find((s) => s.value === v)?.label;

function Row({ label, children }) {
  return (
    <div>
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className="break-words text-sm font-medium">{children || <span className="text-slate-300">-</span>}</div>
    </div>
  );
}

export default function ContactDrawer({ contact, interactions, lists = [], onAdd, onToggle, onEdit, onClose }) {
  const memberOf = (contact.lists || []).map((id) => lists.find((l) => l._id === id)).filter(Boolean);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-20 animate-fade-in bg-navy-950/40 motion-reduce:animate-none" onClick={onClose}>
      <aside
        role="dialog"
        aria-label={"Details for " + fullName(contact)}
        className="absolute inset-y-0 right-0 w-full max-w-lg animate-slide-in overflow-y-auto bg-canvas shadow-2xl motion-reduce:animate-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-slate-200 bg-white p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-4">
              <Avatar contact={contact} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-semibold tracking-tight">{fullName(contact)}</h2>
                  {contact.favourite && <span className="tag bg-amber-50 text-amber-700 ring-amber-200">★ Favourite</span>}
                </div>
                <p className="text-sm text-slate-600">{[contact.company, contact.designation].filter(Boolean).join(" · ") || "No company details"}</p>
              </div>
            </div>
            <button onClick={onClose} className="rounded-md p-1 text-slate-500 hover:bg-slate-100" aria-label="Close details"><Icon name="x" className="h-5 w-5" /></button>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <a href={contact.email ? "mailto:" + contact.email : undefined} aria-disabled={!contact.email} className={"btn font-mono text-xs " + (contact.email ? "" : "pointer-events-none opacity-40")}>
              <Icon name="mail" className="h-3.5 w-3.5" /> Send Email
            </a>
            <a href={contact.phone ? "tel:" + contact.phone : undefined} aria-disabled={!contact.phone} className={"btn font-mono text-xs " + (contact.phone ? "" : "pointer-events-none opacity-40")}>
              <Icon name="phone" className="h-3.5 w-3.5" /> Call
            </a>
            <button onClick={() => onEdit(contact)} className="btn font-mono text-xs"><Icon name="edit" className="h-3.5 w-3.5" /> Edit</button>
          </div>
        </div>

        <div className="grid gap-5 p-6">
          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="label">Contact record</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-blue-700">Added {longDate(contact.createdAt)}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              <Row label="Company">{contact.company}</Row>
              <Row label="Designation">{contact.designation}</Row>
              <Row label="Email">{contact.email}</Row>
              <Row label="Phone">{contact.phone}</Row>
              <Row label="Tags">
                {contact.tags.length > 0 && (
                  <span className="flex flex-wrap gap-1">{contact.tags.map((t) => <span key={t} className={"tag " + tagClass(t)}>{t}</span>)}</span>
                )}
              </Row>
              <Row label="Lists">
                {memberOf.length > 0 && (
                  <span className="flex flex-wrap gap-1">{memberOf.map((l) => <span key={l._id} className="tag bg-indigo-50 text-indigo-700 ring-indigo-200">{l.name}</span>)}</span>
                )}
              </Row>
              <Row label="Record ID"><span className="font-mono text-xs">ct_{contact._id.slice(-6)}</span></Row>
            </div>
          </section>

          <section className="card p-4">
            <h3 className="mb-3 flex items-center gap-2 text-base font-semibold"><Icon name="note" className="h-4 w-4 text-blue-700" /> Add Interaction Note</h3>
            <InteractionForm onSubmit={(values) => onAdd(contact._id, values)} />
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <span className="label">Historical log</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-blue-700">{interactions.length} events</span>
            </div>
            <ul className="grid gap-2">
              {interactions.length === 0 && <li className="card px-4 py-6 text-center text-sm text-slate-500">No interactions yet. Log the first call, email or meeting above.</li>}
              {interactions.map((n) => {
                const st = n.followUpDate ? followUpStatus(n.followUpDate, n.followUpDone) : null;
                return (
                  <li key={n._id} className="card p-3">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded bg-blue-50 text-blue-700"><Icon name={TYPE_META[n.type].icon} className="h-3.5 w-3.5" /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-semibold">{n.subject || TYPE_META[n.type].label}</div>
                          <div className="shrink-0 font-mono text-[11px] text-slate-500">{formatWhen(n.date)}</div>
                        </div>
                        <p className="mt-0.5 text-sm text-slate-600">{n.note}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {n.sentiment && <span className={"tag " + SENTIMENT_CLS[n.sentiment]}>{sentimentLabel(n.sentiment)}</span>}
                          {st && (
                            <>
                              <span className={"tag " + TONE[st.tone]}>{st.label}</span>
                              <button onClick={() => onToggle(n._id)} className="btn btn-sm">{n.followUpDone ? "Undo" : "Mark done"}</button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
