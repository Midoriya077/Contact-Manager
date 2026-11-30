const express = require("express");
const Contact = require("../models/Contact");
const Interaction = require("../models/Interaction");
const asyncHandler = require("../middleware/asyncHandler");
const { HttpError } = require("../middleware/errorHandler");
const { check, idRule, contactRules, listRules, bulkRules, interactionRules } = require("../middleware/validate");
const { toCsv } = require("../utils/csv");

const router = express.Router();

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const FIELDS = ["firstName", "lastName", "email", "phone", "company", "designation", "tags", "photoUrl"];
const SEARCH_FIELDS = ["firstName", "lastName", "email", "phone", "company", "designation"];

// only copy allowed fields from the request body (blocks setting isDeleted, userId, etc.)
const pick = (obj) => FIELDS.reduce((out, k) => (obj[k] !== undefined ? { ...out, [k]: obj[k] } : out), {});

// "-createdAt" -> { createdAt: -1 }. _id tie-breaker keeps pages stable when values repeat.
function buildSort(sort = "-createdAt") {
  const dir = sort.startsWith("-") ? -1 : 1;
  const field = sort.replace(/^-/, "");
  const result = { [field]: dir };
  if (field === "firstName") result.lastName = dir;
  result._id = 1;
  return result;
}

// Turns the query string (search, tag, company, favourite, urgent, trash) into a MongoDB filter.
// Used by both the paginated list and the CSV export, so the export always matches what you see.
async function buildFilter(q) {
  const filter = { isDeleted: q.trash === "true" };

  // every word must match at least one field, so "aarav infosys" works
  const tokens = (q.search || "").trim().split(/\s+/).filter(Boolean).slice(0, 5);
  if (tokens.length) {
    filter.$and = tokens.map((t) => {
      const rx = new RegExp(escapeRegex(t), "i");
      return { $or: SEARCH_FIELDS.map((f) => ({ [f]: rx })) };
    });
  }
  if (q.tag) filter.tags = q.tag;
  if (q.company) filter.company = new RegExp("^" + escapeRegex(q.company) + "$", "i");
  if (q.favourite === "true") filter.favourite = true;

  // urgent = an unfinished follow-up that is overdue or due within 48 hours
  if (q.urgent === "true") {
    const soon = new Date(Date.now() + 48 * 3600 * 1000);
    const ids = await Interaction.distinct("contactId", { followUpDone: false, followUpDate: { $ne: null, $lte: soon } });
    filter._id = { $in: ids };
  }
  return filter;
}

// Adds "lastInteraction" and "nextAction" to each contact of the current page (2 grouped queries)
async function withInteractionSummary(contacts) {
  const ids = contacts.map((c) => c._id);
  const [lasts, nexts] = await Promise.all([
    Interaction.aggregate([
      { $match: { contactId: { $in: ids } } },
      { $sort: { date: -1 } },
      {
        $group: {
          _id: "$contactId",
          type: { $first: "$type" },
          subject: { $first: "$subject" },
          note: { $first: "$note" },
          date: { $first: "$date" },
        },
      },
    ]),
    Interaction.aggregate([
      { $match: { contactId: { $in: ids }, followUpDone: false, followUpDate: { $ne: null } } },
      { $sort: { followUpDate: 1 } },
      {
        $group: {
          _id: "$contactId",
          interactionId: { $first: "$_id" },
          type: { $first: "$type" },
          subject: { $first: "$subject" },
          note: { $first: "$note" },
          followUpDate: { $first: "$followUpDate" },
        },
      },
    ]),
  ]);
  const lastBy = new Map(lasts.map((x) => [String(x._id), x]));
  const nextBy = new Map(nexts.map((x) => [String(x._id), x]));
  return contacts.map((c) => ({
    ...c,
    lastInteraction: lastBy.get(String(c._id)) || null,
    nextAction: nextBy.get(String(c._id)) || null,
  }));
}

// find another live contact using the same email or phone
async function findDuplicate({ email, phone }, excludeId) {
  const or = [];
  if (email) or.push({ email: email.toLowerCase().trim() });
  if (phone) or.push({ phone: phone.trim() });
  if (!or.length) return null;
  const q = { isDeleted: false, $or: or };
  if (excludeId) q._id = { $ne: excludeId };
  return Contact.findOne(q);
}

const duplicateError = (dup) => new HttpError(409, 'Duplicate: "' + dup.firstName + " " + dup.lastName + '" already uses this email or phone');

// GET /api/contacts?page=1&limit=10&sort=-createdAt&search=&tag=&company=&favourite=&urgent=&trash=
// Pagination, sorting and filtering all happen inside the MongoDB query.
router.get("/", listRules, check, asyncHandler(async (req, res) => {
  const started = Date.now();
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const filter = await buildFilter(req.query);

  const [rows, total] = await Promise.all([
    Contact.find(filter).sort(buildSort(req.query.sort)).skip((page - 1) * limit).limit(limit).lean(),
    Contact.countDocuments(filter),
  ]);
  const data = await withInteractionSummary(rows);

  res.json({ data, total, page, limit, pages: Math.max(Math.ceil(total / limit), 1), queryMs: Date.now() - started });
}));

// GET /api/contacts/export - CSV of everything matching the current filters (not just one page)
router.get("/export", listRules, check, asyncHandler(async (req, res) => {
  const filter = await buildFilter(req.query);
  const rows = await Contact.find(filter).sort(buildSort(req.query.sort)).limit(5000).lean();
  const csv = toCsv(
    ["First name", "Last name", "Email", "Phone", "Company", "Designation", "Tags", "Favourite", "Added"],
    rows.map((c) => [
      c.firstName, c.lastName, c.email, c.phone, c.company, c.designation,
      (c.tags || []).join("; "), c.favourite ? "yes" : "no", c.createdAt.toISOString().slice(0, 10),
    ])
  );
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="contacts-' + new Date().toISOString().slice(0, 10) + '.csv"');
  res.send("\uFEFF" + csv); // BOM so Excel reads UTF-8 correctly
}));

// GET /api/contacts/tags and /companies - values for the filter dropdowns
router.get("/tags", asyncHandler(async (req, res) => {
  const tags = await Contact.distinct("tags", { isDeleted: false });
  res.json(tags.sort());
}));

router.get("/companies", asyncHandler(async (req, res) => {
  const companies = await Contact.distinct("company", { isDeleted: false });
  res.json(companies.filter(Boolean).sort((a, b) => a.localeCompare(b)));
}));

// GET /api/contacts/recent - recently viewed
router.get("/recent", asyncHandler(async (req, res) => {
  const recent = await Contact.find({ isDeleted: false, lastViewedAt: { $ne: null } })
    .sort({ lastViewedAt: -1 })
    .limit(5);
  res.json(recent);
}));

// PATCH /api/contacts/bulk  { ids: [...], action: "trash" | "restore" | "favourite" }
router.patch("/bulk", bulkRules, check, asyncHandler(async (req, res) => {
  const { ids, action } = req.body;
  const update = action === "trash" ? { isDeleted: true } : action === "restore" ? { isDeleted: false } : { favourite: true };
  const result = await Contact.updateMany({ _id: { $in: ids } }, update);
  res.json({ modified: result.modifiedCount });
}));

// POST /api/contacts
router.post("/", contactRules, check, asyncHandler(async (req, res) => {
  const data = pick(req.body);
  const dup = await findDuplicate(data);
  if (dup) throw duplicateError(dup);
  const contact = await Contact.create(data);
  res.status(201).json(contact);
}));

// GET /api/contacts/:id - also records "recently viewed"
router.get("/:id", idRule, check, asyncHandler(async (req, res) => {
  const contact = await Contact.findByIdAndUpdate(req.params.id, { lastViewedAt: new Date() }, { new: true, timestamps: false });
  if (!contact) throw new HttpError(404, "Contact not found");
  res.json(contact);
}));

// PUT /api/contacts/:id
router.put("/:id", idRule, contactRules, check, asyncHandler(async (req, res) => {
  const data = pick(req.body);
  const dup = await findDuplicate(data, req.params.id);
  if (dup) throw duplicateError(dup);
  const contact = await Contact.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true });
  if (!contact) throw new HttpError(404, "Contact not found");
  res.json(contact);
}));

// DELETE /api/contacts/:id - soft delete (moves to trash)
router.delete("/:id", idRule, check, asyncHandler(async (req, res) => {
  const contact = await Contact.findByIdAndUpdate(req.params.id, { isDeleted: true }, { new: true });
  if (!contact) throw new HttpError(404, "Contact not found");
  res.json({ message: "Contact moved to trash" });
}));

// PATCH /api/contacts/:id/restore
router.patch("/:id/restore", idRule, check, asyncHandler(async (req, res) => {
  const existing = await Contact.findById(req.params.id);
  if (!existing) throw new HttpError(404, "Contact not found");
  const dup = await findDuplicate(existing, existing._id); // someone may have re-added the same email
  if (dup) throw duplicateError(dup);
  existing.isDeleted = false;
  await existing.save();
  res.json(existing);
}));

// PATCH /api/contacts/:id/favourite - toggle
router.patch("/:id/favourite", idRule, check, asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id);
  if (!contact) throw new HttpError(404, "Contact not found");
  contact.favourite = !contact.favourite;
  await contact.save();
  res.json(contact);
}));

// GET /api/contacts/:id/interactions
router.get("/:id/interactions", idRule, check, asyncHandler(async (req, res) => {
  const items = await Interaction.find({ contactId: req.params.id }).sort({ date: -1 });
  res.json(items);
}));

// POST /api/contacts/:id/interactions
router.post("/:id/interactions", idRule, interactionRules, check, asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id);
  if (!contact) throw new HttpError(404, "Contact not found");
  const { type, note, subject, sentiment, date, followUpDate } = req.body;
  const interaction = await Interaction.create({
    contactId: contact._id,
    type,
    note,
    subject,
    sentiment: sentiment || "",
    date: date || undefined,
    followUpDate: followUpDate || null,
  });
  res.status(201).json(interaction);
}));

module.exports = router;
