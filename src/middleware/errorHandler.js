function notFoundHandler(req, res) {
  res.status(404).json({ message: "Route not found." });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  console.error(error);
  return res.status(error.status || 500).json({
    message: error.message || "Internal server error.",
  });
}

module.exports = { notFoundHandler, errorHandler };
