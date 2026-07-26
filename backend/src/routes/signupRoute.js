const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../../database/databasePG.js");

const router = express.Router();

router.post("/", async (req,res) => {
    const phone = String(req.body.phone || "").trim();
    const password = String(req.body.password || "");
    const name = String(req.body.name || "").trim();

    if (!/^[89]\d{7}$/.test(phone)) {
        return res.status(400).json({
            message: "Phone number must be 8 digits and start with 8 or 9",
        });
    }

    if (
        password.length < 8 ||
        !/\d/.test(password) ||
        !/[a-zA-Z]/.test(password) ||
        !/[!@#$%^&*]/.test(password)
    ) {
        return res.status(400).json({
            message: "Password must contain at least 8 characters, including letters, numbers, and symbols",
        });
    }

    if (!name || name.length > 30) {
        return res.status(400).json({
            message: "Name must be between 1 and 30 characters",
        });
    }

    try {
        //check if phone already exists
        const existingMember = await pool.query("SELECT id FROM members where phone = $1", [phone]);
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
            `INSERT INTO members (phone, name, password)
             VALUES ($1, $2, $3)
             RETURNING id, phone, name, balance, points, membership_tier, created_at`,
            [phone, name, hashedPassword]
        );
        //success response
        return res.status(201).json({
            message: `Phone number ${phone} Signup successful`,
            member: result.rows[0]
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: "That phone number is already registered",
            });
        }

        console.error(error);
        return res.status(500).json({
            message: "Error connecting to database (Signup - Check Existing)",
        });
        
    }
});

module.exports = router;
