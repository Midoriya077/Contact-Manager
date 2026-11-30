export const fullName = (c) => [c.firstName, c.lastName].filter(Boolean).join(" ");
export const initials = (c) => ((c.firstName?.[0] || "") + (c.lastName?.[0] || "")).toUpperCase();

const pad = (n) => String(n).padStart(2, "0");
const sameDay = (a, b) => a.toDateString() === b.toDateString();

export const timeOf = (date) => {
  const d = new Date(date);
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
};
export const shortDate = (date) => new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
export const longDate = (date) => new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

// "Today", "Yesterday" or the weekday name
export function dayWord(date) {
  const d = new Date(date);
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, now)) return "Today";
  if (sameDay(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "long" });
}

export function formatWhen(date) {
  const word = dayWord(date);
  if (word === "Today" || word === "Yesterday") return word + ", " + timeOf(date);
  return shortDate(date) + ", " + timeOf(date);
}

// value for <input type="datetime-local">
export const toLocalInput = (d = new Date()) =>
  d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
export const toDayInput = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

export const formatUptime = (seconds = 0) => {
  if (seconds < 60) return seconds + "s";
  if (seconds < 3600) return Math.floor(seconds / 60) + "m";
  return Math.floor(seconds / 3600) + "h " + Math.floor((seconds % 3600) / 60) + "m";
};

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadText(text, filename, type = "text/csv;charset=utf-8") {
  downloadBlob(new Blob(["\uFEFF" + text], { type }), filename);
}

// ---- interaction types, sentiment, follow-up status ----
export const TYPE_META = {
  call: { label: "Call", icon: "phone" },
  email: { label: "Email", icon: "mail" },
  meeting: { label: "Meeting", icon: "video" },
};

export const SENTIMENTS = [
  { value: "hesitant", label: "Hesitant" },
  { value: "neutral", label: "Neutral" },
  { value: "positive", label: "Positive" },
  { value: "champion", label: "Champion" },
];
export const SENTIMENT_CLS = {
  hesitant: "bg-amber-50 text-amber-700 ring-amber-200",
  neutral: "bg-slate-100 text-slate-600 ring-slate-200",
  positive: "bg-blue-50 text-blue-700 ring-blue-200",
  champion: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export const TONE = {
  overdue: "bg-red-50 text-red-700 ring-red-200",
  soon: "bg-amber-50 text-amber-700 ring-amber-200",
  later: "bg-slate-100 text-slate-600 ring-slate-200",
  done: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export function followUpStatus(date, done) {
  if (done) return { label: "Done", tone: "done" };
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const target = new Date(date);
  const day = new Date(target);
  day.setHours(0, 0, 0, 0);
  const diff = Math.round((day - start) / 86400000);
  if (diff < 0) return { label: "Overdue " + shortDate(target), tone: "overdue" };
  if (diff === 0) return { label: "Due Today", tone: "overdue" };
  if (diff === 1) return { label: "Tomorrow", tone: "soon" };
  if (diff <= 6) return { label: target.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }), tone: "soon" };
  return { label: shortDate(target), tone: "later" };
}

// the title of an interaction: its subject, or the start of the note
export const titleOf = (i) => i.subject || (i.note.length > 48 ? i.note.slice(0, 48) + "..." : i.note);

// tags get a stable muted colour picked from their text
const hash = (text) => [...text].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
const TAG_COLORS = [
  "bg-slate-100 text-slate-600 ring-slate-200",
  "bg-blue-50 text-blue-700 ring-blue-200",
  "bg-indigo-50 text-indigo-700 ring-indigo-200",
  "bg-emerald-50 text-emerald-700 ring-emerald-200",
];
export const tagClass = (tag) => TAG_COLORS[hash(tag) % TAG_COLORS.length];

// one CSV cell, quoted, with a leading apostrophe on anything that looks like a spreadsheet formula
export const csvCell = (value) => {
  let s = value == null ? "" : String(value);
  if (/^(=|@|[+\-][^\d\s.]|\t|\r)/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};
