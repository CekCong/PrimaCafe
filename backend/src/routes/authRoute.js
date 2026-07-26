const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../../database/databasePG.js");
const {
    clearSession,
    createSession,
    requireMember,
} = require("../middleware/auth");

const router = express.Router();

router.post("/", async (req, res) => {
    const phone = String(req.body.phone || "").trim();
    const password = String(req.body.password || "");

    if (!/^[89]\d{7}$/.test(phone) || !password) {
        return res.status(400).json({
            message: "Enter a valid phone number and password",
        });
    }

    try {
        const result = await pool.query("SELECT * FROM members where phone = $1", [phone]);

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid phone number or password",
            });
        }

        const member = result.rows[0];
        
        const isPasswordMatch = await bcrypt.compare(password, member.password);

        if (!isPasswordMatch) {
            return res.status(401).json({
                message: "Invalid phone number or password",
            });
        }

        createSession(res, {
            type: "member",
            memberId: member.id,
        });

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

router.get("/session", ...requireMember, async (req, res) => {
    try {
        const result = await pool.query(
            `
            SELECT id, phone, name, balance, points, membership_tier, created_at
            FROM members
            WHERE id = $1
            `,
            [req.auth.memberId]
        );

        if (result.rows.length === 0) {
            clearSession(res);
            return res.status(401).json({ message: "Account no longer exists" });
        }

        return res.json({ member: result.rows[0] });
    } catch (error) {
        console.error("Member session error:", error);
        return res.status(500).json({ message: "Unable to restore session" });
    }
});

router.post("/logout", (req, res) => {
    clearSession(res);
    return res.status(204).end();
});

module.exports = router;
