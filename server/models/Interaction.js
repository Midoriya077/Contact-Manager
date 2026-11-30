const mongoose = require("mongoose");

const interactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // owner
    contactId: { type: mongoose.Schema.Types.ObjectId, ref: "Contact", required: true },
    type: { type: String, enum: ["call", "email", "meeting"], default: "call" },
    subject: { type: String, trim: true, maxlength: 120, default: "" },
    note: { type: String, required: [true, "Note is required"], trim: true },
    sentiment: { type: String, enum: ["hesitant", "neutral", "positive", "champion", ""], default: "" },
    date: { type: Date, default: Date.now },
    followUpDate: { type: Date, default: null },
    followUpDone: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// timeline of one contact
interactionSchema.index({ contactId: 1, date: -1 });
// global timeline (one user, date range)
interactionSchema.index({ userId: 1, date: -1 });
// follow-up queries and dashboard counts
interactionSchema.index({ userId: 1, followUpDone: 1, followUpDate: 1 });

module.exports = mongoose.model("Interaction", interactionSchema);
