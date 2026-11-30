// ==========================================
// Librarian routes - all start with /api/librarian
// ==========================================

const express = require("express");
const bcrypt = require("bcrypt");
const db = require("./db");

const router = express.Router();

// Business rules
const LATE_FEE_PER_DAY = 0.5;
const DAMAGE_FEE = 10;

// Today's date as "YYYY-MM-DD"
function today() {
    return new Date().toISOString().slice(0, 10);
}

// Number of days from dateA to dateB
function daysBetween(dateA, dateB) {
    const ms = new Date(dateB) - new Date(dateA);
    return Math.round(ms / (1000 * 60 * 60 * 24));
}

// Middleware: only a logged-in librarian can use these routes
function requireLibrarian(req, res, next) {
    if (!req.session.librarianId) {
        return res.status(401).json({ message: "Librarian login required." });
    }
    next();
}

// ---------- Login, logout, current librarian ----------

// POST /api/librarian/login
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: "Username and password are required." });
        }

        const librarian = db.prepare("SELECT * FROM Librarian WHERE Username = ?").get(username);
        if (!librarian) {
            return res.status(401).json({ message: "Invalid username or password." });
        }

        const passwordMatches = await bcrypt.compare(password, librarian.PasswordHash);
        if (!passwordMatches) {
            return res.status(401).json({ message: "Invalid username or password." });
        }

        req.session.librarianId = librarian.LibrarianID;
        res.json({ message: "Login successful.", name: librarian.FirstName });
    } catch (error) {
        res.status(500).json({ message: "Server error during login." });
    }
});

// POST /api/librarian/logout
router.post("/logout", (req, res) => {
    req.session.destroy(() => {
        res.json({ message: "Logout successful." });
    });
});

// GET /api/librarian/me
router.get("/me", requireLibrarian, (req, res) => {
    const librarian = db
        .prepare("SELECT LibrarianID, Username, FirstName, LastName FROM Librarian WHERE LibrarianID = ?")
        .get(req.session.librarianId);
    res.json(librarian);
});

// ---------- Item types ----------

// GET /api/librarian/item-types
router.get("/item-types", requireLibrarian, (req, res) => {
    res.json(db.prepare("SELECT * FROM ItemType").all());
});

// ---------- Inventory (items) ----------

// GET /api/librarian/items
router.get("/items", requireLibrarian, (req, res) => {
    const items = db.prepare(`
        SELECT Item.*, ItemType.TypeName
        FROM Item JOIN ItemType ON Item.ItemTypeID = ItemType.ItemTypeID
        ORDER BY Item.ItemID
    `).all();
    res.json(items);
});

// GET /api/librarian/items/:itemId
router.get("/items/:itemId", requireLibrarian, (req, res) => {
    const item = db.prepare("SELECT * FROM Item WHERE ItemID = ?").get(req.params.itemId);
    if (!item) {
        return res.status(404).json({ message: "Item not found." });
    }
    res.json(item);
});

// POST /api/librarian/items
router.post("/items", requireLibrarian, (req, res) => {
    const { itemId, itemTypeId, title, author, description, isbn, price, status } = req.body;

    if (!itemId || !itemTypeId || !title || price === undefined || price === "") {
        return res.status(400).json({ message: "Item ID, type, title and price are required." });
    }
    if (Number(price) < 0) {
        return res.status(400).json({ message: "Price cannot be negative." });
    }

    const existing = db.prepare("SELECT ItemID FROM Item WHERE ItemID = ?").get(itemId);
    if (existing) {
        return res.status(400).json({ message: "An item with this ID already exists." });
    }

    try {
        db.prepare(`
            INSERT INTO Item (ItemID, ItemTypeID, Title, Author, Description, ISBN, Price, Status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(itemId, itemTypeId, title, author || null, description || null, isbn || null, Number(price), status || "Available");
        res.status(201).json({ message: "Item added." });
    } catch (error) {
        res.status(400).json({ message: "Could not add item. Check the item type." });
    }
});

// PUT /api/librarian/items/:itemId
router.put("/items/:itemId", requireLibrarian, (req, res) => {
    const { itemTypeId, title, author, description, isbn, price, status } = req.body;

    if (!itemTypeId || !title || price === undefined || price === "") {
        return res.status(400).json({ message: "Type, title and price are required." });
    }

    try {
        const result = db.prepare(`
            UPDATE Item
            SET ItemTypeID = ?, Title = ?, Author = ?, Description = ?, ISBN = ?, Price = ?, Status = ?
            WHERE ItemID = ?
        `).run(itemTypeId, title, author || null, description || null, isbn || null, Number(price), status, req.params.itemId);

        if (result.changes === 0) {
            return res.status(404).json({ message: "Item not found." });
        }
        res.json({ message: "Item updated." });
    } catch (error) {
        res.status(400).json({ message: "Could not update item." });
    }
});

// DELETE /api/librarian/items/:itemId
router.delete("/items/:itemId", requireLibrarian, (req, res) => {
    const item = db.prepare("SELECT Status FROM Item WHERE ItemID = ?").get(req.params.itemId);
    if (!item) {
        return res.status(404).json({ message: "Item not found." });
    }
    if (item.Status === "CheckedOut") {
        return res.status(400).json({ message: "Cannot remove an item that is checked out." });
    }

    try {
        db.prepare("DELETE FROM Item WHERE ItemID = ?").run(req.params.itemId);
        res.json({ message: "Item removed." });
    } catch (error) {
        // Foreign key: the item still has loan history
        res.status(400).json({ message: "Cannot remove an item with loan history. Mark it as Lost instead." });
    }
});

// ---------- Loans ----------

// SQL used by both loan routes: loan + borrower name + item title + price
const LOAN_SELECT = `
    SELECT Loan.*, Borrower.FirstName || ' ' || Borrower.LastName AS BorrowerName,
           Item.Title, Item.Price
    FROM Loan
    JOIN Borrower ON Loan.BorrowerID = Borrower.BorrowerID
    JOIN Item ON Loan.ItemID = Item.ItemID
`;

// GET /api/librarian/loans
router.get("/loans", requireLibrarian, (req, res) => {
    res.json(db.prepare(LOAN_SELECT + " ORDER BY Loan.CheckoutDate DESC").all());
});

// GET /api/librarian/loans/overdue
router.get("/loans/overdue", requireLibrarian, (req, res) => {
    const loans = db.prepare(LOAN_SELECT + " WHERE Loan.Status = 'Active' AND Loan.DueDate < ? ORDER BY Loan.DueDate").all(today());

    // Add days late and the estimated fee ($0.50/day, capped at the item price)
    const result = loans.map((loan) => {
        const daysLate = daysBetween(loan.DueDate, today());
        const fee = Math.min(daysLate * LATE_FEE_PER_DAY, loan.Price);
        return { ...loan, DaysLate: daysLate, EstimatedFee: fee };
    });
    res.json(result);
});

// PUT /api/librarian/loans/:loanId/return
// Body: { damaged: true/false }
router.put("/loans/:loanId/return", requireLibrarian, (req, res) => {
    const loan = db.prepare(LOAN_SELECT + " WHERE Loan.LoanID = ?").get(req.params.loanId);

    if (!loan) {
        return res.status(404).json({ message: "Loan not found." });
    }
    if (loan.Status !== "Active") {
        return res.status(400).json({ message: "This loan is not active." });
    }

    const returnDate = today();
    const daysLate = Math.max(0, daysBetween(loan.DueDate, returnDate));
    const lateFee = Math.min(daysLate * LATE_FEE_PER_DAY, loan.Price);
    const damageFee = req.body.damaged ? DAMAGE_FEE : 0;

    // Update the loan and the item
    db.prepare(`
        UPDATE Loan SET ReturnDate = ?, LateFee = ?, DamageFee = ?, Status = 'Returned'
        WHERE LoanID = ?
    `).run(returnDate, lateFee, damageFee, loan.LoanID);

    const newStatus = req.body.damaged ? "Damaged" : "Available";
    db.prepare("UPDATE Item SET Status = ? WHERE ItemID = ?").run(newStatus, loan.ItemID);

    // Create fines and add them to the borrower's balance
    const addFine = db.prepare(`
        INSERT INTO Fine (FineID, BorrowerID, LoanID, Amount, Reason, Status)
        VALUES (?, ?, ?, ?, ?, 'Unpaid')
    `);
    if (lateFee > 0) {
        addFine.run("F" + Date.now(), loan.BorrowerID, loan.LoanID, lateFee, `Late return (${daysLate} days)`);
    }
    if (damageFee > 0) {
        addFine.run("F" + (Date.now() + 1), loan.BorrowerID, loan.LoanID, damageFee, "Damaged item fee");
    }
    if (lateFee + damageFee > 0) {
        db.prepare("UPDATE Borrower SET FineBalance = FineBalance + ? WHERE BorrowerID = ?")
            .run(lateFee + damageFee, loan.BorrowerID);
    }

    res.json({ message: "Item returned.", lateFee, damageFee });
});

// ---------- Borrowers ----------

// GET /api/librarian/borrowers
router.get("/borrowers", requireLibrarian, (req, res) => {
    // Never send password hashes to the client
    const borrowers = db.prepare(`
        SELECT BorrowerID, CardNumber, FirstName, LastName, Email, Phone,
               FineBalance, ViolationCount, BlockedUntil, IsBanned
        FROM Borrower ORDER BY BorrowerID
    `).all();
    res.json(borrowers);
});

// ---------- Fines ----------

// GET /api/librarian/fines
router.get("/fines", requireLibrarian, (req, res) => {
    const fines = db.prepare(`
        SELECT Fine.*, Borrower.FirstName || ' ' || Borrower.LastName AS BorrowerName
        FROM Fine JOIN Borrower ON Fine.BorrowerID = Borrower.BorrowerID
        ORDER BY Fine.IssuedDate DESC, Fine.FineID
    `).all();
    res.json(fines);
});

// ---------- Wishlist ----------

// GET /api/librarian/wishlist
router.get("/wishlist", requireLibrarian, (req, res) => {
    const requests = db.prepare(`
        SELECT Wishlist.*, Borrower.FirstName || ' ' || Borrower.LastName AS BorrowerName
        FROM Wishlist JOIN Borrower ON Wishlist.BorrowerID = Borrower.BorrowerID
        ORDER BY Wishlist.RequestDate DESC
    `).all();
    res.json(requests);
});

// PUT /api/librarian/wishlist/:wishlistId
// Body: { status: "Approved" or "Denied" }
router.put("/wishlist/:wishlistId", requireLibrarian, (req, res) => {
    const { status } = req.body;

    if (status !== "Approved" && status !== "Denied") {
        return res.status(400).json({ message: "Status must be Approved or Denied." });
    }

    const result = db.prepare("UPDATE Wishlist SET Status = ? WHERE WishlistID = ?").run(status, req.params.wishlistId);
    if (result.changes === 0) {
        return res.status(404).json({ message: "Request not found." });
    }
    res.json({ message: `Request ${status.toLowerCase()}.` });
});

// ---------- Dashboard ----------

// GET /api/librarian/dashboard
router.get("/dashboard", requireLibrarian, (req, res) => {
    const totalItems = db.prepare("SELECT COUNT(*) AS n FROM Item").get().n;
    const checkedOut = db.prepare("SELECT COUNT(*) AS n FROM Item WHERE Status = 'CheckedOut'").get().n;
    const overdue = db.prepare("SELECT COUNT(*) AS n FROM Loan WHERE Status = 'Active' AND DueDate < ?").get(today()).n;
    // Add up all unpaid fines in JavaScript
    const unpaidRows = db.prepare("SELECT Amount FROM Fine WHERE Status = 'Unpaid'").all();
    let unpaidFines = 0;
    unpaidRows.forEach((fine) => {
        unpaidFines += fine.Amount;
    });
    unpaidFines = Number(unpaidFines.toFixed(2));
    const pendingRequests = db.prepare("SELECT COUNT(*) AS n FROM Wishlist WHERE Status = 'Pending'").get().n;

    res.json({ totalItems, checkedOut, overdue, unpaidFines, pendingRequests });
});

module.exports = router;
