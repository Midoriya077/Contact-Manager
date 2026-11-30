import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { downloadBlob, fullName } from "../utils";
import { useToast } from "../components/Toast";
import Icon from "../components/Icon";
import ContactTable from "../components/ContactTable";
import ContactForm from "../components/ContactForm";
import ContactDrawer from "../components/ContactDrawer";
import ConfirmDialog from "../components/ConfirmDialog";

const SORTS = [
  ["-createdAt", "Newest first"],
  ["createdAt", "Oldest first"],
  ["firstName", "Name A-Z"],
  ["-firstName", "Name Z-A"],
  ["company", "Company A-Z"],
  ["-updatedAt", "Recently updated"],
];

function Pill({ label, value, tone }) {
  const tones = {
    slate: "bg-white text-slate-700 border-slate-200",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    red: "bg-red-50 text-red-700 border-red-100",
  };
  return (
    <span className={"rounded-md border px-3 py-1.5 font-mono text-xs " + tones[tone]}>
      {label}: <strong className="font-semibold">{value ?? "-"}</strong>
    </span>
  );
}

export default function ContactsPage() {
  const { summary, refreshSummary } = useOutletContext();
  const toast = useToast();

  // The list state (page, sort, search, filters) lives in the URL, e.g.
  // /contacts?page=2&sort=firstName&search=aarav&tag=tech -> refresh, back and shared links all work
  const [params, setParams] = useSearchParams();
  const queryKey = params.toString();
  const query = useMemo(() => {
    const p = new URLSearchParams(queryKey);
    return {
      page: Number(p.get("page")) || 1,
      limit: Number(p.get("limit")) || 10,
      sort: p.get("sort") || "-createdAt",
      search: p.get("search") || "",
      tag: p.get("tag") || "",
      company: p.get("company") || "",
      favourite: p.get("favourite") === "true",
      urgent: p.get("urgent") === "true",
      trash: p.get("trash") === "true",
    };
  }, [queryKey]);

  const updateQuery = useCallback((changes) => {
    setParams((prev) => {
      const sp = new URLSearchParams(prev);
      Object.entries(changes).forEach(([k, v]) => {
        const isDefault =
          v === "" || v === false || v == null ||
          (k === "page" && v === 1) || (k === "limit" && v === 10) || (k === "sort" && v === "-createdAt");
        if (isDefault) sp.delete(k); else sp.set(k, String(v));
      });
      return sp;
    }, { replace: true });
  }, [setParams]);

  const [tags, setTags] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [recent, setRecent] = useState([]);
  const [result, setResult] = useState({ data: [], total: 0, page: 1, pages: 1, queryMs: null });
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(query.search);
  const [rowSelection, setRowSelection] = useState({});
  const [editing, setEditing] = useState(null);     // null = closed, {} = new, contact = edit
  const [selected, setSelected] = useState(null);   // contact open in the drawer
  const [interactions, setInteractions] = useState([]);
  const [toDelete, setToDelete] = useState(null);   // contact waiting for delete confirmation

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.list(query);
      if (res.data.length === 0 && query.page > 1) { updateQuery({ page: query.page - 1 }); return; } // page emptied
      setResult(res);
    } catch (e) { toast(e.message, true); }
    finally { setLoading(false); }
  }, [query, updateQuery, toast]);

  const loadSide = useCallback(async () => {
    try {
      const [t, c, r] = await Promise.all([api.tags(), api.companies(), api.recent()]);
      setTags(t); setCompanies(c); setRecent(r);
    } catch (e) { toast(e.message, true); }
  }, [toast]);

  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { loadSide(); }, [loadSide]);
  useEffect(() => { setRowSelection({}); }, [queryKey]); // selection never carries over to another page or filter

  // "New Contact" in the top bar links here with ?new=1
  useEffect(() => {
    if (params.get("new") === "1") { setEditing({}); updateQuery({ new: "" }); }
  }, [params, updateQuery]);

  // debounce: wait 300ms after typing stops before asking the server
  const pushed = useRef(query.search);
  useEffect(() => {
    if (searchInput === pushed.current) return;
    const t = setTimeout(() => { pushed.current = searchInput; updateQuery({ search: searchInput, page: 1 }); }, 300);
    return () => clearTimeout(t);
  }, [searchInput, updateQuery]);
  // the top bar quick search changes the URL from outside: mirror it into the input
  useEffect(() => {
    if (query.search !== pushed.current) { pushed.current = query.search; setSearchInput(query.search); }
  }, [query.search]);

  const refresh = () => { loadList(); loadSide(); refreshSummary(); };

  // wraps an action so a failed request shows a message instead of crashing
  const safe = (fn) => async (...args) => {
    try { await fn(...args); } catch (e) { toast(e.message, true); }
  };

  async function save(data) { // errors are thrown to the form so it can show them
    if (editing?._id) {
      const updated = await api.update(editing._id, data);
      if (selected?._id === updated._id) setSelected(updated);
      toast("Contact updated");
    } else {
      await api.create(data);
      toast("Contact added");
    }
    setEditing(null);
    refresh();
  }

  const confirmDelete = safe(async () => {
    const c = toDelete;
    setToDelete(null);
    await api.remove(c._id);
    if (selected?._id === c._id) setSelected(null);
    toast("Moved to trash");
    refresh();
  });

  const restore = safe(async (c) => { await api.restore(c._id); toast("Contact restored"); refresh(); });
  const favourite = safe(async (c) => { await api.toggleFavourite(c._id); refresh(); });

  const openContact = safe(async (c) => {
    const [full, list] = await Promise.all([api.get(c._id), api.interactions(c._id)]);
    setSelected(full);
    setInteractions(list);
    loadSide(); // updates "recently viewed"
  });

  async function addInteraction(id, data) { // errors go to the drawer form
    await api.addInteraction(id, data);
    setInteractions(await api.interactions(id));
    toast("Interaction saved");
    refresh();
  }

  const toggleFollowUp = safe(async (interactionId) => {
    await api.toggleFollowUp(interactionId);
    setInteractions(await api.interactions(selected._id));
    refresh();
  });

  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id]);
  const bulk = safe(async (action) => {
    const res = await api.bulk(selectedIds, action);
    toast(res.modified + " contact" + (res.modified === 1 ? "" : "s") + " updated");
    setRowSelection({});
    refresh();
  });

  const exportCsv = safe(async () => {
    const { page, limit, ...filters } = query; // export everything that matches, not just this page
    const blob = await api.exportContacts(filters);
    downloadBlob(blob, "contacts-" + new Date().toISOString().slice(0, 10) + ".csv");
    toast("Export ready");
  });

  const clearAll = () => { setSearchInput(""); setParams({}, { replace: true }); };

  const activeFilters = [
    query.search && { key: "search", label: 'Query: "' + query.search + '"', clear: { search: "" } },
    query.company && { key: "company", label: "Company: " + query.company, clear: { company: "" } },
    query.tag && { key: "tag", label: "Tag: " + query.tag, clear: { tag: "" } },
    query.favourite && { key: "favourite", label: "Favourites only", clear: { favourite: false } },
    query.urgent && { key: "urgent", label: "Urgent: follow-up within 48h", clear: { urgent: false } },
    query.trash && { key: "trash", label: "Trash", clear: { trash: false } },
  ].filter(Boolean);

  return (
    <div className="grid gap-5">
      {/* heading */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-blue-600" /> Directory / Master registry</div>
          <h1 className="mt-1 text-[32px] font-semibold leading-tight tracking-tight">Contacts Directory</h1>
          <p className="mt-1 font-mono text-xs text-slate-500">
            {summary ? summary.total + " contacts across " + summary.companies + " companies" : "Loading..."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill label="Active" value={summary?.total} tone="slate" />
          <Pill label="New (7d)" value={summary ? "+" + summary.addedLast7Days : null} tone="blue" />
          <Pill label="Follow-up due" value={summary?.followUpsDue} tone="red" />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button onClick={exportCsv} className="btn"><Icon name="download" /> Export CSV</button>
        <button onClick={() => setEditing({})} className="btn btn-primary"><Icon name="user-plus" /> Add Contact</button>
      </div>

      {/* filters */}
      <section className="card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="search" /></span>
            <input
              aria-label="Search contacts"
              placeholder="Search name, email, phone or company"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="input pl-9 pr-9"
            />
            {searchInput && (
              <button onClick={() => setSearchInput("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700" aria-label="Clear search">
                <Icon name="x" className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <select aria-label="Filter by company" value={query.company} onChange={(e) => updateQuery({ company: e.target.value, page: 1 })} className="input w-auto">
            <option value="">All companies</option>
            {companies.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select aria-label="Filter by tag" value={query.tag} onChange={(e) => updateQuery({ tag: e.target.value, page: 1 })} className="input w-auto">
            <option value="">All tags</option>
            {tags.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>

          <button aria-pressed={query.favourite} onClick={() => updateQuery({ favourite: !query.favourite, page: 1 })} className={"chip " + (query.favourite ? "chip-on" : "")}>
            <Icon name="star" filled={query.favourite} /> Favourites
          </button>
          <button aria-pressed={query.urgent} onClick={() => updateQuery({ urgent: !query.urgent, page: 1 })} className={"chip " + (query.urgent ? "chip-on" : "")}>
            <Icon name="clock" /> Urgent (within 48h)
          </button>
          <button aria-pressed={query.trash} onClick={() => updateQuery({ trash: !query.trash, page: 1 })} className={"chip " + (query.trash ? "chip-on" : "")}>
            <Icon name="trash" /> Trash
          </button>

          <label className="flex items-center gap-2 text-sm text-slate-500">
            Sort
            <select value={query.sort} onChange={(e) => updateQuery({ sort: e.target.value, page: 1 })} className="input w-auto">
              {!SORTS.some(([v]) => v === query.sort) && <option value={query.sort}>Custom ({query.sort})</option>}
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>

        {activeFilters.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500">
            <span className="uppercase tracking-wider">Active filters:</span>
            {activeFilters.map((f) => (
              <span key={f.key} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-50 px-2 py-1 text-slate-700">
                {f.label}
                <button onClick={() => { if (f.key === "search") setSearchInput(""); updateQuery({ ...f.clear, page: 1 }); }} aria-label={"Remove filter " + f.label} className="text-slate-400 hover:text-slate-800">
                  <Icon name="x" className="h-3 w-3" />
                </button>
              </span>
            ))}
            <button onClick={clearAll} className="text-blue-700 hover:underline">Clear all</button>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
          <span>Results: {result.data.length} of {result.total} (page {result.page} of {result.pages})</span>
          {result.queryMs != null && <span className="text-blue-700">· {result.queryMs}ms database response</span>}
        </div>

        {recent.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="label">Recently viewed</span>
            {recent.map((r) => (
              <button key={r._id} onClick={() => openContact(r)} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium hover:border-blue-500 hover:text-blue-700">
                {fullName(r)}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* bulk actions */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-navy-800 px-4 py-3 text-sm text-white" role="region" aria-label="Bulk actions">
          <span className="font-mono text-xs">{selectedIds.length} selected</span>
          {query.trash ? (
            <button onClick={() => bulk("restore")} className="btn btn-sm border-white/30 bg-white/10 text-white hover:bg-white/20"><Icon name="restore" className="h-3.5 w-3.5" /> Restore</button>
          ) : (
            <>
              <button onClick={() => bulk("favourite")} className="btn btn-sm border-white/30 bg-white/10 text-white hover:bg-white/20"><Icon name="star" className="h-3.5 w-3.5" /> Favourite</button>
              <button onClick={() => bulk("trash")} className="btn btn-sm border-white/30 bg-white/10 text-white hover:bg-white/20"><Icon name="trash" className="h-3.5 w-3.5" /> Move to trash</button>
            </>
          )}
          <button onClick={() => setRowSelection({})} className="ml-auto text-xs text-white/70 hover:text-white">Clear selection</button>
        </div>
      )}

      <ContactTable
        result={result}
        query={query}
        loading={loading}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        onSort={(id, desc) => updateQuery({ sort: (desc ? "-" : "") + id, page: 1 })}
        onPage={(p) => updateQuery({ page: p })}
        onLimit={(n) => updateQuery({ limit: n, page: 1 })}
        onView={openContact}
        onEdit={setEditing}
        onDelete={setToDelete}
        onRestore={restore}
        onFavourite={favourite}
      />

      {selected && (
        <ContactDrawer
          contact={selected}
          interactions={interactions}
          onAdd={addInteraction}
          onToggle={toggleFollowUp}
          onEdit={setEditing}
          onClose={() => setSelected(null)}
        />
      )}

      {editing && <ContactForm contact={editing} onSave={save} onCancel={() => setEditing(null)} />}

      {toDelete && (
        <ConfirmDialog
          title={"Move " + fullName(toDelete) + " to trash?"}
          message="You can restore them later from the Trash filter."
          confirmLabel="Move to trash"
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
