const express = require("express");
const Contact = require("../models/Contact");
const Interaction = require("../models/Interaction");
const asyncHandler = require("../middleware/asyncHandler");
const { endOfDay } = require("../utils/dates");

const router = express.Router();

// GET /api/dashboard/summary - counts calculated with MongoDB aggregation (for the signed-in user only)
router.get("/summary", asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
  const endToday = endOfDay(now);
  const userId = req.userId;

  const [contactStats, followUps, companies] = await Promise.all([
    Contact.aggregate([
      { $match: { userId, isDeleted: false } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          addedThisMonth: { $sum: { $cond: [{ $gte: ["$createdAt", startOfMonth] }, 1, 0] } },
          addedLast7Days: { $sum: { $cond: [{ $gte: ["$createdAt", sevenDaysAgo] }, 1, 0] } },
          favourites: { $sum: { $cond: ["$favourite", 1, 0] } },
        },
      },
    ]),
    // contacts that still have an undone follow-up dated today or earlier
    Interaction.aggregate([
      { $match: { userId, followUpDate: { $ne: null, $lte: endToday }, followUpDone: false } },
      { $lookup: { from: "contacts", localField: "contactId", foreignField: "_id", as: "contact" } },
      { $match: { "contact.isDeleted": false } },
      { $group: { _id: "$contactId" } },
      { $count: "count" },
    ]),
    Contact.distinct("company", { userId, isDeleted: false }),
  ]);

  const c = contactStats[0] || { total: 0, addedThisMonth: 0, addedLast7Days: 0, favourites: 0 };
  res.json({
    total: c.total,
    addedThisMonth: c.addedThisMonth,
    addedLast7Days: c.addedLast7Days,
    favourites: c.favourites,
    companies: companies.filter(Boolean).length,
    followUpsDue: followUps[0] ? followUps[0].count : 0,
  });
}));

module.exports = router;
