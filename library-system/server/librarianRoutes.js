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

// Today's date as "YYYY-MM-DD" (local time)
function today() {
    const d = new Date();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${month}-${day}`;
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
    const { itemTypeId, title, author, description, isbn, price, status } = req.body;

    if (!itemTypeId || !title || price === undefined || price === "") {
        return res.status(400).json({ message: "Type, title and price are required." });
    }
    if (Number(price) <= 0) {
        return res.status(400).json({ message: "Price must be greater than 0." });
    }

    // Make the next item ID, e.g. I1010 -> I1011
    const ids = db.prepare("SELECT ItemID FROM Item").all();
    let biggest = 1000;
    ids.forEach((row) => {
        const number = Number(row.ItemID.slice(1));
        if (number > biggest) {
            biggest = number;
        }
    });
    const itemId = "I" + (biggest + 1);

    try {
        db.prepare(`
            INSERT INTO Item (ItemID, ItemTypeID, Title, Author, Description, ISBN, Price, Status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(itemId, itemTypeId, title, author || null, description || null, isbn || null, Number(price), status || "Available");
        res.status(201).json({ message: "Item added.", itemId });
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

// GET /api/librarian/overdue
router.get("/overdue", requireLibrarian, (req, res) => {
    const loans = db.prepare(LOAN_SELECT + " WHERE Loan.Status = 'Active' AND Loan.DueDate < ? ORDER BY Loan.DueDate").all(today());

    // Add days late and the estimated fee ($0.50/day, capped at the item price)
    const result = loans.map((loan) => {
        const daysLate = daysBetween(loan.DueDate, today());
        const fee = Math.min(daysLate * LATE_FEE_PER_DAY, loan.Price);
        return { ...loan, DaysLate: daysLate, EstimatedFee: fee };
    });
    res.json(result);
});

// PUT /api/librarian/loans/:loanId  (confirm a return)
// Works for loans that are still Active, or that the borrower marked as
// returned (Status 'Review' - waiting for the librarian to check the item).
// Body: { damaged: true/false }
router.put("/loans/:loanId", requireLibrarian, (req, res) => {
    const loan = db.prepare(LOAN_SELECT + " WHERE Loan.LoanID = ?").get(req.params.loanId);

    if (!loan) {
        return res.status(404).json({ message: "Loan not found." });
    }
    if (loan.Status !== "Active" && loan.Status !== "Review") {
        return res.status(400).json({ message: "This loan is already closed." });
    }

    // If the borrower already marked it returned, use that date for the late fee
    let returnDate = today();
    if (loan.Status === "Review" && loan.ReturnDate) {
        returnDate = loan.ReturnDate;
    }
    const daysLate = Math.max(0, daysBetween(loan.DueDate, returnDate));
    const lateFee = Math.min(daysLate * LATE_FEE_PER_DAY, loan.Price);
    // Damaged: borrower pays the item price + $10
    const damageFee = req.body.damaged ? loan.Price + DAMAGE_FEE : 0;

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
        addFine.run("F" + (Date.now() + 1), loan.BorrowerID, loan.LoanID, damageFee, `Damaged item: ${loan.Title} ($${loan.Price} + $${DAMAGE_FEE} fee)`);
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

// PUT /api/librarian/borrowers/:borrowerId  (ban or lift ban)
// Body: { banned: true/false }
router.put("/borrowers/:borrowerId", requireLibrarian, (req, res) => {
    const borrower = db.prepare("SELECT * FROM Borrower WHERE BorrowerID = ?").get(req.params.borrowerId);
    if (!borrower) {
        return res.status(404).json({ message: "Borrower not found." });
    }

    // Business rule: a ban can only be lifted once all fines are paid
    if (!req.body.banned && borrower.FineBalance > 0) {
        return res.status(400).json({
            message: `${borrower.FirstName} has $${borrower.FineBalance.toFixed(2)} in unpaid fines. Fines must be paid before lifting the ban.`,
        });
    }

    db.prepare("UPDATE Borrower SET IsBanned = ? WHERE BorrowerID = ?").run(req.body.banned ? 1 : 0, borrower.BorrowerID);
    res.json({ message: `${borrower.FirstName} ${borrower.LastName} was ${req.body.banned ? "banned" : "unbanned"}.` });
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

// POST /api/librarian/fines
// Body: { borrowerId, amount, reason }
router.post("/fines", requireLibrarian, (req, res) => {
    const { borrowerId, amount, reason } = req.body;

    if (!borrowerId || !reason || Number(amount) <= 0) {
        return res.status(400).json({ message: "Borrower, a reason and an amount greater than 0 are required." });
    }

    try {
        db.prepare(`
            INSERT INTO Fine (FineID, BorrowerID, Amount, Reason, Status)
            VALUES (?, ?, ?, ?, 'Unpaid')
        `).run("F" + Date.now(), borrowerId, Number(amount), reason);
        db.prepare("UPDATE Borrower SET FineBalance = FineBalance + ? WHERE BorrowerID = ?").run(Number(amount), borrowerId);
        res.status(201).json({ message: "Fine added." });
    } catch (error) {
        res.status(400).json({ message: "Could not add fine. Check the borrower." });
    }
});

// PUT /api/librarian/fines/:fineId
// Body: { status: "Paid" or "Waived" }
router.put("/fines/:fineId", requireLibrarian, (req, res) => {
    const { status } = req.body;

    if (status !== "Paid" && status !== "Waived") {
        return res.status(400).json({ message: "Status must be Paid or Waived." });
    }

    const fine = db.prepare("SELECT * FROM Fine WHERE FineID = ?").get(req.params.fineId);
    if (!fine) {
        return res.status(404).json({ message: "Fine not found." });
    }
    if (fine.Status !== "Unpaid") {
        return res.status(400).json({ message: "This fine is already closed." });
    }

    db.prepare("UPDATE Fine SET Status = ? WHERE FineID = ?").run(status, fine.FineID);
    // Take it off the borrower's balance
    db.prepare("UPDATE Borrower SET FineBalance = FineBalance - ? WHERE BorrowerID = ?").run(fine.Amount, fine.BorrowerID);
    res.json({ message: `Fine ${status.toLowerCase()}.` });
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
// Body: { status: "Pending", "Approved" or "Denied" }
router.put("/wishlist/:wishlistId", requireLibrarian, (req, res) => {
    const { status } = req.body;

    if (status !== "Pending" && status !== "Approved" && status !== "Denied") {
        return res.status(400).json({ message: "Status must be Pending, Approved or Denied." });
    }

    const result = db.prepare("UPDATE Wishlist SET Status = ? WHERE WishlistID = ?").run(status, req.params.wishlistId);
    if (result.changes === 0) {
        return res.status(404).json({ message: "Request not found." });
    }
    res.json({ message: `Request ${status.toLowerCase()}.` });
});

// DELETE /api/librarian/wishlist/:wishlistId
router.delete("/wishlist/:wishlistId", requireLibrarian, (req, res) => {
    const result = db.prepare("DELETE FROM Wishlist WHERE WishlistID = ?").run(req.params.wishlistId);
    if (result.changes === 0) {
        return res.status(404).json({ message: "Request not found." });
    }
    res.json({ message: "Request removed." });
});

// ---------- Dashboard ----------

// GET /api/librarian/dashboard
router.get("/dashboard", requireLibrarian, (req, res) => {
    const totalItems = db.prepare("SELECT COUNT(*) AS n FROM Item").get().n;
    const activeLoans = db.prepare("SELECT COUNT(*) AS n FROM Loan WHERE Status = 'Active'").get().n;
    const totalBorrowers = db.prepare("SELECT COUNT(*) AS n FROM Borrower").get().n;
    const overdue = db.prepare("SELECT COUNT(*) AS n FROM Loan WHERE Status = 'Active' AND DueDate < ?").get(today()).n;
    const pendingReturns = db.prepare("SELECT COUNT(*) AS n FROM Loan WHERE Status = 'Review'").get().n;
    // Add up all unpaid fines in JavaScript
    const unpaidRows = db.prepare("SELECT Amount FROM Fine WHERE Status = 'Unpaid'").all();
    let unpaidFines = 0;
    unpaidRows.forEach((fine) => {
        unpaidFines += fine.Amount;
    });
    unpaidFines = Number(unpaidFines.toFixed(2));
    const pendingRequests = db.prepare("SELECT COUNT(*) AS n FROM Wishlist WHERE Status = 'Pending'").get().n;

    res.json({ totalItems, activeLoans, overdue, pendingReturns, totalBorrowers, unpaidFines, pendingRequests });
});

module.exports = router;
