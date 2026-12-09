Library Management System – Group A1

CMPT 315 Final Project (Fall 2026) Team: Rythem Sharma & Gulshan Gahir

About the project:
This is a web app for a library. It has two types of users: borrowers and librarians. Borrowers use the app to find
items and borrow them. Librarians use it to look after the library: the items, the loans, the borrowers and their fines.
The app follows the library's business rules. For example, a borrower can only have 3 items at a time, loan periods
depend on the item type, and borrowers with unpaid fines cannot check out.

Borrowers Features:
- Log in and log out with their library card number
- See trending books on the home page (from the Open Library API)
- Search items by title and filter by author or type
- View item details and check out an available item
- Place a hold on an item that is checked out, and cancel it
- Mark an item as returned
- Add a book the library doesn't have to the wishlist
- See their account: loans, holds, fines and wishlist

Librarians Features:
- Log in and log out
- See a dashboard with totals and recent loans
- Add, edit and remove items in the inventory
- View all loans and overdue loans
- Confirm returns marked by borrowers (as returned or damaged)
- Ban or unban borrowers
- Add fines, and mark them as paid or waived
- Approve or deny wishlist requests

Built with:
The app has a frontend, a backend and a database that work together
- Frontend: React + Vite (http://localhost:5173)
- Backend: Node.js + Express (http://localhost:3001)
- Database: SQLite (better-sqlite3)
- Login: express-session and bcrypt
- External API: Open Library (trending books)

How to run:
Before you start, make sure Node.js is installed. The app needs two terminals: one for the server and one for the frontend.
- Step 1: Start the server (Terminal 1)
Go into the server folder, install the packages, and start the server:
    cd server
    npm install
    node server.js
The server runs on port 3001. The first time it starts, it creates the database and adds sample data.
- Step 2: Start the frontend (Terminal 2)
Open a new terminal in the main project folder and run:
    npm install
    npm run dev
- Step 3: Open the app
Go to http://localhost:5173 in your browser. Choose Borrower Login or Librarian Login on the welcome page.
Keep both terminals running while you use the app. To stop, press Ctrl + C in each terminal.

Test logins:
Use these accounts to try the app.
Librarian:
- Username: librarian
  Password: library123
Borrower:
- Card number: 1000001
  Password: borrower123

We hope this app makes managing and borrowing library items simple and easy.
