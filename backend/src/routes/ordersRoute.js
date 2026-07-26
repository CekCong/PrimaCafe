const express = require("express");
const router = express.Router();
const pool = require("../../database/databasePG.js");
const { recordStaffAction } = require("../services/staffAudit");
const {
  requireAuthentication,
  requireMember,
  requireMemberOwner,
  requireStaff,
} = require("../middleware/auth");

// Get today's orders or the complete order list for the staff dashboard.
router.get("/staff", ...requireStaff, async (req, res) => {
  const scope = req.query.scope === "all" ? "all" : "today";
  const dateFilter =
    scope === "today"
      ? `WHERE o.created_at >= (
          date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Singapore')
          AT TIME ZONE 'Asia/Singapore'
        ) AT TIME ZONE 'UTC'
        AND o.created_at < (
          (date_trunc('day', CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Singapore') + INTERVAL '1 day')
          AT TIME ZONE 'Asia/Singapore'
        ) AT TIME ZONE 'UTC'`
      : "";

  try {
    const result = await pool.query(
      `
      SELECT
        o.id AS order_id,
        o.status,
        o.total_price AS total,
        o.created_at,
        o.payment_method,
        o.cash_received,
        o."change",
        m.id AS member_id,
        m.name AS member_name,
        m.phone AS member_phone,
        m.balance AS member_balance,
        COALESCE(
          json_agg(
            json_build_object(
              'product_id', oi.product_id,
              'name', p.name,
              'quantity', oi.quantity,
              'price', oi.price
            )
            ORDER BY oi.id
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items
      FROM orders o
      JOIN members m ON m.id = o.member_id
      LEFT JOIN order_items oi ON oi.order_id = o.id
      LEFT JOIN products p ON p.id = oi.product_id
      ${dateFilter}
      GROUP BY o.id, m.id
      ORDER BY o.created_at DESC, o.id DESC
      `
    );

    return res.json(result.rows);
  } catch (error) {
    console.error("Fetch staff orders error:", error);
    return res.status(500).json({ message: "Failed to fetch orders" });
  }
});

// Pay for an order with cash or the customer's account credit.
router.post("/:orderId/pay", ...requireStaff, async (req, res) => {
  const orderId = Number(req.params.orderId);
  const paymentMethod = String(req.body.payment_method || "").trim();

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order ID" });
  }

  if (!["cash", "credit"].includes(paymentMethod)) {
    return res.status(400).json({
      message: "Payment method must be cash or credit",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      `
      SELECT id, member_id, total_price, status, payment_method
      FROM orders
      WHERE id = $1
      FOR UPDATE
      `,
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found" });
    }

    const order = orderResult.rows[0];

    if (order.status === "Paid" || order.payment_method !== null) {
      await client.query("ROLLBACK");
      return res.status(409).json({ message: "Order has already been paid" });
    }

    const totalCents = Math.round(Number(order.total_price) * 100);
    let cashReceivedCents = null;
    let changeCents = null;
    let memberResult;

    if (paymentMethod === "cash") {
      const cashReceivedText = String(req.body.cash_received ?? "").trim();

      if (!/^\d+(\.\d{1,2})?$/.test(cashReceivedText)) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          message: "Enter a valid cash amount with up to 2 decimal places",
        });
      }

      cashReceivedCents = Math.round(Number(cashReceivedText) * 100);

      if (
        !Number.isSafeInteger(cashReceivedCents) ||
        cashReceivedCents <= 0 ||
        cashReceivedCents > 9999999999
      ) {
        await client.query("ROLLBACK");
        return res.status(400).json({ message: "Enter a valid cash amount" });
      }

      if (cashReceivedCents < totalCents) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          message: `Cash received is $${((totalCents - cashReceivedCents) / 100).toFixed(2)} short`,
        });
      }

      changeCents = cashReceivedCents - totalCents;
      memberResult = await client.query(
        `
        UPDATE members
        SET points = points + $1
        WHERE id = $2
        RETURNING balance
        `,
        [totalCents / 100, order.member_id]
      );
    } else {
      memberResult = await client.query(
        `
        UPDATE members
        SET balance = balance - $1,
            points = points + $1
        WHERE id = $2 AND balance >= $1
        RETURNING balance
        `,
        [totalCents / 100, order.member_id]
      );

      if (memberResult.rows.length === 0) {
        const balanceResult = await client.query(
          "SELECT balance FROM members WHERE id = $1",
          [order.member_id]
        );

        await client.query("ROLLBACK");

        if (balanceResult.rows.length === 0) {
          return res.status(404).json({ message: "Customer not found" });
        }

        return res.status(409).json({
          message: `Customer only has $${Number(balanceResult.rows[0].balance).toFixed(2)} credit`,
        });
      }
    }

    const paidOrderResult = await client.query(
      `
      UPDATE orders
      SET status = 'Paid',
          payment_method = $2,
          cash_received = $3,
          "change" = $4
      WHERE id = $1
      RETURNING
        id AS order_id,
        status,
        payment_method,
        cash_received,
        "change"
      `,
      [
        orderId,
        paymentMethod,
        cashReceivedCents === null ? null : cashReceivedCents / 100,
        changeCents === null ? null : changeCents / 100,
      ]
    );

    await recordStaffAction(client, req, {
      action: "record_order_payment",
      memberId: order.member_id,
      orderId,
      details: {
        payment_method: paymentMethod,
        cash_received:
          cashReceivedCents === null ? null : cashReceivedCents / 100,
        change: changeCents === null ? null : changeCents / 100,
        total: totalCents / 100,
      },
    });

    await client.query("COMMIT");

    return res.json({
      message:
        paymentMethod === "cash"
          ? `Cash payment accepted. Change: $${(changeCents / 100).toFixed(2)}`
          : "Account credit payment accepted",
      order: paidOrderResult.rows[0],
      payment_method: paymentMethod,
      cash_received:
        cashReceivedCents === null ? null : cashReceivedCents / 100,
      change: changeCents === null ? null : changeCents / 100,
      points_added: totalCents / 100,
      remaining_balance: Number(memberResult.rows[0].balance),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Order payment error:", error);
    return res.status(500).json({ message: "Failed to process payment" });
  } finally {
    client.release();
  }
});

// Update a non-payment order status from the staff dashboard.
router.patch("/:orderId/status", ...requireStaff, async (req, res) => {
  const orderId = Number(req.params.orderId);
  const allowedStatuses = ["Pending", "Served"];
  const { status } = req.body;

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: "Invalid order ID" });
  }

  if (!allowedStatuses.includes(status)) {
    return res
      .status(400)
      .json({ message: "Status must be Pending or Served" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      `
      SELECT id, member_id, total_price, status, payment_method
      FROM orders
      WHERE id = $1
      FOR UPDATE
      `,
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Order not found" });
    }

    const currentOrder = orderResult.rows[0];

    const hasRecordedPayment =
      currentOrder.payment_method !== null || currentOrder.status === "Paid";

    if (status === "Pending" && hasRecordedPayment) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "A paid order cannot be returned to Pending",
      });
    }

    if (status === "Served" && !hasRecordedPayment) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: "The order must be paid before it can be served",
      });
    }

    const result = await client.query(
      `
      UPDATE orders
      SET status = $1
      WHERE id = $2
      RETURNING id AS order_id, status
      `,
      [status, orderId]
    );

    await recordStaffAction(client, req, {
      action: "update_order_status",
      memberId: currentOrder.member_id,
      orderId,
      details: { from: currentOrder.status, to: status },
    });

    await client.query("COMMIT");

    return res.json({
      message: `Order marked as ${status}`,
      order: result.rows[0],
      points_added: 0,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Update order status error:", error);
    return res.status(500).json({ message: "Failed to update order status" });
  } finally {
    client.release();
  }
});

// Get a member's orders, newest first, including the products in each order.
router.get(
  "/member/:memberId",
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
      SELECT
        o.id AS order_id,
        o.status,
        o.total_price AS total,
        o.created_at,
        COALESCE(
          json_agg(
            json_build_object(
              'product_id', oi.product_id,
              'name', p.name,
              'quantity', oi.quantity,
              'price', oi.price
            )
            ORDER BY oi.id
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      LEFT JOIN products p ON p.id = oi.product_id
      WHERE o.member_id = $1
      GROUP BY o.id
      ORDER BY o.created_at DESC, o.id DESC
      `,
      [memberId]
    );

    return res.json(result.rows);
  } catch (error) {
    console.error("Fetch order history error:", error);
    return res.status(500).json({ message: "Failed to fetch order history" });
  }
  }
);


// CHECKOUT cart
router.post("/checkout", ...requireMember, async (req, res) => {
  const memberId = req.auth.memberId;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const cartResult = await client.query(
      `
      SELECT 
        ci.product_id,
        ci.quantity,
        p.name,
        p.price,
        p.availability
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.member_id = $1
      FOR UPDATE OF ci, p
      `,
      [memberId]
    );

    const cartItems = cartResult.rows;

    const unavailableItems = cartItems.filter(
      (item) => item.availability === false
    );

    if (unavailableItems.length > 0) {
      await client.query(
        `
        DELETE FROM cart_items
        WHERE member_id = $1 AND product_id = ANY($2::int[])
        `,
        [memberId, unavailableItems.map((item) => item.product_id)]
      );
      await client.query("COMMIT");
      return res.status(409).json({
        message: "Unavailable products were removed from your cart",
        removed_items: unavailableItems.map((item) => item.name),
      });
    }

    if (cartItems.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Cart is empty",
      });
    }

    const total = cartItems.reduce((sum, item) => {
      return sum + Number(item.price) * Number(item.quantity);
    }, 0);

    const orderResult = await client.query(
      `
      INSERT INTO orders (member_id, total_price, status)
      VALUES ($1, $2, 'Pending')
      RETURNING *
      `,
      [memberId, total]
    );

    const order = orderResult.rows[0];

    for (const item of cartItems) {
      await client.query(
        `
        INSERT INTO order_items (
          order_id,
          product_id,
          quantity,
          price
        )
        VALUES ($1, $2, $3, $4)
        `,
        [order.id, item.product_id, item.quantity, item.price]
      );
    }

    await client.query(
      `
      DELETE FROM cart_items
      WHERE member_id = $1
      `,
      [memberId]
    );

    await client.query("COMMIT");

    res.json({
      order: {
        order_id: order.id,
        status: order.status,
        total: order.total_price,
        items: cartItems,
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Checkout error:", error);

    res.status(500).json({
      message: "Checkout failed",
    });
  } finally {
    client.release();
  }
});


module.exports = router;
