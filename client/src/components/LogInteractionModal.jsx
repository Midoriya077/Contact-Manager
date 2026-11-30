import { useEffect, useState } from "react";
import { api } from "../api";
import Avatar from "./Avatar";
import Icon from "./Icon";
import InteractionForm from "./InteractionForm";
import { fullName } from "../utils";

// Pick a contact, then log an interaction for them
export default function LogInteractionModal({ onSaved, onClose }) {
  const [contact, setContact] = useState(null);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState([]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // debounced contact search
  useEffect(() => {
    if (contact) return;
    const t = setTimeout(async () => {
      try { setOptions((await api.list({ search, limit: 6, sort: "firstName" })).data); } catch { setOptions([]); }
    }, 250);
    return () => clearTimeout(t);
  }, [search, contact]);

  async function submit(values) {
    await api.addInteraction(contact._id, values);
    onSaved(contact);
  }

  return (
    <div className="fixed inset-0 z-30 grid animate-fade-in place-items-center bg-navy-950/50 p-4 motion-reduce:animate-none" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Log interaction" className="max-h-[95vh] w-full max-w-xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between">
          <div>
            <div className="label">Activity ledger</div>
            <h2 className="text-xl font-semibold tracking-tight">Log interaction</h2>
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-slate-500 hover:bg-slate-100" aria-label="Close"><Icon name="x" className="h-5 w-5" /></button>
        </div>

        {!contact ? (
          <div>
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Who was it with?
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="search" /></span>
                <input autoFocus className="input pl-9" placeholder="Search contacts by name or company" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </label>
            <ul className="mt-2 grid gap-1">
              {options.length === 0 && <li className="px-2 py-4 text-center text-sm text-slate-500">No contacts found.</li>}
              {options.map((c) => (
                <li key={c._id}>
                  <button onClick={() => setContact(c)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-slate-50">
                    <Avatar contact={c} size="sm" />
                    <span>
                      <span className="block text-sm font-semibold">{fullName(c)}</span>
                      <span className="block text-xs text-slate-500">{[c.designation, c.company].filter(Boolean).join(" · ")}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="grid gap-4">
            <div className="flex items-center justify-between rounded-md bg-canvas px-3 py-2">
              <div className="flex items-center gap-3">
                <Avatar contact={contact} size="sm" />
                <div>
                  <div className="text-sm font-semibold">{fullName(contact)}</div>
                  <div className="text-xs text-slate-500">{contact.company}</div>
                </div>
              </div>
              <button onClick={() => setContact(null)} className="btn btn-sm">Change</button>
            </div>
            <InteractionForm onSubmit={submit} submitLabel="Log interaction" />
          </div>
        )}
      </div>
    </div>
  );
}
