import Icon from "./Icon";

function pageList(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pages - 1, page + 1);
  if (start > 2) out.push("…");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < pages - 1) out.push("…");
  out.push(pages);
  return out;
}

const nav = "grid h-8 w-8 place-items-center rounded border border-transparent text-slate-500 hover:bg-slate-100 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";

export default function Pagination({ page, pages, limit, total, onPage, onLimit }) {
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 font-mono text-xs text-slate-500">
      <label className="flex items-center gap-2">
        Rows:
        <select value={limit} onChange={(e) => onLimit(Number(e.target.value))} className="rounded border border-slate-300 bg-white px-2 py-1 text-xs">
          {[10, 25, 50].map((n) => <option key={n} value={n}>{n} per page</option>)}
        </select>
      </label>
      <span>Showing {from} to {to} of {total} records</span>
      <div className="flex items-center gap-1">
        <button className={nav} onClick={() => onPage(1)} disabled={page <= 1} aria-label="First page"><Icon name="chevrons-left" /></button>
        <button className={nav} onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page"><Icon name="chevron-left" /></button>
        {pageList(page, pages).map((p, i) =>
          p === "…" ? (
            <span key={"gap" + i} className="px-1">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p)}
              aria-current={p === page ? "page" : undefined}
              className={"grid h-8 min-w-8 place-items-center rounded px-2 " + (p === page ? "bg-navy-800 font-semibold text-white" : "hover:bg-slate-100")}
            >
              {p}
            </button>
          )
        )}
        <button className={nav} onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page"><Icon name="chevron-right" /></button>
        <button className={nav} onClick={() => onPage(pages)} disabled={page >= pages} aria-label="Last page"><Icon name="chevrons-right" /></button>
      </div>
    </div>
  );
}
