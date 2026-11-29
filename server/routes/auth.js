const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const asyncHandler = require("../middleware/asyncHandler");
const { HttpError } = require("../middleware/errorHandler");
const { signToken, requireAuth } = require("../middleware/auth");
const { check, registerRules, loginRules } = require("../middleware/validate");

const router = express.Router();
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

// POST /api/auth/register
router.post("/register", registerRules, check, asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.findOne({ email: email.toLowerCase() })) throw new HttpError(409, "An account with this email already exists");
  const passwordHash = await bcrypt.hash(password, 10); // salted hash, never store the password itself
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}));

// POST /api/auth/login
router.post("/login", loginRules, check, asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  const ok = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!ok) throw new HttpError(401, "Wrong email or password"); // same message for both cases on purpose
  res.json({ token: signToken(user), user: publicUser(user) });
}));

// GET /api/auth/me - who am I (used to restore the session on page load)
router.get("/me", requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw new HttpError(401, "Account not found");
  res.json(publicUser(user));
}));

module.exports = router;
