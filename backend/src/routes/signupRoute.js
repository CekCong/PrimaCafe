const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../../database/databasePG.js");

const router = express.Router();

router.post("/", async (req,res) => {
    const { phone, password, name } = req.body;

    try {
        //check if phone already exists
        const existingMember = await pool.query("SELECT * FROM members where phone = $1", [phone]);
        if (existingMember.rows.length > 0) {
            return res.status(409).json({
                message: `Phone number ${phone} already registered`,
            });
        }
        //if ohone number is unique, proceed to hash password and insert into database
        //hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        //insert into database
        const result = await pool.query(
            "INSERT INTO members (phone, name, password) VALUES ($1, $2, $3) RETURNING *",
            [phone, name, hashedPassword]
        );
        //success response
        return res.status(201).json({
            message: `Phone number ${phone} Signup successful`,
            member: result.rows[0]
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Error connecting to database (Signup - Check Existing)",
        });
        
    }
});

module.exports = router;