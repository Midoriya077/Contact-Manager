// Quote a CSV cell. Cells that start like a spreadsheet formula get a leading apostrophe
// so Excel does not run them (CSV injection).
const cell = (value) => {
  let s = value == null ? "" : String(value);
  if (/^(=|@|[+\-][^\d\s.]|\t|\r)/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

exports.toCsv = (headers, rows) =>
  [headers.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))].join("\r\n");
