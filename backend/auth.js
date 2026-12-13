import crypto from "node:crypto"; // Crytographic purposes as we handle user tokens and also my Oauth app secret
import express from "express";

const { GH_CLIENT_ID, GH_CLIENT_SECRET, SESSION_SECRET, FRONTEND_URL } = process.env;
const isProd = process.env.NODE_ENV === "production";
const router = express.Router();

const hmac = (s) => crypto.createHmac("sha256", SESSION_SECRET).update(s).digest("base64url");

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${hmac(body)}`;
}

function verify(token) {
  const [body, sig] = (token || "").split(".");
  if (!body || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(hmac(body));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString());
  return data.exp > Date.now() / 1000 ? data : null; // token expiration 
}

function readCookie(req, name) {
  const hit = (req.headers.cookie || "").split("; ").find((c) => c.startsWith(`${name}=`));
  return hit ? hit.slice(name.length + 1) : null;
}

const callbackUrl = (req) => {
   const origin = isProd ? FRONTEND_URL : `${req.protocol}://${req.get("host")}`;
   return `${origin}/api/auth/github/callback`;
};

router.get("/github/login", (req, res) => {
  const state = crypto.randomBytes(16).toString("hex");
  res.cookie("gh_state", state, {
    httpOnly: true, secure: isProd, sameSite: "lax", maxAge: 10 * 60 * 1000, path: "/api/auth",
  });
  const params = new URLSearchParams({
    client_id: GH_CLIENT_ID,
    redirect_uri: callbackUrl(req),
    state,
  });
  res.redirect(`https://github.com/login/oauth/authorize?${params}`);
});

router.get("/github/callback", async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || !state || state !== readCookie(req, "gh_state")) {
      return res.status(400).send("Bad state");
    }
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: GH_CLIENT_ID,
        client_secret: GH_CLIENT_SECRET,
        code,
        redirect_uri: callbackUrl(req),
      }),
    });
    const { access_token } = await tokenRes.json();
    if (!access_token) return res.status(401).send("GitHub sign-in failed");

    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${access_token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "profile-card",
      },
    });
    const { login } = await userRes.json();

    const token = sign({ login, exp: Math.floor(Date.now() / 1000) + 12 * 3600 });
    res.clearCookie("gh_state", { path: "/api/auth" });
    res.redirect(`${FRONTEND_URL}/#token=${encodeURIComponent(token)}`);
  } catch (err) {
    console.error(err);
    res.status(500).send("Sign-in error");
  }
});

export function authenticate(req, _res, next) {
  const m = /^Bearer (.+)$/.exec(req.headers.authorization || "");
  req.user = m ? verify(m[1]) : null;
  next();
}

export const isOwner = (req, login) =>
  !!req.user && req.user.login.toLowerCase() === String(login).toLowerCase();

router.get("/me", (req, res) =>
  req.user ? res.json({ login: req.user.login }) : res.status(401).end()
);

export { router };