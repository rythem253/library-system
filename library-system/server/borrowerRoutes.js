// ==========================================
// Borrower routes - all start with /api/borrower
// (Rythem's file)
// ==========================================

const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("./db"); // better-sqlite3 connection (synchronous)

const router = express.Router();

const LOAN_PERIODS = {
    "T-BOOK": 30,
    "T-ELEC": 14,
    "T-ART": 7,
    "T-RES": 7
};

function formatDate(date) {
    return date.toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
}

function nextLoanId() {
    const row = db.prepare(
        "SELECT MAX(CAST(SUBSTR(LoanID, 3) AS INTEGER)) AS maxNum FROM Loan WHERE LoanID LIKE 'LN%'"
    ).get();
    return "LN" + ((row.maxNum || 5000) + 1);
}

function findUser(cardNumber) {
    return db.prepare("SELECT * FROM Borrower WHERE CardNumber = ?").get(cardNumber);
}

function requireLogin(req, res, next) {
    if (!req.session.borrowerId) {
        return res.status(401).json({ message: "Not logged in." });
    }
    next();
}

// Borrower login
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: "Username and password are required." });
        }

        // username is the card number sent from React
        const user = findUser(username);

        if (!user) {
            return res.status(401).json({ message: "Invalid card number or password." });
        }

        const passCheck = await bcrypt.compare(password, user.PasswordHash);
        if (!passCheck) {
            return res.status(401).json({ message: "Invalid card number or password." });
        }

        req.session.borrowerId = user.BorrowerID;
        res.json({ message: "Login successful.", cardNumber: user.CardNumber });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error during login" });
    }
});

// Borrower account info and current loans
router.get("/account", requireLogin, (req, res) => {
    try {
        const id = req.session.borrowerId;

        const name = db
            .prepare("SELECT FirstName, LastName, Email, Phone FROM Borrower WHERE BorrowerID = ?")
            .get(id);

        const checkout = db
            .prepare(`
                SELECT Item.ItemID, Item.Title, Item.Author, Item.CoverURL,
                       Loan.CheckoutDate, Loan.DueDate, Loan.RenewCount
                FROM Loan
                JOIN Item ON Loan.ItemID = Item.ItemID
                WHERE Loan.BorrowerID = ? AND Loan.ReturnDate IS NULL
            `)
            .all(id);

        res.json({ name, checkout });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

router.get("/hold", requireLogin, (req, res) => {
    try {
        const holds = db
            .prepare(`
                SELECT Item.Title, Item.Author, Item.CoverURL,
                       Hold.HoldID, Hold.ItemID, Hold.HoldDate, Hold.Status
                FROM Hold
                JOIN Item ON Hold.ItemID = Item.ItemID
                WHERE Hold.BorrowerID = ?
            `)
            .all(req.session.borrowerId);

        res.json(holds);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/wishlist", requireLogin, (req, res) => {
    try {
        const { title, author } = req.body;

        const holdDate = new Date().toISOString().slice(0, 10);

        const row = db.prepare("SELECT COUNT(*) AS total FROM Wishlist").get();
        const newId = "W" + (201 + row.total);

        const addWishlist = db.prepare(
            "Insert Into Wishlist(WishlistID, BorrowerID, Title, Author, RequestDate, Status) Values(?,?,?,?,?, 'Pending')"
        ).run(newId, req.session.borrowerId, title, author, holdDate);

        res.status(201).json({ WishlistID: newId });
    } catch {
        res.status(500).json({ message: "Item not found" });
    }
});

// Search items by title
router.get("/search", (req, res) => {
    try {
        const query = req.query.q || "";

        const items = db
            .prepare(`
                SELECT Item.*, ItemType.TypeName AS Type
                FROM Item
                JOIN ItemType ON Item.ItemTypeID = ItemType.ItemTypeID
                WHERE Item.Title LIKE ?
            `)
            .all(`%${query}%`);

        res.json(items);
    } catch (err) {
        console.error(err);
        res.status(401).json({ message: "Item not found" });
    }
});

// Display items
router.get("/display", (req, res) => {
    try {
        const items = db
            .prepare(`
                SELECT Item.*, ItemType.TypeName AS Type
                FROM Item
                JOIN ItemType ON Item.ItemTypeID = ItemType.ItemTypeID
            `)
            .all();

        res.json(items);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

// Authors list for the filter
router.get("/authors", (req, res) => {
    try {
        const authors = db
            .prepare("SELECT DISTINCT Author FROM Item WHERE Author IS NOT NULL AND Author != ''")
            .all();

        res.json(authors);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/hold", requireLogin, (req, res) => {
    try {
        const { itemId } = req.body;

        if (!itemId) {
            return res.status(400).json({ message: "Item ID is required." });
        }

        const holdId = "H" + Date.now();
        const holdDate = new Date().toISOString().slice(0, 10);

        const existing = db.prepare(
            "SELECT 1 FROM Hold WHERE BorrowerID = ? AND ItemID = ? AND Status = 'Active'"
        ).get(req.session.borrowerId, itemId);

        if (existing) {
            return res.status(409).json({ message: "You already have a hold on this item." });
        }

        db.prepare(`
            INSERT INTO Hold (HoldID, BorrowerID, ItemID, HoldDate, Status)
            VALUES (?, ?, ?, ?, 'Active')
        `).run(holdId, req.session.borrowerId, itemId, holdDate);

        res.status(201).json({ message: "Hold placed.", holdId, holdDate });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/checkout", requireLogin, (req, res) => {
    try {
        const { itemId } = req.body;

        if (!itemId) {
            return res.status(400).json({ message: "Item ID is required." });
        }

        const item = db.prepare("SELECT ItemTypeID FROM Item WHERE ItemID = ?").get(itemId);
        if (!item) {
            return res.status(404).json({ message: "Item not found." });
        }

        const loanId = nextLoanId();
        const checkoutDate = new Date();
        const dueDate = new Date(
            checkoutDate.getTime() + LOAN_PERIODS[item.ItemTypeID] * 24 * 60 * 60 * 1000
        );

        db.prepare(`
            INSERT INTO Loan (LoanID, BorrowerID, ItemID, CheckoutDate, DueDate, Status)
            VALUES (?, ?, ?, ?, ?, 'Active')
        `).run(
            loanId,
            req.session.borrowerId,
            itemId,
            formatDate(checkoutDate),
            formatDate(dueDate)
        );

        res.status(201).json({ message: "Hold placed.", itemId, dueDate: formatDate(dueDate) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
})


module.exports = router;