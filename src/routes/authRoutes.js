const express = require("express");
const rateLimit = require("express-rate-limit");
const { asyncHandler } = require("../middleware/asyncHandler");
const { requireAuth } = require("../middleware/auth");
const authController = require("../controllers/authController");

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts. Please try again later." },
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." },
});

router.post("/register", resetLimiter, asyncHandler(authController.register));
router.post("/login", loginLimiter, asyncHandler(authController.login));
router.post("/refresh", asyncHandler(authController.refresh));
router.post("/logout", asyncHandler(authController.logout));
router.get("/me", requireAuth, asyncHandler(authController.me));
router.post(
  "/change-password",
  requireAuth,
  resetLimiter,
  asyncHandler(authController.changePassword)
);
router.post("/forgot-password", resetLimiter, asyncHandler(authController.forgotPassword));
router.post("/reset-password", resetLimiter, asyncHandler(authController.resetPassword));

module.exports = router;
