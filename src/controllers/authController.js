const validator = require("validator");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const PasswordResetToken = require("../models/PasswordResetToken");
const { env } = require("../config/env");
const { validatePasswordStrength } = require("../utils/passwordPolicy");
const {
  createAccessToken,
  createRefreshToken,
  verifyRefreshToken,
  generateJti,
} = require("../utils/jwt");
const { createResetToken, hashToken } = require("../utils/crypto");
const { sendMail } = require("../utils/mailer");

const REFRESH_COOKIE_NAME = "refreshToken";

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: "strict",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function badRequest(res, message, details) {
  return res.status(400).json({ message, details });
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

async function persistRefreshToken({ userId, jti, req, expiresAt }) {
  await RefreshToken.create({
    userId,
    jti,
    expiresAt,
    userAgent: req.get("user-agent") || "",
    ipAddress: req.ip || "",
  });
}

async function issueTokenPair(res, req, user) {
  const jti = generateJti();
  const refreshToken = createRefreshToken(user, jti);
  const decoded = verifyRefreshToken(refreshToken);

  await persistRefreshToken({
    userId: user._id,
    jti,
    req,
    expiresAt: new Date(decoded.exp * 1000),
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  return {
    accessToken: createAccessToken(user),
    user: {
      id: user._id,
      email: user.email,
    },
  };
}

async function register(req, res) {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || "");

  if (!validator.isEmail(email)) {
    return badRequest(res, "A valid email address is required.");
  }

  const policyErrors = validatePasswordStrength(password);
  if (policyErrors.length > 0) {
    return badRequest(res, "Password does not meet requirements.", policyErrors);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: "Email already registered." });
  }

  const user = new User({ email, passwordHash: "pending" });
  await user.setPassword(password);
  await user.save();

  const payload = await issueTokenPair(res, req, user);
  return res.status(201).json(payload);
}

async function login(req, res) {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || "");

  if (!validator.isEmail(email) || !password) {
    return badRequest(res, "Email and password are required.");
  }

  const user = await User.findOne({ email });

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  const payload = await issueTokenPair(res, req, user);
  return res.json(payload);
}

async function refresh(req, res) {
  const oldToken = req.cookies[REFRESH_COOKIE_NAME];

  if (!oldToken) {
    return res.status(401).json({ message: "Refresh token is missing." });
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(oldToken);
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired refresh token." });
  }

  if (decoded.type !== "refresh") {
    return res.status(401).json({ message: "Invalid refresh token." });
  }

  const tokenDoc = await RefreshToken.findOne({
    jti: decoded.jti,
    userId: decoded.sub,
    revokedAt: null,
  });

  if (!tokenDoc || tokenDoc.expiresAt.getTime() < Date.now()) {
    return res.status(401).json({ message: "Refresh token is no longer valid." });
  }

  const user = await User.findById(decoded.sub);
  if (!user || user.tokenVersion !== decoded.tokenVersion) {
    return res.status(401).json({ message: "Session expired. Please log in again." });
  }

  tokenDoc.revokedAt = new Date();
  await tokenDoc.save();

  const payload = await issueTokenPair(res, req, user);
  return res.json(payload);
}

async function logout(req, res) {
  const refreshToken = req.cookies[REFRESH_COOKIE_NAME];

  if (refreshToken) {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      await RefreshToken.updateOne(
        { jti: decoded.jti, userId: decoded.sub, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    } catch (error) {
      // Token may already be expired or malformed; clear cookie regardless.
    }
  }

  res.clearCookie(REFRESH_COOKIE_NAME, {
    ...getRefreshCookieOptions(),
    maxAge: undefined,
  });

  return res.status(204).send();
}

async function me(req, res) {
  return res.json({
    user: {
      id: req.authUser._id,
      email: req.authUser.email,
    },
  });
}

async function changePassword(req, res) {
  const currentPassword = String(req.body.currentPassword || "");
  const newPassword = String(req.body.newPassword || "");

  if (!currentPassword || !newPassword) {
    return badRequest(res, "Current password and new password are required.");
  }

  const policyErrors = validatePasswordStrength(newPassword);
  if (policyErrors.length > 0) {
    return badRequest(res, "New password does not meet requirements.", policyErrors);
  }

  const user = await User.findById(req.authUser._id);
  if (!user || !(await user.comparePassword(currentPassword))) {
    return res.status(401).json({ message: "Current password is incorrect." });
  }

  await user.setPassword(newPassword);
  user.tokenVersion += 1;
  await user.save();

  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  res.clearCookie(REFRESH_COOKIE_NAME, {
    ...getRefreshCookieOptions(),
    maxAge: undefined,
  });

  return res.json({ message: "Password changed successfully. Please log in again." });
}

async function forgotPassword(req, res) {
  const email = normalizeEmail(req.body.email);

  if (!validator.isEmail(email)) {
    return badRequest(res, "A valid email address is required.");
  }

  const user = await User.findOne({ email });

  if (!user) {
    return res.json({ message: "If this email exists, a reset link has been sent." });
  }

  await PasswordResetToken.deleteMany({ userId: user._id, usedAt: null });

  const { rawToken, tokenHash } = createResetToken();
  const expiresAt = new Date(Date.now() + env.resetTokenTtlMinutes * 60 * 1000);

  await PasswordResetToken.create({
    userId: user._id,
    tokenHash,
    expiresAt,
  });

  const resetLink = `${env.appBaseUrl}/reset-password.html?token=${rawToken}&email=${encodeURIComponent(user.email)}`;

  await sendMail({
    to: user.email,
    subject: "Password reset instructions",
    text: `You requested a password reset. Open this link: ${resetLink}`,
    html: `<p>You requested a password reset.</p><p><a href="${resetLink}">Reset your password</a></p>`,
  });

  return res.json({ message: "If this email exists, a reset link has been sent." });
}

async function resetPassword(req, res) {
  const email = normalizeEmail(req.body.email);
  const token = String(req.body.token || "");
  const newPassword = String(req.body.newPassword || "");

  if (!validator.isEmail(email) || !token || !newPassword) {
    return badRequest(res, "Email, token, and new password are required.");
  }

  const policyErrors = validatePasswordStrength(newPassword);
  if (policyErrors.length > 0) {
    return badRequest(res, "New password does not meet requirements.", policyErrors);
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ message: "Invalid or expired reset token." });
  }

  const tokenHash = hashToken(token);
  const resetDoc = await PasswordResetToken.findOne({
    userId: user._id,
    tokenHash,
    usedAt: null,
  });

  if (!resetDoc || resetDoc.expiresAt.getTime() < Date.now()) {
    return res.status(400).json({ message: "Invalid or expired reset token." });
  }

  await user.setPassword(newPassword);
  user.tokenVersion += 1;
  await user.save();

  resetDoc.usedAt = new Date();
  await resetDoc.save();

  await PasswordResetToken.deleteMany({ userId: user._id, usedAt: null });
  await RefreshToken.updateMany(
    { userId: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  return res.json({ message: "Password reset successful. You can now log in." });
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
  changePassword,
  forgotPassword,
  resetPassword,
};
