const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../../database/databasePG.js");

const router = express.Router();

router.post("/", async (req, res) => {
    const { phone, password } = req.body;

    try {
        const result = await pool.query("SELECT * FROM members where phone = $1", [phone]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: `Phone number ${phone} not registered`,
            });
        }

        const member = result.rows[0];
        
        const isPasswordMatch = await bcrypt.compare(password, member.password);

        if (!isPasswordMatch) {
            return res.status(401).json({
                message: `Incorrect password for ${phone}`,
            });
        }

        return res.json({
            message: `Phone number ${phone} Login successful`,
            member: {
                id: member.id,
                phone: member.phone,
                name: member.name,
                balance: member.balance,
                points: member.points,
                membership_tier: member.membership_tier,
                created_at: member.created_at,
            },
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "Error connecting to database (Login)",
        });
    }
});

module.exports = router;