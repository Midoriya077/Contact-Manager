const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { HttpError } = require("./errorHandler");

// The token only carries the user id. It is signed with JWT_SECRET and expires in 7 days.
const signToken = (user) => jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: "7d" });

// Protects a route: reads "Authorization: Bearer <token>" and sets req.userId (an ObjectId).
// Every query then filters by req.userId, so users can only ever see their own data.
function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) return next(new HttpError(401, "Please sign in to continue"));
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = new mongoose.Types.ObjectId(payload.sub);
    next();
  } catch (err) {
    next(new HttpError(401, "Your session has expired. Please sign in again."));
  }
}

module.exports = { signToken, requireAuth };
