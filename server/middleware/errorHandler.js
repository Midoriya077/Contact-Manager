class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// 404 for unknown routes
const notFound = (req, res) => {
  res.status(404).json({ message: "Route not found: " + req.method + " " + req.originalUrl });
};

// One place that turns any error into a clean JSON response
const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || "Server error";

  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(", ");
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid " + err.path;
  } else if (err.code === 11000) {
    status = 409; // a unique index was violated
    message = err.keyPattern && err.keyPattern.name ? "A list with this name already exists" : "A contact with this email already exists";
  } else if (err.name === "MulterError") {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "File is too large" : "Upload failed: " + err.message;
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ message });
};

module.exports = { HttpError, notFound, errorHandler };
