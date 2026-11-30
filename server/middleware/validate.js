const { body, query, param, validationResult } = require("express-validator");

// Runs after the rule arrays below: replies 400 with the first message plus the full list
const check = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  res.status(400).json({ message: errors[0].message, errors });
};

const SENTIMENTS = ["hesitant", "neutral", "positive", "champion"];
const TYPES = ["call", "email", "meeting"];
const DAY = /^\d{4}-\d{2}-\d{2}$/;

// optional text field; rejecting non-strings blocks NoSQL injection like { "$ne": "" }
const text = (field, max = 100) =>
  body(field).optional({ values: "falsy" }).isString().withMessage(field + " must be text").trim().isLength({ max }).withMessage(field + " is too long");

const idRule = [param("id").isMongoId().withMessage("Invalid id")];

// ---------- auth ----------
const registerRules = [
  body("name").isString().trim().notEmpty().withMessage("Name is required").isLength({ max: 60 }).withMessage("Name is too long"),
  body("email").isString().trim().isEmail().withMessage("Enter a valid email address"),
  body("password")
    .isString().withMessage("Password is required")
    .isLength({ min: 8, max: 72 }).withMessage("Password must be 8 to 72 characters")
    .matches(/[A-Za-z]/).withMessage("Password needs at least one letter")
    .matches(/\d/).withMessage("Password needs at least one number"),
];

const loginRules = [
  body("email").isString().trim().isEmail().withMessage("Enter a valid email address"),
  body("password").isString().notEmpty().withMessage("Password is required"),
];

// ---------- contacts ----------
const contactRules = [
  body("firstName").isString().withMessage("First name is required").trim().notEmpty().withMessage("First name is required").isLength({ max: 100 }).withMessage("First name is too long"),
  text("lastName"),
  text("company"),
  text("designation"),
  body("email").optional({ values: "falsy" }).isString().trim().isEmail().withMessage("Enter a valid email address"),
  body("phone")
    .optional({ values: "falsy" })
    .isString().trim()
    .matches(/^[0-9+\-()\s]{7,20}$/)
    .withMessage("Enter a valid phone number (7-20 digits)"),
  body("photoUrl").optional({ values: "falsy" }).isString().trim().isURL().withMessage("Photo must be a valid URL"),
  body("tags").optional().isArray({ max: 10 }).withMessage("Tags must be a list of up to 10"),
  body("tags.*").optional().isString().trim().isLength({ max: 30 }).withMessage("A tag is too long"),
];

const listRules = [
  query("page").optional().isInt({ min: 1 }).withMessage("page must be 1 or more"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be between 1 and 100"),
  query("sort")
    .optional()
    .matches(/^-?(firstName|lastName|company|designation|createdAt|updatedAt)$/)
    .withMessage("Invalid sort field"),
  query(["search", "tag", "company"]).optional().isString().withMessage("Invalid filter value"),
  query("list").optional({ values: "falsy" }).isMongoId().withMessage("Invalid list"),
];

const bulkRules = [
  body("ids").isArray({ min: 1, max: 100 }).withMessage("Select between 1 and 100 contacts"),
  body("ids.*").isMongoId().withMessage("Invalid id in selection"),
  body("action").isIn(["trash", "restore", "favourite"]).withMessage("Unknown bulk action"),
];

// ---------- lists ----------
const groupRules = [
  body("name").isString().withMessage("List name is required").trim().notEmpty().withMessage("List name is required").isLength({ max: 60 }).withMessage("List name is too long (60 characters max)"),
  body("description").optional({ values: "falsy" }).isString().trim().isLength({ max: 200 }).withMessage("Description is too long (200 characters max)"),
];

const membershipRules = [
  body("ids").isArray({ min: 1, max: 100 }).withMessage("Select between 1 and 100 contacts"),
  body("ids.*").isMongoId().withMessage("Invalid id in selection"),
  body("action").isIn(["add", "remove"]).withMessage("Action must be add or remove"),
];

// ---------- interactions ----------
const interactionRules = [
  body("note").isString().withMessage("Note is required").trim().notEmpty().withMessage("Note is required").isLength({ max: 2000 }).withMessage("Note is too long"),
  body("type").optional().isIn(TYPES).withMessage("Type must be call, email or meeting"),
  body("subject").optional({ values: "falsy" }).isString().trim().isLength({ max: 120 }).withMessage("Subject is too long (120 characters max)"),
  body("sentiment").optional({ values: "falsy" }).isIn(SENTIMENTS).withMessage("Invalid sentiment"),
  body("date").optional({ values: "falsy" }).isISO8601().withMessage("Date is invalid"),
  body("followUpDate").optional({ values: "falsy" }).isISO8601().withMessage("Follow-up date is invalid"),
];

const timelineRules = [
  query("from").optional({ values: "falsy" }).matches(DAY).withMessage("from must be YYYY-MM-DD"),
  query("to").optional({ values: "falsy" }).matches(DAY).withMessage("to must be YYYY-MM-DD"),
  query("type").optional({ values: "falsy" }).isIn(TYPES).withMessage("Invalid type"),
  query("sentiment").optional({ values: "falsy" }).isIn(SENTIMENTS).withMessage("Invalid sentiment"),
  query("search").optional().isString().withMessage("Invalid search"),
  query("limit").optional().isInt({ min: 1, max: 200 }).withMessage("limit must be between 1 and 200"),
];

const snoozeRules = [body("days").optional().isInt({ min: 1, max: 30 }).withMessage("days must be between 1 and 30")];

module.exports = {
  check, idRule, registerRules, loginRules, contactRules, listRules, bulkRules,
  groupRules, membershipRules, interactionRules, timelineRules, snoozeRules,
};
