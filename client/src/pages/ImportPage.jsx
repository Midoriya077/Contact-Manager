import { useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import Papa from "papaparse";
import { api } from "../api";
import { csvCell, downloadText } from "../utils";
import { useToast } from "../components/Toast";
import Icon from "../components/Icon";

const MAX_BYTES = 1024 * 1024;
const NAME_COLUMNS = ["firstname", "first", "fname", "givenname", "name", "fullname", "contactname"];
const TEMPLATE =
  "First name,Last name,Email,Phone,Company,Designation,Tags\r\n" +
  "Isha,Kulkarni,isha.kulkarni@tesla.example,9811000001,Tesla,Service Operations Manager,client;ev\r\n" +
  "Manav,Arora,manav.arora@zomato.example,9811000002,Zomato,Growth Lead,lead;marketing\r\n" +
  "Naina,Sethi,naina.sethi@swiggy.example,9811000003,Swiggy,City Operations Head,lead\r\n";

const Stat = ({ label, value, tone }) => (
  <div className={"card px-5 py-4 " + (tone || "")}>
    <div className="text-3xl font-semibold tracking-tight">{value}</div>
    <div className="text-sm text-slate-500">{label}</div>
  </div>
);

export default function ImportPage() {
  const { refreshSummary } = useOutletContext();
  const toast = useToast();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [problem, setProblem] = useState("");
  const [result, setResult] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const reset = () => { setFile(null); setPreview(null); setProblem(""); setResult(null); };

  // The browser reads the file first (Papa Parse) so you can check it before sending it to the server.
  function handleFile(f) {
    reset();
    if (!f) return;
    if (!/\.csv$/i.test(f.name)) return setProblem("Please choose a .csv file.");
    if (f.size > MAX_BYTES) return setProblem("This file is larger than 1 MB. Split it into smaller files.");
    Papa.parse(f, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        const fields = res.meta.fields || [];
        const hasName = fields.some((h) => NAME_COLUMNS.includes(h.toLowerCase().replace(/[^a-z]/g, "")));
        setFile(f);
        setPreview({ fields, rows: res.data.slice(0, 5), total: res.data.length, hasName });
      },
      error: (err) => setProblem("Could not read the file: " + err.message),
    });
  }

  async function upload() {
    setUploading(true);
    try {
      const res = await api.importContacts(file); // the server validates every row again
      setResult(res);
      refreshSummary();
      toast(res.imported + " contact" + (res.imported === 1 ? "" : "s") + " imported");
    } catch (e) {
      toast(e.message, true);
    } finally {
      setUploading(false);
    }
  }

  function downloadErrors() {
    const head = ["Row", "Reason", "First name", "Last name", "Email", "Phone", "Company", "Designation", "Tags"];
    const rows = result.errors.map((e) => [e.row, e.reason, e.data.firstName, e.data.lastName, e.data.email, e.data.phone, e.data.company, e.data.designation, e.data.tags]);
    downloadText([head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n"), "import-errors.csv");
  }

  return (
    <div className="grid gap-6">
      <div>
        <div className="label"><span className="text-blue-700">Data</span> • Bulk import</div>
        <h1 className="mt-1 text-[32px] font-semibold leading-tight tracking-tight">Bulk CSV Import</h1>
        <p className="mt-1 text-sm text-slate-600">Add many contacts at once. Every row is checked, good rows are saved, and bad rows come back in an error report.</p>
      </div>

      {result ? (
        <section className="grid gap-5" aria-label="Import result">
          <div className="grid gap-4 sm:grid-cols-3">
            <Stat label="Rows in file" value={result.total} />
            <Stat label="Imported" value={result.imported} tone="border-emerald-200 bg-emerald-50 text-emerald-800" />
            <Stat label="Rejected" value={result.failed} tone={result.failed ? "border-red-200 bg-red-50 text-red-800" : ""} />
          </div>

          {result.failed > 0 && (
            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-100 px-5 py-3">
                <h2 className="label">Error report ({result.failed})</h2>
                <button onClick={downloadErrors} className="btn btn-sm"><Icon name="download" className="h-3.5 w-3.5" /> Download error report</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="text-left"><th className="label px-5 py-2">Row</th><th className="label px-3 py-2">Contact</th><th className="label px-3 py-2">Problem</th></tr>
                  </thead>
                  <tbody>
                    {result.errors.slice(0, 100).map((e) => (
                      <tr key={e.row} className="border-t border-slate-100">
                        <td className="px-5 py-2 font-mono text-xs">{e.row}</td>
                        <td className="px-3 py-2">{[e.data.firstName, e.data.lastName].filter(Boolean).join(" ") || "-"} <span className="text-xs text-slate-400">{e.data.email}</span></td>
                        <td className="px-3 py-2 text-red-700">{e.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {result.errors.length > 100 && <p className="px-5 py-3 text-xs text-slate-500">Showing the first 100. The downloaded report has all {result.errors.length}.</p>}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Link to="/contacts" className="btn btn-primary">View contacts <Icon name="arrow-right" className="h-4 w-4" /></Link>
            <button onClick={reset} className="btn">Import another file</button>
          </div>
        </section>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="grid gap-4">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]); }}
              className={"card grid place-items-center border-2 border-dashed px-6 py-12 text-center " + (dragging ? "border-blue-500 bg-blue-50" : "border-slate-300")}
            >
              <span className="grid h-12 w-12 place-items-center rounded-full bg-blue-50 text-blue-700"><Icon name="upload" className="h-5 w-5" /></span>
              <p className="mt-3 font-medium">{file ? file.name : "Drop a CSV file here"}</p>
              <p className="text-sm text-slate-500">{file ? (file.size / 1024).toFixed(1) + " KB" : "or choose one from your computer (max 1 MB, up to 1000 rows)"}</p>
              <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} aria-label="Choose CSV file" />
              <button onClick={() => inputRef.current?.click()} className="btn mt-4">{file ? "Choose a different file" : "Choose file"}</button>
            </div>

            {problem && <p role="alert" className="flex items-center gap-2 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700"><Icon name="alert" /> {problem}</p>}

            {preview && (
              <div className="card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-5 py-3">
                  <h2 className="label">Preview · {preview.total} rows · {preview.fields.length} columns</h2>
                  <span className="font-mono text-[11px] text-slate-500">first 5 rows</span>
                </div>
                {!preview.hasName && (
                  <p className="flex items-center gap-2 bg-amber-50 px-5 py-3 text-sm text-amber-800"><Icon name="alert" /> No "First name" or "Name" column found. The server will reject this file.</p>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-xs">
                    <thead><tr className="text-left">{preview.fields.map((f) => <th key={f} className="label whitespace-nowrap px-4 py-2">{f}</th>)}</tr></thead>
                    <tbody>
                      {preview.rows.map((r, i) => (
                        <tr key={i} className="border-t border-slate-100">
                          {preview.fields.map((f) => <td key={f} className="max-w-[180px] truncate px-4 py-2 font-mono">{r[f]}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-end border-t border-slate-200 p-4">
                  <button onClick={upload} disabled={uploading || preview.total === 0} className="btn btn-primary">
                    <Icon name="upload" /> {uploading ? "Importing..." : "Import " + preview.total + " contact" + (preview.total === 1 ? "" : "s")}
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="card grid gap-4 p-5">
            <div>
              <h2 className="label mb-2">Before you start</h2>
              <ul className="grid gap-2 text-sm text-slate-600">
                <li>The first row must be the column names.</li>
                <li><strong>First name</strong> (or a single <strong>Name</strong> column) is required.</li>
                <li>Optional: Last name, Email, Phone, Company, Designation, Tags. Separate several tags with a semicolon.</li>
                <li>Contacts whose email or phone already exist are rejected and listed in the report.</li>
              </ul>
            </div>
            <div className="grid gap-2">
              <a href="/sample-contacts.csv" download="sample-contacts.csv" className="btn"><Icon name="download" /> Download sample file (31 rows)</a>
              <button onClick={() => downloadText(TEMPLATE, "contacts-template.csv")} className="btn"><Icon name="download" /> Download empty template</button>
              <p className="text-xs text-slate-500">The sample has contacts at Tesla, Zomato, Swiggy and more. Five rows are wrong on purpose (missing name, bad email, a duplicate, a repeat inside the file, bad phone) so you can see the error report.</p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
