const express = require("express");
const List = require("../models/List");
const Contact = require("../models/Contact");
const asyncHandler = require("../middleware/asyncHandler");
const { HttpError } = require("../middleware/errorHandler");
const { check, idRule, groupRules, membershipRules } = require("../middleware/validate");

const router = express.Router();

// GET /api/lists - all lists with how many live contacts each one holds
router.get("/", asyncHandler(async (req, res) => {
  const [lists, counts] = await Promise.all([
    List.find({ userId: req.userId }).sort({ name: 1 }).lean(),
    Contact.aggregate([
      { $match: { userId: req.userId, isDeleted: false, "lists.0": { $exists: true } } },
      { $unwind: "$lists" },
      { $group: { _id: "$lists", n: { $sum: 1 } } },
    ]),
  ]);
  const countBy = new Map(counts.map((c) => [String(c._id), c.n]));
  res.json(lists.map((l) => ({ ...l, count: countBy.get(String(l._id)) || 0 })));
}));

// POST /api/lists
router.post("/", groupRules, check, asyncHandler(async (req, res) => {
  const list = await List.create({ userId: req.userId, name: req.body.name, description: req.body.description });
  res.status(201).json({ ...list.toObject(), count: 0 });
}));

// PUT /api/lists/:id
router.put("/:id", idRule, groupRules, check, asyncHandler(async (req, res) => {
  const list = await List.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { name: req.body.name, description: req.body.description || "" },
    { new: true, runValidators: true }
  );
  if (!list) throw new HttpError(404, "List not found");
  res.json(list);
}));

// DELETE /api/lists/:id - removes the list and takes its id off every contact (contacts are kept)
router.delete("/:id", idRule, check, asyncHandler(async (req, res) => {
  const list = await List.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!list) throw new HttpError(404, "List not found");
  await Contact.updateMany({ userId: req.userId, lists: list._id }, { $pull: { lists: list._id } });
  res.json({ message: "List deleted" });
}));

// PATCH /api/lists/:id/contacts  { ids: [...], action: "add" | "remove" }
router.patch("/:id/contacts", idRule, membershipRules, check, asyncHandler(async (req, res) => {
  const list = await List.findOne({ _id: req.params.id, userId: req.userId });
  if (!list) throw new HttpError(404, "List not found");
  const { ids, action } = req.body;
  const update = action === "add" ? { $addToSet: { lists: list._id } } : { $pull: { lists: list._id } };
  const result = await Contact.updateMany({ _id: { $in: ids }, userId: req.userId }, update);
  res.json({ modified: result.modifiedCount });
}));

module.exports = router;
