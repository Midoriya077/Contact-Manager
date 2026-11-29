// Wraps an async route so any thrown error reaches the error-handling middleware
// (removes the need for try/catch inside every route).
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
