import { useReactTable, getCoreRowModel, flexRender } from "@tanstack/react-table";
import Avatar from "./Avatar";
import Icon from "./Icon";
import Pagination from "./Pagination";
import { fullName, followUpStatus, formatWhen, shortDate, tagClass, titleOf, TONE, TYPE_META } from "../utils";

const iconBtn =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500";

const Dash = () => <span className="text-slate-300">-</span>;

// Column ids of the sortable columns match the field names the API accepts in ?sort=
const columns = [
  {
    id: "select",
    enableSorting: false,
    header: ({ table }) => (
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-slate-300"
        checked={table.getIsAllPageRowsSelected()}
        onChange={table.getToggleAllPageRowsSelectedHandler()}
        aria-label="Select all contacts on this page"
      />
    ),
    cell: ({ row }) => (
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-slate-300"
        checked={row.getIsSelected()}
        onChange={row.getToggleSelectedHandler()}
        aria-label={"Select " + fullName(row.original)}
      />
    ),
  },
  {
    id: "firstName",
    header: "Contact name",
    accessorFn: (c) => fullName(c),
    cell: ({ row, table }) => {
      const c = row.original;
      return (
        <div className="flex items-center gap-3">
          <Avatar contact={c} />
          <div className="min-w-0">
            <button
              className="block max-w-[180px] truncate text-left font-semibold text-slate-900 hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              onClick={() => table.options.meta.onView(c)}
            >
              {fullName(c)}
            </button>
            <div className="max-w-[180px] truncate text-xs text-slate-500">{c.designation || "No designation"}</div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "company",
    header: "Company",
    cell: ({ row }) => (
      <div>
        <div className="font-medium">{row.original.company || <Dash />}</div>
        <div className="font-mono text-[11px] text-slate-400">Added {shortDate(row.original.createdAt)}</div>
      </div>
    ),
  },
  {
    id: "channels",
    header: "Channels",
    enableSorting: false,
    cell: ({ row }) => (
      <div className="grid gap-1 font-mono text-[11px] text-slate-600">
        {row.original.email ? (
          <span className="flex items-center gap-1.5"><Icon name="mail" className="h-3 w-3 shrink-0 text-blue-600" /><span className="max-w-[170px] truncate">{row.original.email}</span></span>
        ) : null}
        {row.original.phone ? (
          <span className="flex items-center gap-1.5"><Icon name="phone" className="h-3 w-3 shrink-0 text-blue-600" />{row.original.phone}</span>
        ) : null}
        {!row.original.email && !row.original.phone && <Dash />}
      </div>
    ),
  },
  {
    id: "tags",
    header: "Tags",
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex max-w-[140px] flex-wrap gap-1">
        {row.original.tags.length === 0 && <Dash />}
        {row.original.tags.map((t) => (
          <span key={t} className={"tag " + tagClass(t)}>{t}</span>
        ))}
      </div>
    ),
  },
  {
    id: "lastInteraction",
    header: "Last interaction",
    enableSorting: false,
    cell: ({ row }) => {
      const li = row.original.lastInteraction;
      if (!li) return <span className="text-xs text-slate-400">No interactions yet</span>;
      return (
        <div className="max-w-[190px]">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <Icon name={TYPE_META[li.type].icon} className="h-3.5 w-3.5 text-blue-600" />
            {formatWhen(li.date)}
          </div>
          <div className="line-clamp-2 text-xs text-slate-500">{titleOf(li)}</div>
        </div>
      );
    },
  },
  {
    id: "nextAction",
    header: "Next action",
    enableSorting: false,
    cell: ({ row }) => {
      const na = row.original.nextAction;
      if (!na) return <span className="text-xs text-slate-400">None scheduled</span>;
      const st = followUpStatus(na.followUpDate, false);
      return (
        <div className="max-w-[170px]">
          <span className={"inline-block rounded px-2 py-0.5 font-mono text-[11px] font-medium ring-1 ring-inset " + TONE[st.tone]}>{st.label}</span>
          <div className="mt-1 line-clamp-1 text-xs text-slate-500">{titleOf(na)}</div>
        </div>
      );
    },
  },
  {
    id: "actions",
    header: "",
    enableSorting: false,
    cell: ({ row, table }) => {
      const m = table.options.meta;
      const c = row.original;
      return (
        <div className="flex justify-end">
          {m.trash ? (
            <button className={iconBtn} onClick={() => m.onRestore(c)} aria-label={"Restore " + fullName(c)} title="Restore"><Icon name="restore" /></button>
          ) : (
            <>
              <button
                className={iconBtn + (c.favourite ? " text-amber-500" : "")}
                onClick={() => m.onFavourite(c)}
                aria-label={c.favourite ? "Remove from favourites" : "Add to favourites"}
                title="Favourite"
              >
                <Icon name="star" filled={c.favourite} />
              </button>
              <button className={iconBtn} onClick={() => m.onEdit(c)} aria-label={"Edit " + fullName(c)} title="Edit"><Icon name="edit" /></button>
              <button className={iconBtn + " hover:bg-red-50 hover:text-red-600"} onClick={() => m.onDelete(c)} aria-label={"Delete " + fullName(c)} title="Move to trash"><Icon name="trash" /></button>
            </>
          )}
        </div>
      );
    },
  },
];

export default function ContactTable({
  result, query, loading, rowSelection, onRowSelectionChange,
  onSort, onPage, onLimit, onView, onEdit, onDelete, onRestore, onFavourite,
}) {
  // Sorting and pagination are "manual": TanStack Table only displays them,
  // the server (MongoDB) does the real work.
  const sorting = [{ id: query.sort.replace(/^-/, ""), desc: query.sort.startsWith("-") }];
  const pagination = { pageIndex: query.page - 1, pageSize: query.limit };

  const table = useReactTable({
    data: result.data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row._id,
    manualSorting: true,
    manualPagination: true,
    enableSortingRemoval: false,
    pageCount: result.pages,
    state: { sorting, pagination, rowSelection },
    onRowSelectionChange,
    onSortingChange: (updater) => {
      const next = typeof updater === "function" ? updater(sorting) : updater;
      if (next[0]) onSort(next[0].id, next[0].desc);
    },
    meta: { trash: query.trash, onView, onEdit, onDelete, onRestore, onFavourite },
  });

  const showSkeleton = loading && result.data.length === 0;

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead className="bg-slate-100">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => {
                  const sorted = h.column.getIsSorted();
                  return (
                    <th
                      key={h.id}
                      aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined}
                      className="label px-4 py-3 text-left"
                    >
                      {h.column.getCanSort() ? (
                        <button
                          onClick={h.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 uppercase tracking-[0.14em] hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          {flexRender(h.column.columnDef.header, h.getContext())}
                          <Icon name={sorted === "desc" ? "chevron-down" : "chevron-up"} className={"h-3 w-3 " + (sorted ? "text-blue-600" : "text-slate-300")} />
                        </button>
                      ) : (
                        flexRender(h.column.columnDef.header, h.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className={loading && !showSkeleton ? "opacity-60 transition-opacity" : ""}>
            {showSkeleton &&
              [0, 1, 2, 3, 4].map((i) => (
                <tr key={i} className="border-t border-slate-100">
                  {columns.map((c, j) => (
                    <td key={j} className="px-4 py-5"><div className="h-4 animate-pulse rounded bg-slate-100" /></td>
                  ))}
                </tr>
              ))}

            {!loading && result.data.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-16 text-center text-slate-500">
                  {query.trash
                    ? "Trash is empty. Deleted contacts show up here so you can restore them."
                    : "No contacts match these filters. Clear them or add a new contact."}
                </td>
              </tr>
            )}

            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className={"border-t border-slate-100 hover:bg-slate-50 " + (row.getIsSelected() ? "bg-blue-50/60" : "")}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination page={result.page} pages={result.pages} limit={query.limit} total={result.total} onPage={onPage} onLimit={onLimit} />
    </div>
  );
}
