const express = require("express");
const pool = require("../../database/databasePG.js");

const router = express.Router();

//Synchronize a member's cart and remove products that became unavailable.
router.post("/sync", async (req, res) => {
  const memberId = req.auth.memberId;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const unavailableResult = await client.query(
      `
      SELECT cart_items.product_id, products.name
      FROM cart_items
      JOIN products ON cart_items.product_id = products.id
      WHERE cart_items.member_id = $1 AND products.availability = false
      `,
      [memberId]
    );

    if (unavailableResult.rows.length > 0) {
      await client.query(
        `
        DELETE FROM cart_items
        WHERE member_id = $1
          AND product_id = ANY($2::int[])
        `,
        [memberId, unavailableResult.rows.map((item) => item.product_id)]
      );
    }

    const result = await client.query(
      `
      SELECT 
        cart_items.product_id,
        products.name,
        products.price,
        cart_items.quantity
      FROM cart_items
      JOIN products
      ON cart_items.product_id = products.id
      WHERE cart_items.member_id = $1
      `,
      [memberId]
    );

    await client.query("COMMIT");

    return res.json({
      items: result.rows,
      removed_items: unavailableResult.rows.map((item) => item.name),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);

    return res.status(500).json({
      message: "Failed to fetch cart",
    });
  } finally {
    client.release();
  }
});

//set an item's cart quantity; quantity 0 removes it from the cart
router.patch("/item/quantity", async (req, res) => {
  const memberId = req.auth.memberId;
  const productId = Number(req.body.product_id);
  const quantity = Number(req.body.quantity);

  if (
    !Number.isInteger(productId) ||
    productId <= 0 ||
    !Number.isInteger(quantity) ||
    quantity < 0 ||
    quantity > 99
  ) {
    return res.status(400).json({ message: "Invalid cart item details" });
  }

  try {
    if (quantity === 0) {
      const result = await pool.query(
        `
        DELETE FROM cart_items
        WHERE member_id = $1 AND product_id = $2
        RETURNING product_id
        `,
        [memberId, productId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ message: "Cart item not found" });
      }

      return res.json({ message: "Item removed from cart", removed: true });
    }

    const result = await pool.query(
      `
      UPDATE cart_items
      SET quantity = $1
      WHERE member_id = $2
        AND product_id = $3
        AND EXISTS (
          SELECT 1
          FROM products
          WHERE products.id = $3 AND products.availability = true
        )
      RETURNING product_id, quantity
      `,
      [quantity, memberId, productId]
    );

    if (result.rows.length === 0) {
      const productResult = await pool.query(
        "SELECT availability FROM products WHERE id = $1",
        [productId]
      );

      if (
        productResult.rows.length > 0 &&
        productResult.rows[0].availability === false
      ) {
        await pool.query(
          "DELETE FROM cart_items WHERE member_id = $1 AND product_id = $2",
          [memberId, productId]
        );
        return res.status(409).json({
          message: "This product is unavailable and was removed from your cart",
          removed: true,
        });
      }

      return res.status(404).json({ message: "Cart item not found" });
    }

    return res.json({
      message: "Cart quantity updated",
      item: result.rows[0],
      removed: false,
    });
  } catch (error) {
    console.error("Update cart quantity error:", error);
    return res.status(500).json({ message: "Failed to update cart" });
  }
});

//add item to cart
router.post("/add", async (req,res) => {
  const memberId = req.auth.memberId;
  const productId = Number(req.body.product_id);
  const quantity = Number(req.body.quantity);

  if (
    !Number.isInteger(productId) ||
    productId <= 0 ||
    !Number.isInteger(quantity) ||
    quantity <= 0 ||
    quantity > 99
  ) {
    return res.status(400).json({ message: "Invalid cart item details" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const productResult = await client.query(
      "SELECT name, availability FROM products WHERE id = $1 FOR SHARE",
      [productId]
    );

    const memberResult = await client.query(
      "SELECT id FROM members WHERE id = $1",
      [memberId]
    );

    if (memberResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Member not found" });
    }

    if (productResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "Product not found" });
    }

    if (!productResult.rows[0].availability) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        message: `${productResult.rows[0].name} is currently unavailable`,
      });
    }

    // Serialize additions for the same member/product pair, even before the
    // database uniqueness migration has been applied.
    await client.query("SELECT pg_advisory_xact_lock($1, $2)", [
      memberId,
      productId,
    ]);

    //check if item already exists in cart
    const existingCartItem = await client.query(
      `
      SELECT * FROM cart_items
      WHERE member_id = $1
      AND product_id = $2
      `, [memberId, productId]
    );

    if (
      existingCartItem.rows.length > 0 &&
      Number(existingCartItem.rows[0].quantity) + quantity > 99
    ) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        message: "Cart quantity cannot exceed 99",
      });
    }
    //if item already exists, update quantity
    if (existingCartItem.rows.length > 0) {
      await client.query(
        `UPDATE cart_items
        SET quantity = quantity + $1
        WHERE member_id = $2
        AND product_id = $3
        `,[quantity, memberId, productId]
      )
    }
    //add item if it does not exist
    else {
      await client.query(
        `
        INSERT INTO cart_items
        (member_id, product_id, quantity)
        VALUES ($1, $2, $3)
        `,
        [memberId, productId, quantity]
      );
    }

    await client.query("COMMIT");

    return res.status(201).json(
      {message: "Item added to cart for member_id: " + memberId + " and product_id: " + productId}
    );
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    return res.status(500).json({
      message: "Error adding item to cart for member_id: " + memberId + " and product_id: " + productId,
    })
  } finally {
    client.release();
  }
}
);

module.exports = router;
