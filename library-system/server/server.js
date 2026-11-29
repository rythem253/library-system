// ==========================================
// Library Management System - server.js
// Sets up Express and connects the librarian and borrower routes.
// Both route files use the same database (db.js).
// ==========================================

const express = require("express");
const session = require("express-session");
const cors = require("cors");

const app = express();
const PORT = 3001;

// Reads JSON request bodies into req.body
app.use(express.json());

// Lets the React app (Vite, port 5173) talk to this server.
// credentials: true is needed for the session cookie.
app.use(
    cors({
        origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
        credentials: true,
    })
);

// Remembers who is logged in (librarian or borrower)
app.use(
    session({
        secret: "cmpt315_library_secret",
        resave: false,
        saveUninitialized: false,
    })
);

// Quick test route
app.get("/api/health", (req, res) => {
    res.json({ message: "API is running" });
});

// Route files
app.use("/api/librarian", require("./librarianRoutes"));
app.use("/api/borrower", require("./borrowerRoutes"));

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
