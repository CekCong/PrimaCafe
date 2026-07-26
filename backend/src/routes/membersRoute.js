const express = require("express");
const pool = require("../../database/databasePG.js");
const {
  requireAuthentication,
  requireMemberOwner,
} = require("../middleware/auth");

const router = express.Router();

router.get(
  "/:memberId",
  requireAuthentication,
  requireMemberOwner(),
  async (req, res) => {
  const memberId = Number(req.params.memberId);

  if (!Number.isInteger(memberId) || memberId <= 0) {
    return res.status(400).json({ message: "Invalid member ID" });
  }

  try {
    const result = await pool.query(
      `
      SELECT id, phone, name, balance, points, membership_tier, created_at
      FROM members
      WHERE id = $1
      `,
      [memberId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Member not found" });
    }

    return res.json({ member: result.rows[0] });
  } catch (error) {
    console.error("Member refresh error:", error);
    return res.status(500).json({ message: "Failed to refresh member" });
  }
  }
);

module.exports = router;
