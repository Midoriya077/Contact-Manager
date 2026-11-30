const mongoose = require("mongoose");

// A custom group of contacts ("Hot leads", "Tech network"). Membership is stored on the
// contact (Contact.lists), so filtering contacts by list is a single indexed query.
const listSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: [true, "List name is required"], trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 200, default: "" },
  },
  { timestamps: true }
);

listSchema.index({ userId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model("List", listSchema);
