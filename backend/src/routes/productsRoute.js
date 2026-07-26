const express = require("express");
const router = express.Router();
const products = require("../../database/databasePG");  //data from databasePG.js
const { requireStaff } = require("../middleware/auth");

//Get all products
router.get("/products", async (req, res) => {
    try {
        const result = await products.query("SELECT * FROM Products"); 
        res.json(result.rows); // Return in JSON
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Error fetching products" });
    }
});

router.get("/products/:id", async (req, res) => {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ message: "Invalid product ID" });
    }

    try {
        const result = await products.query("SELECT * FROM Products WHERE id = $1", [productId]); //parameter placehold to prevent SQL injection
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Error fetching product" });
    }
});

router.patch("/products/:id/availability", ...requireStaff, async (req, res) => {
    const productId = Number(req.params.id);
    const { availability } = req.body;

    if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ message: "Invalid product ID" });
    }

    if (typeof availability !== "boolean") {
        return res.status(400).json({
            message: "Availability must be true or false",
        });
    }

    try {
        const result = await products.query(
            `
            UPDATE products
            SET availability = $1
            WHERE id = $2
            RETURNING id, name, description, price, image_url, availability, category
            `,
            [availability, productId],
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Product not found" });
        }

        return res.json({
            message: `${result.rows[0].name} is now ${availability ? "available" : "unavailable"}`,
            product: result.rows[0],
        });
    } catch (error) {
        console.error("Update product availability error:", error);
        return res.status(500).json({
            message: "Failed to update product availability",
        });
    }
});

module.exports = router;
