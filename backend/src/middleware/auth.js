const jwt = require("jsonwebtoken");

const SESSION_COOKIE = "prima_cafe_session";
const JWT_ISSUER = "prima-cafe-api";
const JWT_AUDIENCE = "prima-cafe-web";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 32) {
    const error = new Error("JWT_SECRET must contain at least 32 characters");
    error.code = "INVALID_JWT_SECRET";
    throw error;
  }

  return secret;
}

function cookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";
  const configuredSameSite = String(process.env.COOKIE_SAME_SITE || "lax").toLowerCase();
  const sameSite = ["lax", "strict", "none"].includes(configuredSameSite)
    ? configuredSameSite
    : "lax";

  return {
    httpOnly: true,
    secure: isProduction || sameSite === "none",
    sameSite,
    maxAge: 8 * 60 * 60 * 1000,
    path: "/",
  };
}

function createSession(res, identity) {
  const token = jwt.sign(identity, getJwtSecret(), {
    algorithm: "HS256",
    audience: JWT_AUDIENCE,
    issuer: JWT_ISSUER,
    expiresIn: "8h",
  });

  res.cookie(SESSION_COOKIE, token, cookieOptions());
}

function clearSession(res) {
  const options = cookieOptions();
  delete options.maxAge;
  res.clearCookie(SESSION_COOKIE, options);
}

function requireAuthentication(req, res, next) {
  const token = req.cookies?.[SESSION_COOKIE];

  if (!token) {
    return res.status(401).json({ message: "Sign in required" });
  }

  try {
    req.auth = jwt.verify(token, getJwtSecret(), {
      algorithms: ["HS256"],
      audience: JWT_AUDIENCE,
      issuer: JWT_ISSUER,
    });
    return next();
  } catch (error) {
    clearSession(res);

    if (error.code === "INVALID_JWT_SECRET") {
      console.error(error.message);
      return res.status(500).json({ message: "Authentication is not configured" });
    }

    return res.status(401).json({ message: "Session expired. Sign in again" });
  }
}

function requireRole(role) {
  return [
    requireAuthentication,
    (req, res, next) => {
      if (req.auth?.type !== role) {
        return res.status(403).json({ message: "You do not have permission" });
      }

      return next();
    },
  ];
}

const requireMember = requireRole("member");
const requireStaff = requireRole("staff");

function requireMemberOwner(parameterName = "memberId") {
  return (req, res, next) => {
    if (req.auth?.type === "staff") {
      return next();
    }

    const requestedMemberId = Number(req.params[parameterName]);
    if (req.auth?.type !== "member" || req.auth.memberId !== requestedMemberId) {
      return res.status(403).json({ message: "You do not have permission" });
    }

    return next();
  };
}

module.exports = {
  clearSession,
  createSession,
  getJwtSecret,
  requireAuthentication,
  requireMember,
  requireMemberOwner,
  requireStaff,
};
