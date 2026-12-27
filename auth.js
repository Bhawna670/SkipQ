const express = require("express");
const bcrypt = require("bcryptjs");
const cookieSession = require("cookie-session");

module.exports = function (db) {
  const router = express.Router();

  router.use(cookieSession({
    name: "skipq",
    keys: [process.env.SESSION_SECRET],
    maxAge: 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: "lax"
  }));

  router.post("/register", async function (req, res) {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");
    if (username.length < 3 || username.length > 50 || password.length < 6) {
      return res.status(400).json({ error: "Username needs 3+ characters, password 6+" });
    }
    try {
      const hash = await bcrypt.hash(password, 10);
      await db.query("INSERT INTO users (username, password_hash) VALUES (?, ?)", [username, hash]);
      req.session.username = username;
      req.session.role = "user";
      res.json({ role: "user" });
    } catch (err) {
      console.error(err);
      res.status(400).json({ error: err.code === "ER_DUP_ENTRY" ? "Username already taken" : "Could not register" });
    }
  });

  router.post("/login", async function (req, res) {
    try {
      const [rows] = await db.query("SELECT * FROM users WHERE username = ?", [String(req.body.username || "").trim()]);
      const ok = rows.length > 0 && await bcrypt.compare(String(req.body.password || ""), rows[0].password_hash);
      if (!ok) return res.status(401).json({ error: "Wrong username or password" });
      req.session.username = rows[0].username;
      req.session.role = rows[0].role;
      res.json({ role: rows[0].role });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Login failed" });
    }
  });

  router.post("/logout", function (req, res) {
    req.session = null;
    res.json({});
  });

  router.get("/me", function (req, res) {
    res.json({ username: req.session.username, role: req.session.role });
  });

  // only logged-in users can order
  router.use("/order", function (req, res, next) {
    if (!req.session.username) return res.status(401).json({ error: "Please log in to order" });
    req.body.name = req.session.username;
    next();
  });

  // only admin can read reports
  router.use(["/report", "/rules"], function (req, res, next) {
    if (req.session.role !== "admin") return res.status(403).json({ error: "Admin only" });
    next();
  });

  return router;
};