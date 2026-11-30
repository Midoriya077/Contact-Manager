const express = require("express");
const multer = require("multer");
const cloudinary = require("cloudinary").v2; // reads CLOUDINARY_URL from the environment automatically
const asyncHandler = require("../middleware/asyncHandler");
const { HttpError } = require("../middleware/errorHandler");

const router = express.Router();

// Photos go to Cloudinary, never to this server's disk (free hosts wipe their disk on every redeploy).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const ok = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype);
    cb(ok ? null : new HttpError(400, "Only JPG, PNG, WebP or GIF images are allowed"), ok);
  },
});

const enabled = () => Boolean(cloudinary.config().cloud_name);

// GET /api/uploads/status - the form uses this to decide whether to show the upload button
router.get("/status", (req, res) => res.json({ enabled: enabled() }));

// POST /api/uploads/photo  (multipart, field "photo") -> { url }
router.post("/photo", upload.single("photo"), asyncHandler(async (req, res) => {
  if (!enabled()) throw new HttpError(501, "Photo upload is not set up on this server. Paste an image link instead.");
  if (!req.file) throw new HttpError(400, "Choose an image to upload");

  const url = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "musubi-crm/contacts",
        resource_type: "image",
        transformation: [{ width: 400, height: 400, crop: "fill", gravity: "auto" }],
      },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(req.file.buffer);
  });

  res.status(201).json({ url });
}));

module.exports = router;
