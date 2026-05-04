const User = require("../models/User");
const { verifyAccessToken } = require("../utils/jwt");

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ message: "Authentication required." });
    }

    const payload = verifyAccessToken(token);

    if (payload.type !== "access") {
      return res.status(401).json({ message: "Invalid access token." });
    }

    const user = await User.findById(payload.sub).select("_id email tokenVersion");

    if (!user || user.tokenVersion !== payload.tokenVersion) {
      return res.status(401).json({ message: "Session expired. Please log in again." });
    }

    req.authUser = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired access token." });
  }
}

module.exports = { requireAuth };
