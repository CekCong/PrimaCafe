const express = require("express");
const pool = require("../../database/databasePG.js");

const router = express.Router();

//get cart items for a member
router.get("/:phone", async (req, res) => {
  const { phone } = req.params;

  try {
    const result = await pool.query(
      `
      SELECT 
        cart_items.product_id,
        products.name,
        products.price,
        cart_items.quantity
      FROM cart_items
      JOIN products
      ON cart_items.product_id = products.id
      JOIN members
      ON cart_items.member_id = members.id
      WHERE members.phone = $1
      `,
      [phone]
    );

    return res.json(result.rows);
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Error connecting to database (Fetch Cart) for phone: " + phone,
    });
  }
});

//add item to cart
router.post("/add", async (req,res) => {
  const {member_id,product_id,quantity} =req.body;
  try {
    //check if item already exists in cart
    const existingCartItem = await pool.query(
      `
      SELECT * FROM cart_items
      WHERE member_id = $1
      AND product_id = $2
      `, [member_id, product_id]
    );
    //if item already exists, update quantity
    if (existingCartItem.rows.length > 0) {
      await pool.query(
        `UPDATE cart_items
        SET quantity = quantity + $1
        WHERE member_id = $2
        AND product_id = $3
        `,[quantity, member_id, product_id]
      )
    }
    //add item if it does not exist
    else {
      await pool.query(
        `
        INSERT INTO cart_items
        (member_id, product_id, quantity)
        VALUES ($1, $2, $3)
        `,
        [member_id, product_id, quantity]
      );
    }
    return res.status(201).json(
      {message: "Item added to cart for member_id: " + member_id + " and product_id: " + product_id}
    );
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Error adding item to cart for member_id: " + member_id + " and product_id: " + product_id,
    })
  }
}
);

module.exports = router;