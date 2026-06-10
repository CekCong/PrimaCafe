const express = require("express");
const router = express.Router();
const products = require("../../database/databasePG");  //data from databasePG.js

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

router.get("/:id", async (req, res) => {
    try {
        const result = await products.query("SELECT * FROM Products WHERE id = $1", [Number(req.params.id)]); //parameter placehold to prevent SQL injection
        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: "Error fetching product" });
    }
    res.json(result.rows[0]);
});

module.exports = router;