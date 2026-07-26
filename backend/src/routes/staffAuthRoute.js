const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../../database/databasePG.js");
const {
  clearSession,
  createSession,
  requireStaff,
} = require("../middleware/auth");

const router = express.Router();

router.post("/", async (req, res) => {
  const staffId = String(req.body.staff_id || "").trim();
  const password = String(req.body.password || "");

  if (!staffId || !password) {
    return res.status(400).json({ message: "Staff ID and password are required" });
  }

  try {
    const result = await pool.query(
      `
      SELECT staff_id, password, role_name
      FROM staff
      WHERE staff_id = $1
      `,
      [staffId]
    );

    const staff = result.rows[0];
    const passwordMatches = staff
      ? await bcrypt.compare(password, staff.password)
      : false;

    if (!staff || !passwordMatches) {
      return res.status(401).json({ message: "Invalid staff ID or password" });
    }

    createSession(res, {
      type: "staff",
      staffId: staff.staff_id,
      roleName: staff.role_name,
    });

    return res.json({
      message: "Staff login successful",
      staff: {
        staff_id: staff.staff_id,
        role_name: staff.role_name,
      },
    });
  } catch (error) {
    console.error("Staff login error:", error);
    return res.status(500).json({ message: "Unable to sign in" });
  }
});

router.get("/session", ...requireStaff, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT staff_id, role_name
      FROM staff
      WHERE staff_id = $1
      `,
      [req.auth.staffId]
    );

    if (result.rows.length === 0) {
      clearSession(res);
      return res.status(401).json({ message: "Staff account no longer exists" });
    }

    return res.json({ staff: result.rows[0] });
  } catch (error) {
    console.error("Staff session error:", error);
    return res.status(500).json({ message: "Unable to restore session" });
  }
});

router.post("/logout", (req, res) => {
  clearSession(res);
  return res.status(204).end();
});

module.exports = router;
