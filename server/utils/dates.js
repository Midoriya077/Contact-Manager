const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

// "2026-10-24" -> local Date at the start or end of that day
function parseDay(str, end = false) {
  const [y, m, d] = str.split("-").map(Number);
  return end ? new Date(y, m - 1, d, 23, 59, 59, 999) : new Date(y, m - 1, d);
}

module.exports = { startOfDay, endOfDay, parseDay };
