function notFound(req, res, next) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  const status = err.status || (err.name === "ValidationError" ? 400 : 500);
  if (process.env.NODE_ENV !== "test") {
    console.error(err);
  }
  res.status(status).json({
    message: err.message || "Internal Server Error",
    errors: err.errors || undefined
  });
}

module.exports = { notFound, errorHandler };
