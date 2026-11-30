import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useForm } from "react-hook-form";
import { api } from "../api";
import { useToast } from "../components/Toast";
import Icon from "../components/Icon";
import ConfirmDialog from "../components/ConfirmDialog";

function ListFormModal({ list, onSave, onCancel }) {
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: list?.name || "", description: list?.description || "" } });

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const submit = handleSubmit(async (v) => {
    setServerError("");
    try { await onSave(v); } catch (err) { setServerError(err.message); }
  });

  return (
    <div className="fixed inset-0 z-30 grid animate-fade-in place-items-center bg-navy-950/50 p-4 motion-reduce:animate-none" onClick={onCancel}>
      <form role="dialog" aria-modal="true" aria-label={list ? "Edit list" : "New list"} onSubmit={submit} noValidate onClick={(e) => e.stopPropagation()} className="grid w-full max-w-md gap-4 rounded-lg bg-white p-6 shadow-xl">
        <div>
          <div className="label">{list ? "Edit list" : "New list"}</div>
          <h2 className="text-xl font-semibold tracking-tight">{list ? "Edit list" : "Create a list"}</h2>
        </div>
        {serverError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Name *
          <input autoFocus className="input" placeholder="e.g. Hot leads" maxLength={60} {...register("name", { validate: (v) => v.trim() !== "" || "List name is required" })} />
          {errors.name && <span className="text-xs font-normal text-red-600">{errors.name.message}</span>}
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Description (optional)
          <textarea rows="2" className="input" maxLength={200} {...register("description")} />
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="btn btn-primary">{isSubmitting ? "Saving..." : "Save list"}</button>
        </div>
      </form>
    </div>
  );
}

export default function GroupsPage() {
  const { refreshSummary } = useOutletContext();
  const toast = useToast();
  const [lists, setLists] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null = closed, {} = new list, list = edit
  const [toDelete, setToDelete] = useState(null);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    try {
      const [l, c] = await Promise.all([api.lists(), api.companyStats()]);
      setLists(l); setCompanies(c);
    } catch (e) { toast(e.message, true); }
    finally { setLoading(false); }
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  async function save(values) { // errors go back to the form
    if (editing?._id) { await api.updateList(editing._id, values); toast("List updated"); }
    else { await api.createList(values); toast("List created"); }
    setEditing(null);
    load();
  }

  async function confirmDelete() {
    const l = toDelete;
    setToDelete(null);
    try { await api.deleteList(l._id); toast("List deleted. Its contacts were kept."); load(); refreshSummary(); }
    catch (e) { toast(e.message, true); }
  }

  const shownCompanies = useMemo(
    () => companies.filter((c) => c.company.toLowerCase().includes(filter.trim().toLowerCase())),
    [companies, filter]
  );

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label"><span className="text-blue-700">Organise</span> • Companies & groups</div>
          <h1 className="mt-1 text-[32px] font-semibold leading-tight tracking-tight">Companies & Groups</h1>
          <p className="mt-1 text-sm text-slate-600">Group contacts into your own lists, or browse everyone by company.</p>
        </div>
        <button onClick={() => setEditing({})} className="btn btn-primary"><Icon name="plus" /> New list</button>
      </div>

      <section aria-label="Lists">
        <h2 className="label mb-3">Your lists</h2>
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="card h-32 animate-pulse" />)}</div>
        ) : lists.length === 0 ? (
          <div className="card border-dashed px-6 py-12 text-center text-slate-500">
            <p>No lists yet. Create one, then open Contacts, select people and choose "Add to list".</p>
            <button onClick={() => setEditing({})} className="btn btn-primary mt-4"><Icon name="plus" /> Create your first list</button>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {lists.map((l) => (
              <li key={l._id} className="card flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold tracking-tight">{l.name}</h3>
                  <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs text-blue-700">{l.count} {l.count === 1 ? "contact" : "contacts"}</span>
                </div>
                <p className="mt-1 min-h-[2.5rem] text-sm text-slate-500">{l.description || "No description"}</p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Link to={"/contacts?list=" + l._id} className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline">
                    View contacts <Icon name="arrow-right" className="h-3.5 w-3.5" />
                  </Link>
                  <div className="flex">
                    <button onClick={() => setEditing(l)} className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900" aria-label={"Edit " + l.name}><Icon name="edit" /></button>
                    <button onClick={() => setToDelete(l)} className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={"Delete " + l.name}><Icon name="trash" /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Companies" className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-100 px-5 py-3">
          <h2 className="label">Companies ({companies.length})</h2>
          <div className="relative w-full max-w-xs">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="search" /></span>
            <input className="input bg-white pl-9" placeholder="Filter companies" aria-label="Filter companies" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {!loading && shownCompanies.length === 0 && (
              <tr><td className="px-5 py-10 text-center text-slate-500">{companies.length === 0 ? "No companies yet. Add a company when you create a contact." : "No company matches your filter."}</td></tr>
            )}
            {shownCompanies.map((c) => (
              <tr key={c.company} className="border-t border-slate-100 first:border-t-0 hover:bg-slate-50">
                <td className="px-5 py-3 font-medium">{c.company}</td>
                <td className="px-5 py-3 font-mono text-xs text-slate-500">{c.count} {c.count === 1 ? "contact" : "contacts"}</td>
                <td className="px-5 py-3 text-right">
                  <Link to={"/contacts?company=" + encodeURIComponent(c.company)} className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:underline">
                    View <Icon name="arrow-right" className="h-3.5 w-3.5" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {editing && <ListFormModal list={editing._id ? editing : null} onSave={save} onCancel={() => setEditing(null)} />}
      {toDelete && (
        <ConfirmDialog
          title={"Delete the list \"" + toDelete.name + "\"?"}
          message="The contacts stay in your address book. Only the list is removed."
          confirmLabel="Delete list"
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
