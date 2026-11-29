require("dotenv").config();
const mongoose = require("mongoose");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Copy .env.example to .env and set it.");
  process.exit(1);
}
if (process.env.NODE_ENV === "production" && process.env.JWT_SECRET.startsWith("change-me")) {
  console.error("Set a real JWT_SECRET before running in production.");
  process.exit(1);
}

const app = require("./app");

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/contact_crm";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => console.log("API running on http://localhost:" + PORT));
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
