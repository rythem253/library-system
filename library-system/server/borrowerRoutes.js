// ==========================================
// Borrower routes - all start with /api/borrower
// (Rythem's file)
// ==========================================

const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("./db");

const router = express.Router();

const LOAN_PERIODS = {
    "T-BOOK": 30,
    "T-ELEC": 14,
    "T-ART": 7,
    "T-RES": 7

};

const MAX_LOANS = 3;

function formatDate(date) {
    return date.toLocaleDateString("en-CA");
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

// Returns a message if the borrower may not borrow, or null if they can.
function borrowBlockReason(borrowerId) {
    const borrower = db
        .prepare("SELECT IsBanned, BlockedUntil FROM Borrower WHERE BorrowerID = ?")
        .get(borrowerId);

    if (!borrower) {
        return "Borrower not found.";
    }

    // Rule: banned borrowers cannot borrow
    if (borrower.IsBanned) {
        return "Your account is banned. Please contact a librarian.";
    }

    // Rule: blocked after a late return (dates are "YYYY-MM-DD", so text comparison works)
    if (borrower.BlockedUntil && borrower.BlockedUntil > formatDate(new Date())) {
        return `You cannot borrow until ${borrower.BlockedUntil} because of a late return.`;
    }

    // Rule: unpaid fines block borrowing
    const unpaid = db
        .prepare("SELECT COALESCE(SUM(Amount), 0) AS total FROM Fine WHERE BorrowerID = ? AND Status = 'Unpaid'")
        .get(borrowerId).total;

    if (unpaid > 0) {
        return `You have $${unpaid.toFixed(2)} in unpaid fines. Please pay them before borrowing.`;
    }

    return null;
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

//Get holds on account page
router.get("/hold", requireLogin, (req, res) => {
    try {
        const holds = db
            .prepare(`
                SELECT Item.Title, Item.Author, Item.CoverURL, Item.Status AS ItemStatus,
                       Hold.HoldID, Hold.ItemID, Hold.HoldDate, Hold.Status
                FROM Hold
                JOIN Item ON Hold.ItemID = Item.ItemID
                WHERE Hold.BorrowerID = ? AND Hold.Status = 'Active'
            `)
            .all(req.session.borrowerId);

        res.json(holds);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

//Adding a hold
router.post("/hold", requireLogin, (req, res) => {
    try {
        const { itemId } = req.body;
        const borrowerId = req.session.borrowerId;

        if (!itemId) {
            return res.status(400).json({ message: "Item ID is required." });
        }

        const borrower = db.prepare("SELECT IsBanned FROM Borrower WHERE BorrowerID = ?").get(borrowerId);
        if (borrower?.IsBanned) {
            return res.status(403).json({ message: "Your account is banned. Please contact a librarian." });
        }

        const item = db.prepare("SELECT Status FROM Item WHERE ItemID = ?").get(itemId);

        if (!item) {
            return res.status(404).json({ message: "Item not found." });
        }

        if (item.Status === "Available") {
            return res.status(409).json({ message: "This item is available. You can check it out instead." });
        }

        if (item.Status !== "CheckedOut") {
            return res.status(409).json({ message: "A hold can't be placed on this item." });
        }

        const hasLoan = db.prepare(
            "SELECT 1 FROM Loan WHERE ItemID = ? AND BorrowerID = ? AND Status = 'Active'"
        ).get(itemId, borrowerId);

        if (hasLoan) {
            return res.status(409).json({ message: "You already have this item checked out." });
        }

        const existing = db.prepare(
            "SELECT BorrowerID FROM Hold WHERE ItemID = ? AND Status = 'Active'"
        ).get(itemId);

        if (existing) {
            const message = existing.BorrowerID === borrowerId
                ? "You already have a hold on this item."
                : "Someone else already has a hold on this item.";
            return res.status(409).json({ message });
        }

        const holdId = "H" + Date.now();
        const holdDate = new Date().toISOString().slice(0, 10);


        db.prepare(`
            INSERT INTO Hold (HoldID, BorrowerID, ItemID, HoldDate, Status)
            VALUES (?, ?, ?, ?, 'Active')
        `).run(holdId, borrowerId, itemId, holdDate);

        res.status(201).json({ message: "Hold placed.", holdId, holdDate });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

//Add to wishlist
router.post("/wishlist", requireLogin, (req, res) => {
    try {
        const { title, author } = req.body;

        if (!title?.trim() || !author?.trim()) {
            return res.status(400).json({ message: "Title and author are required." });
        }

        const holdDate = new Date().toISOString().slice(0, 10);

        const row = db.prepare(
            "SELECT MAX(CAST(SUBSTR(WishlistID, 2) AS INTEGER)) AS maxNum FROM Wishlist"
        ).get();
        const newId = "W" + ((row.maxNum || 200) + 1);

        db.prepare(
            "Insert Into Wishlist(WishlistID, BorrowerID, Title, Author, RequestDate, Status) Values(?,?,?,?,?, 'Pending')"
        ).run(newId, req.session.borrowerId, title.trim(), author.trim(), holdDate);

        res.status(201).json({ WishlistID: newId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Could not add to wishlist" });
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
        res.status(500).json({ message: "Server error" });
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


//Checking out items
router.post("/checkout", requireLogin, (req, res) => {
    try {
        const { itemId } = req.body;
        const borrowerId = req.session.borrowerId;

        if (!itemId) {
            return res.status(400).json({ message: "Item ID is required." });
        }

        const blockReason = borrowBlockReason(borrowerId);
        if (blockReason) {
            return res.status(403).json({ message: blockReason });
        }

        const item = db
            .prepare("SELECT ItemTypeID, Status FROM Item WHERE ItemID = ?")
            .get(itemId);

        if (!item) {
            return res.status(404).json({ message: "Item not found." });
        }

        if (item.Status !== "Available") {
            return res.status(409).json({ message: "This item is not available. You can place a hold instead." });
        }

        if (!LOAN_PERIODS[item.ItemTypeID]) {
            return res.status(500).json({ message: "This item type has no loan period set." });
        }

        // Max 3 items checked out at once
        const { total } = db
            .prepare("SELECT COUNT(*) AS total FROM Loan WHERE BorrowerID = ? AND Status = 'Active'")
            .get(borrowerId);

        if (total >= MAX_LOANS) {
            return res.status(409).json({
                code: "LIMIT_REACHED",
                message: `You can only have ${MAX_LOANS} items checked out at once. Return an item to borrow another.`
            });
        }

        const checkoutDate = new Date();
        const dueDate = new Date(
            checkoutDate.getTime() + LOAN_PERIODS[item.ItemTypeID] * 24 * 60 * 60 * 1000
        );

        const doCheckout = db.transaction(() => {
            db.prepare(`
                INSERT INTO Loan (LoanID, BorrowerID, ItemID, CheckoutDate, DueDate, Status)
                VALUES (?, ?, ?, ?, ?, 'Active')
            `).run(nextLoanId(), borrowerId, itemId, formatDate(checkoutDate), formatDate(dueDate));

            db.prepare("UPDATE Item SET Status = 'CheckedOut' WHERE ItemID = ?").run(itemId);
        });

        doCheckout();

        res.status(201).json({ message: "Item checked out.", itemId, dueDate: formatDate(dueDate) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

router.post("/hold/cancel", requireLogin, (req, res) => {
    try {
        const { holdId } = req.body;

        if (!holdId) {
            return res.status(400).json({ message: "Hold ID is required." });
        }

        const result = db.prepare(`
            UPDATE Hold SET Status = 'Cancelled'
            WHERE HoldID = ? AND BorrowerID = ? AND Status = 'Active'
        `).run(holdId, req.session.borrowerId);

        if (result.changes === 0) {
            return res.status(404).json({ message: "No active hold found." });
        }

        res.json({ message: "Hold cancelled.", holdId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

// Mark an item as returned (goes to 'Review' until staff confirm)
router.post("/return", requireLogin, (req, res) => {
    try {
        const { itemId } = req.body;

        if (!itemId) {
            return res.status(400).json({ message: "Item ID is required." });
        }

        const result = db.prepare(`
            UPDATE Loan
            SET ReturnDate = ?, Status = 'Review'
            WHERE ItemID = ?
              AND BorrowerID = ?
              AND ReturnDate IS NULL
              AND Status = 'Active'
        `).run(formatDate(new Date()), itemId, req.session.borrowerId);

        if (result.changes === 0) {
            return res.status(404).json({ message: "No active loan found for this item." });
        }

        res.json({ message: "Item marked as returned. Pending review.", itemId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

// Get the borrower's wishlist
router.get("/wishlist", requireLogin, (req, res) => {
    try {
        const wishlist = db
            .prepare(`
                SELECT WishlistID, Title, Author, RequestDate, Status
                FROM Wishlist
                WHERE BorrowerID = ?
            `)
            .all(req.session.borrowerId);

        res.json(wishlist);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

// Get the borrower's fines
router.get("/fines", requireLogin, (req, res) => {
    try {
        const fines = db
            .prepare(`
                SELECT FineID, LoanID, Amount, Reason, IssuedDate, Status
                FROM Fine
                WHERE BorrowerID = ?
                ORDER BY IssuedDate DESC
            `)
            .all(req.session.borrowerId);

        const total = db
            .prepare(`
                SELECT COALESCE(SUM(Amount), 0) AS total
                FROM Fine
                WHERE BorrowerID = ? AND Status = 'Unpaid'
            `)
            .get(req.session.borrowerId).total;

        res.json({ fines, total });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
});

//Destroy session when logout
router.post("/logout", (req, res) => {
    req.session.destroy(() => res.json({ message: "Logged out." }));
});

module.exports = router;