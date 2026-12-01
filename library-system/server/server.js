
// server.js - app setup only
// ==========================================

const express = require("express");
const cors = require("cors");
const session = require("express-session");
const borrowerRoutes = require("./borrowerRoutes");
const librarianRoutes = require("./librarianRoutes");

const app = express();
const PORT = 3001;

// Lets the server read JSON request bodies.
app.use(express.json());

// Allows the React app to talk to this server.
// credentials: true is required because this app uses sessions.
app.use(
    cors({
        origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
        credentials: true,
    })
);

app.use(
    session({
        secret: "random123",
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            secure: false, // true only when using HTTPS
        },
    })
);

app.use("/api/librarian", librarianRoutes);
app.use("/api", borrowerRoutes);

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
