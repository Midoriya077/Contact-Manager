const express = require("express");
const Interaction = require("../models/Interaction");
const asyncHandler = require("../middleware/asyncHandler");
const { HttpError } = require("../middleware/errorHandler");
const { check, idRule, timelineRules, snoozeRules } = require("../middleware/validate");
const { startOfDay, endOfDay, parseDay } = require("../utils/dates");

const router = express.Router();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Join the contact and drop interactions whose contact is in the trash
const live = [
  { $lookup: { from: "contacts", localField: "contactId", foreignField: "_id", as: "contact" } },
  { $match: { "contact.isDeleted": false } },
];
const liveUnwind = [...live, { $unwind: "$contact" }];

const PROJECT = {
  type: 1, subject: 1, note: 1, sentiment: 1, date: 1, followUpDate: 1, followUpDone: 1, contactId: 1,
  "contact._id": 1, "contact.firstName": 1, "contact.lastName": 1, "contact.company": 1,
  "contact.designation": 1, "contact.photoUrl": 1,
};

const pct = (cur, prev) => (prev ? Math.round(((cur - prev) / prev) * 100) : null);

// GET /api/interactions?from=2026-10-18&to=2026-10-24&type=&sentiment=&search=&limit=100
router.get("/", timelineRules, check, asyncHandler(async (req, res) => {
  const now = new Date();
  const from = req.query.from ? parseDay(req.query.from) : startOfDay(new Date(now.getTime() - 6 * 86400000));
  const to = req.query.to ? parseDay(req.query.to, true) : endOfDay(now);
  const limit = parseInt(req.query.limit) || 100;

  const match = { userId: req.userId, date: { $gte: from, $lte: to } };
  if (req.query.type) match.type = req.query.type;
  if (req.query.sentiment) match.sentiment = req.query.sentiment;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    match.$or = [{ note: rx }, { subject: rx }];
  }

  const items = await Interaction.aggregate([
    { $match: match },
    { $sort: { date: -1 } },
    ...liveUnwind,
    { $limit: limit },
    { $project: PROJECT },
  ]);
  res.json({ items, from, to });
}));

// GET /api/interactions/summary - numbers for the four cards on the timeline page
router.get("/summary", asyncHandler(async (req, res) => {
  const now = new Date();
  const ago = (days) => new Date(now.getTime() - days * 86400000);
  const startToday = startOfDay(now);
  const endToday = endOfDay(now);
  const userId = req.userId;

  const [last30, prev30, byType, week, prevWeek, pending] = await Promise.all([
    Interaction.aggregate([{ $match: { userId, date: { $gte: ago(30) } } }, ...live, { $count: "n" }]),
    Interaction.aggregate([{ $match: { userId, date: { $gte: ago(60), $lt: ago(30) } } }, ...live, { $count: "n" }]),
    Interaction.aggregate([{ $match: { userId, date: { $gte: ago(30) } } }, ...live, { $group: { _id: "$type", n: { $sum: 1 } } }]),
    Interaction.aggregate([
      { $match: { userId, date: { $gte: ago(7) } } },
      ...live,
      { $group: { _id: null, n: { $sum: 1 }, contacts: { $addToSet: "$contactId" } } },
      { $project: { n: 1, contacts: { $size: "$contacts" } } },
    ]),
    Interaction.aggregate([{ $match: { userId, date: { $gte: ago(14), $lt: ago(7) } } }, ...live, { $count: "n" }]),
    Interaction.aggregate([
      { $match: { userId, followUpDone: false, followUpDate: { $ne: null } } },
      ...live,
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          overdue: { $sum: { $cond: [{ $lt: ["$followUpDate", startToday] }, 1, 0] } },
          dueToday: {
            $sum: { $cond: [{ $and: [{ $gte: ["$followUpDate", startToday] }, { $lte: ["$followUpDate", endToday] }] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const cur30 = last30[0]?.n || 0;
  const curWeek = week[0]?.n || 0;
  const prevWeekN = prevWeek[0]?.n || 0;
  const types = { call: 0, email: 0, meeting: 0 };
  byType.forEach((t) => { types[t._id] = t.n; });

  res.json({
    last30: cur30,
    changePct: pct(cur30, prev30[0]?.n || 0),
    byType: types,
    week: curWeek,
    weekContacts: week[0]?.contacts || 0,
    weekChangePct: pct(curWeek, prevWeekN),
    pending: pending[0] || { total: 0, overdue: 0, dueToday: 0 },
  });
}));

// GET /api/interactions/followups - unfinished follow-ups, most urgent first
router.get("/followups", asyncHandler(async (req, res) => {
  const items = await Interaction.aggregate([
    { $match: { userId: req.userId, followUpDone: false, followUpDate: { $ne: null } } },
    { $sort: { followUpDate: 1 } },
    ...liveUnwind,
    { $limit: 8 },
    { $project: PROJECT },
  ]);
  res.json(items);
}));

// PATCH /api/interactions/:id/done - mark a follow-up done / not done
router.patch("/:id/done", idRule, check, asyncHandler(async (req, res) => {
  const item = await Interaction.findOne({ _id: req.params.id, userId: req.userId });
  if (!item) throw new HttpError(404, "Interaction not found");
  item.followUpDone = !item.followUpDone;
  await item.save();
  res.json(item);
}));

// PATCH /api/interactions/:id/snooze  { days: 1 } - push the follow-up date later
router.patch("/:id/snooze", idRule, snoozeRules, check, asyncHandler(async (req, res) => {
  const item = await Interaction.findOne({ _id: req.params.id, userId: req.userId });
  if (!item || !item.followUpDate) throw new HttpError(404, "Follow-up not found");
  const days = parseInt(req.body.days) || 1;
  const base = item.followUpDate < startOfDay(new Date()) ? startOfDay(new Date()) : item.followUpDate;
  item.followUpDate = new Date(base.getTime() + days * 86400000);
  item.followUpDate.setHours(12, 0, 0, 0);
  await item.save();
  res.json(item);
}));

module.exports = router;
