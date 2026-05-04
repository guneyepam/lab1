const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { env } = require("../config/env");

function createAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      tokenVersion: user.tokenVersion,
      type: "access",
    },
    env.accessSecret,
    { expiresIn: env.accessTtl }
  );
}

function createRefreshToken(user, jti) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      tokenVersion: user.tokenVersion,
      jti,
      type: "refresh",
    },
    env.refreshSecret,
    { expiresIn: env.refreshTtl }
  );
}

function generateJti() {
  return crypto.randomUUID();
}

function verifyAccessToken(token) {
  return jwt.verify(token, env.accessSecret);
}

function verifyRefreshToken(token) {
  return jwt.verify(token, env.refreshSecret);
}

module.exports = {
  createAccessToken,
  createRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  generateJti,
};
