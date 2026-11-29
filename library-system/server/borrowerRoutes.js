// ==========================================
// Borrower routes - all start with /api/borrower
// (Rythem's file)
// ==========================================

const express = require("express");
const bcrypt = require("bcrypt");
const db = require("./db");

const router = express.Router();

// POST /api/borrower/login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required." });
        }

        // TODO: find the borrower by email in the Borrower table
        // TODO: compare the password with bcrypt.compare(...)
        // TODO: save req.session.borrowerId

        res.json({ message: "Login successful." });
    } catch (error) {
        res.status(500).json({ message: "Server error during login." });
    }
});

module.exports = router;
