const express = require("express");
const pool = require("../../database/databasePG.js");
const { recordStaffAction } = require("../services/staffAudit");

const router = express.Router();

const selectCustomer = `
  SELECT id, phone, name, balance, points, membership_tier, created_at
  FROM members
`;

router.get("/:phone", async (req, res) => {
  const phone = String(req.params.phone).trim();

  if (!/^[89]\d{7}$/.test(phone)) {
    return res.status(400).json({ message: "Enter a valid 8-digit phone number" });
  }

  try {
    const result = await pool.query(`${selectCustomer} WHERE phone = $1`, [phone]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }

    return res.json({ customer: result.rows[0] });
  } catch (error) {
    console.error("Staff customer lookup error:", error);
    return res.status(500).json({ message: "Failed to find customer" });
  }
});

router.post("/:memberId/deduct-points", async (req, res) => {
  const memberId = Number(req.params.memberId);
  const amount = Number(req.body.amount);

  if (!Number.isInteger(memberId) || memberId <= 0) {
    return res.status(400).json({ message: "Invalid customer ID" });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ message: "Enter a points amount above zero" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await client.query(
      `
      UPDATE members
      SET points = points - $1
      WHERE id = $2 AND points >= $1
      RETURNING id, phone, name, balance, points, membership_tier, created_at
      `,
      [amount, memberId]
    );

    if (result.rows.length === 0) {
      const customerResult = await client.query(
        "SELECT points FROM members WHERE id = $1",
        [memberId]
      );

      if (customerResult.rows.length === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({ message: "Customer not found" });
      }

      await client.query("ROLLBACK");
      return res.status(409).json({
        message: `Customer only has ${Number(customerResult.rows[0].points).toFixed(2)} points`,
      });
    }

    await recordStaffAction(client, req, {
      action: "deduct_points",
      memberId,
      details: { amount },
    });
    await client.query("COMMIT");

    return res.json({
      message: `${amount.toFixed(2)} points deducted`,
      customer: result.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Staff points deduction error:", error);
    return res.status(500).json({ message: "Failed to deduct points" });
  } finally {
    client.release();
  }
});

router.post("/:memberId/top-up-cash", async (req, res) => {
  const memberId = Number(req.params.memberId);
  const amountText = String(req.body.amount ?? "").trim();
  const amount = Number(amountText);

  if (!Number.isInteger(memberId) || memberId <= 0) {
    return res.status(400).json({ message: "Invalid customer ID" });
  }

  if (
    !/^\d+(\.\d{1,2})?$/.test(amountText) ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > 10000
  ) {
    return res.status(400).json({
      message: "Enter a cash amount from $0.01 to $10,000.00",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await client.query(
      `
      UPDATE members
      SET balance = balance + $1
      WHERE id = $2
      RETURNING id, phone, name, balance, points, membership_tier, created_at
      `,
      [amount, memberId]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Customer not found" });
    }

    await recordStaffAction(client, req, {
      action: "cash_credit_top_up",
      memberId,
      details: { amount },
    });
    await client.query("COMMIT");

    return res.json({
      message: `$${amount.toFixed(2)} cash credit added`,
      customer: result.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Staff cash top-up error:", error);
    return res.status(500).json({ message: "Failed to add cash credit" });
  } finally {
    client.release();
  }
});

router.patch("/:memberId", async (req, res) => {
  const memberId = Number(req.params.memberId);
  const phone = String(req.body.phone || "").trim();
  const name = String(req.body.name || "").trim();
  const membershipTier = String(req.body.membership_tier || "").trim();

  if (!Number.isInteger(memberId) || memberId <= 0) {
    return res.status(400).json({ message: "Invalid customer ID" });
  }

  if (!/^[89]\d{7}$/.test(phone)) {
    return res.status(400).json({ message: "Enter a valid 8-digit phone number" });
  }

  if (!name || name.length > 30) {
    return res.status(400).json({ message: "Name must be 1 to 30 characters" });
  }

  if (!["Bronze", "Silver", "Gold", "Platinum"].includes(membershipTier)) {
    return res.status(400).json({ message: "Invalid membership tier" });
  }

  try {
    const result = await pool.query(
      `
      UPDATE members
      SET phone = $1,
          name = $2,
          membership_tier = $3
      WHERE id = $4
      RETURNING id, phone, name, balance, points, membership_tier, created_at
      `,
      [phone, name, membershipTier, memberId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }

    return res.json({
      message: "Customer account updated",
      customer: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "Phone number is already in use" });
    }

    console.error("Staff customer update error:", error);
    return res.status(500).json({ message: "Failed to update customer" });
  }
});

module.exports = router;
