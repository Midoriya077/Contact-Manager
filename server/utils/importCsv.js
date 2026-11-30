const { parse } = require("csv-parse/sync");
const { HttpError } = require("../middleware/errorHandler");

const MAX_ROWS = 1000;

// Header names we understand (spaces, case and punctuation are ignored: "First Name" = firstname)
const ALIASES = {
  firstname: "firstName", first: "firstName", fname: "firstName", givenname: "firstName",
  lastname: "lastName", last: "lastName", lname: "lastName", surname: "lastName",
  name: "name", fullname: "name", contactname: "name",
  email: "email", emailaddress: "email", mail: "email",
  phone: "phone", mobile: "phone", phonenumber: "phone", telephone: "phone",
  company: "company", organisation: "company", organization: "company",
  designation: "designation", title: "designation", jobtitle: "designation", role: "designation", position: "designation",
  tags: "tags", tag: "tags", labels: "tags",
  photourl: "photoUrl", photo: "photoUrl", image: "photoUrl",
};
const canonical = (header) => ALIASES[String(header).toLowerCase().replace(/[^a-z]/g, "")] || null;

const EMAIL = /^\S+@\S+\.\S+$/;
const PHONE = /^[0-9+\-()\s]{7,20}$/;
const URL_RX = /^https?:\/\/\S+$/i;
const get = (row, key) => String(row[key] ?? "").trim();

// Reads the CSV and checks every row on its own. Returns:
//   valid:  [{ row, doc }]            rows that can be saved
//   failed: [{ row, reason, data }]   rows rejected, with the reason (row 1 is the header, data starts at row 2)
function parseContacts(buffer) {
  let records;
  try {
    records = parse(buffer, {
      columns: (headers) => headers.map((h, i) => canonical(h) || "ignored_" + i),
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: true,
    });
  } catch (err) {
    throw new HttpError(400, "Could not read this file as CSV: " + err.message);
  }

  if (records.length === 0) throw new HttpError(400, "The file has no data rows");
  if (records.length > MAX_ROWS) throw new HttpError(413, "Too many rows (" + records.length + "). The limit is " + MAX_ROWS + " per import.");
  const columns = Object.keys(records[0]);
  if (!columns.includes("firstName") && !columns.includes("name")) {
    throw new HttpError(400, 'The CSV needs a "First name" or "Name" column');
  }

  const valid = [];
  const failed = [];

  records.forEach((r, i) => {
    const rowNo = i + 2;
    let firstName = get(r, "firstName");
    let lastName = get(r, "lastName");
    if (!firstName && get(r, "name")) {
      const parts = get(r, "name").split(/\s+/);
      firstName = parts.shift();
      lastName = lastName || parts.join(" ");
    }
    const tags = get(r, "tags").split(/[;,|]/).map((t) => t.trim().toLowerCase()).filter(Boolean);
    const doc = {
      firstName, lastName,
      email: get(r, "email").toLowerCase(),
      phone: get(r, "phone"),
      company: get(r, "company"),
      designation: get(r, "designation"),
      tags,
      photoUrl: get(r, "photoUrl"),
    };

    const problems = [];
    if (!doc.firstName) problems.push("First name is missing");
    if (doc.firstName.length > 100 || doc.lastName.length > 100) problems.push("Name is too long");
    if (doc.email && !EMAIL.test(doc.email)) problems.push("Email is not valid");
    if (doc.phone && !PHONE.test(doc.phone)) problems.push("Phone is not valid");
    if (doc.photoUrl && !URL_RX.test(doc.photoUrl)) problems.push("Photo URL is not valid");
    if (tags.length > 10) problems.push("More than 10 tags");

    if (problems.length) {
      failed.push({ row: rowNo, reason: problems.join("; "), data: { ...doc, tags: tags.join("; ") } });
    } else {
      valid.push({ row: rowNo, doc });
    }
  });

  return { total: records.length, valid, failed };
}

module.exports = { parseContacts, MAX_ROWS };
