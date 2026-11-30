const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema(
  {
    // owner of the contact - stays null until JWT login is added
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    firstName: { type: String, required: [true, "First name is required"], trim: true },
    lastName: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    company: { type: String, trim: true, default: "" },
    designation: { type: String, trim: true, default: "" },
    tags: { type: [String], default: [] },
    photoUrl: { type: String, trim: true, default: "" },
    favourite: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false }, // soft delete -> enables restore
    lastViewedAt: { type: Date, default: null },  // powers "recently viewed"
  },
  { timestamps: true }
);

// ---- Indexes (why: without them every list/search query scans the whole collection) ----
// 1. Compound { userId, email } from the spec. Unique only for live contacts with an email,
//    so it also stops a double form submission from creating two identical contacts.
contactSchema.index(
  { userId: 1, email: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false, email: { $gt: "" } } }
);
// 2. Default list view: active contacts, newest first
contactSchema.index({ isDeleted: 1, createdAt: -1 });
// 3. Sorting by name
contactSchema.index({ isDeleted: 1, firstName: 1, lastName: 1 });
// 4. Tag filter (multikey index on the tags array)
contactSchema.index({ isDeleted: 1, tags: 1 });

module.exports = mongoose.model("Contact", contactSchema);
