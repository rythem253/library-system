const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');

<<<<<<< HEAD
const db = new Database('library.sqlite');
=======
// Built from __dirname so every file that requires db.js uses the SAME database file,
// no matter which folder the server is started from.
const db = new Database(path.join(__dirname, 'library.sqlite'));

// SQLite ignores foreign keys unless this is turned on
db.pragma('foreign_keys = ON');
>>>>>>> main

// SQLite ignores foreign keys unless this is turned on
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS ItemType (
    ItemTypeID TEXT PRIMARY KEY,
    TypeName   TEXT NOT NULL,
    LoanDays   INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Borrower (
    BorrowerID     TEXT PRIMARY KEY,
    CardNumber     TEXT NOT NULL UNIQUE,
    FirstName      TEXT NOT NULL,
    LastName       TEXT NOT NULL,
    Email          TEXT NOT NULL UNIQUE,
    PasswordHash   TEXT NOT NULL,
    Phone          TEXT,
    FineBalance    NUMERIC DEFAULT 0,
    ViolationCount INTEGER DEFAULT 0,
    BlockedUntil   DATE,
    IsBanned       INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS Librarian (
    LibrarianID  TEXT PRIMARY KEY,
    Username     TEXT NOT NULL UNIQUE,
    PasswordHash TEXT NOT NULL,
    FirstName    TEXT NOT NULL,
    LastName     TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS Item (
    ItemID      TEXT PRIMARY KEY,
    ItemTypeID  TEXT NOT NULL,
    Title       TEXT NOT NULL,
    Author      TEXT,
    Description TEXT,
    ISBN        TEXT,
    Price       NUMERIC NOT NULL,
    CoverURL    TEXT,
    Status      TEXT DEFAULT 'Available',
    FOREIGN KEY (ItemTypeID) REFERENCES ItemType(ItemTypeID)
  );

  CREATE TABLE IF NOT EXISTS Loan (
    LoanID       TEXT PRIMARY KEY,
    BorrowerID   TEXT NOT NULL,
    ItemID       TEXT NOT NULL,
    CheckoutDate DATE NOT NULL,
    DueDate      DATE NOT NULL,
    ReturnDate   DATE,
    RenewCount   INTEGER DEFAULT 0,
    LateFee      NUMERIC DEFAULT 0,
    DamageFee    NUMERIC DEFAULT 0,
    Status       TEXT DEFAULT 'Active',
    FOREIGN KEY (BorrowerID) REFERENCES Borrower(BorrowerID),
    FOREIGN KEY (ItemID) REFERENCES Item(ItemID)
  );

  CREATE TABLE IF NOT EXISTS Hold (
    HoldID     TEXT PRIMARY KEY,
    BorrowerID TEXT NOT NULL,
    ItemID     TEXT NOT NULL,
    HoldDate   DATE NOT NULL,
    Status     TEXT DEFAULT 'Active',
    FOREIGN KEY (BorrowerID) REFERENCES Borrower(BorrowerID),
    FOREIGN KEY (ItemID) REFERENCES Item(ItemID)
  );

  CREATE TABLE IF NOT EXISTS Wishlist (
    WishlistID  TEXT PRIMARY KEY,
    BorrowerID  TEXT NOT NULL,
    Title       TEXT NOT NULL,
    Author      TEXT,
    RequestDate DATE NOT NULL,
    Status      TEXT DEFAULT 'Pending',
    FOREIGN KEY (BorrowerID) REFERENCES Borrower(BorrowerID)
  );

  CREATE TABLE IF NOT EXISTS Fine (
    FineID     TEXT PRIMARY KEY,
    BorrowerID TEXT NOT NULL,
    LoanID     TEXT,
    Amount     NUMERIC NOT NULL,
    Reason     TEXT,
    IssuedDate DATE DEFAULT CURRENT_DATE,
    Status     TEXT DEFAULT 'Unpaid',
    FOREIGN KEY (BorrowerID) REFERENCES Borrower(BorrowerID),
    FOREIGN KEY (LoanID) REFERENCES Loan(LoanID)
  );
`);

<<<<<<< HEAD
// ---------- Sample data (same as mockData.js) ----------
// Only added the first time, when the tables are empty.
const count = db.prepare('SELECT COUNT(*) AS n FROM ItemType').get().n;

if (count === 0) {
  // Demo passwords: borrowers = "password123", librarian = "library123"
  const borrowerHash = bcrypt.hashSync('password123', 10);
  const librarianHash = bcrypt.hashSync('library123', 10);

  db.exec(`
    INSERT INTO ItemType (ItemTypeID, TypeName, LoanDays) VALUES
      ('T-BOOK', 'Book', 30),
      ('T-ELEC', 'Electronic', 14),
      ('T-ART',  'Article', 7),
      ('T-RES',  'Research Paper', 7);

    INSERT INTO Item (ItemID, ItemTypeID, Title, Author, Description, ISBN, Price, Status) VALUES
      ('I1001', 'T-BOOK', 'The Hobbit', 'J.R.R. Tolkien', 'Bilbo Baggins joins a quest to reclaim a treasure guarded by a dragon.', '9780547928227', 25.30, 'CheckedOut'),
      ('I1002', 'T-BOOK', 'To Kill a Mockingbird', 'Harper Lee', 'A classic novel about justice and growing up in the American South.', '9780061120084', 18.99, 'Available'),
      ('I1003', 'T-BOOK', '1984', 'George Orwell', 'A dystopian novel about surveillance and control.', '9780451524935', 16.50, 'CheckedOut'),
      ('I1004', 'T-BOOK', 'Dune', 'Frank Herbert', 'An epic science fiction story set on the desert planet Arrakis.', '9780441172719', 22.00, 'Available'),
      ('I1005', 'T-BOOK', 'Pride and Prejudice', 'Jane Austen', 'A romantic novel about manners, marriage and first impressions.', '9780141439518', 12.99, 'Damaged'),
      ('I1006', 'T-ELEC', 'iPad (9th Generation)', 'Apple', 'Tablet available for in-library and home use.', NULL, 459.00, 'CheckedOut'),
      ('I1007', 'T-ELEC', 'TI-84 Plus Calculator', 'Texas Instruments', 'Graphing calculator for math and statistics courses.', NULL, 149.99, 'Available'),
      ('I1008', 'T-ART',  'Climate Change and Alberta Agriculture', 'Dr. L. Chen', 'Journal article on drought and crop yields in the prairies.', NULL, 15.00, 'Available'),
      ('I1009', 'T-RES',  'Machine Learning in Healthcare', 'A. Patel & R. Gomez', 'Research paper on predicting patient outcomes with ML models.', NULL, 20.00, 'CheckedOut'),
      ('I1010', 'T-BOOK', 'The Great Gatsby', 'F. Scott Fitzgerald', 'A story of wealth and longing in the Jazz Age.', '9780743273565', 14.99, 'Lost');
  `);

  const addBorrower = db.prepare(`
    INSERT INTO Borrower (BorrowerID, CardNumber, FirstName, LastName, Email, PasswordHash, Phone, FineBalance, ViolationCount, BlockedUntil, IsBanned)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  addBorrower.run('B001', '29000123', 'Ava', 'Singh', 'ava@example.com', borrowerHash, '780-555-0101', 0, 0, null, 0);
  addBorrower.run('B002', '29000124', 'Liam', 'Chen', 'liam.chen@example.com', borrowerHash, '780-555-0102', 0, 1, null, 0);
  addBorrower.run('B003', '29000125', 'Noah', 'Brown', 'noah.b@example.com', borrowerHash, '780-555-0103', 0, 0, null, 0);
  addBorrower.run('B004', '29000126', 'Emma', 'Wilson', 'emma.w@example.com', borrowerHash, '780-555-0104', 34.99, 5, null, 1);
  addBorrower.run('B005', '29000127', 'Olivia', 'Martin', 'olivia.m@example.com', borrowerHash, '780-555-0105', 0, 0, null, 0);
  addBorrower.run('B006', '29000128', 'Ethan', 'Patel', 'ethan.p@example.com', borrowerHash, '780-555-0106', 2.00, 1, '2026-11-20', 0);

  db.prepare(`
    INSERT INTO Librarian (LibrarianID, Username, PasswordHash, FirstName, LastName)
    VALUES (?, ?, ?, ?, ?)
  `).run('L001', 'librarian', librarianHash, 'Library', 'Admin');

  db.exec(`
    INSERT INTO Loan (LoanID, BorrowerID, ItemID, CheckoutDate, DueDate, ReturnDate, RenewCount, Status) VALUES
      ('LN5001', 'B001', 'I1001', '2026-10-20', '2026-11-19', NULL, 0, 'Active'),
      ('LN5002', 'B002', 'I1003', '2026-10-01', '2026-10-31', NULL, 0, 'Active'),
      ('LN5003', 'B003', 'I1006', '2026-11-01', '2026-11-15', NULL, 0, 'Active'),
      ('LN5004', 'B006', 'I1009', '2026-10-28', '2026-11-04', NULL, 1, 'Active'),
      ('LN5005', 'B005', 'I1002', '2026-09-15', '2026-10-15', '2026-10-14', 0, 'Returned'),
      ('LN5006', 'B004', 'I1010', '2026-08-01', '2026-08-31', NULL, 0, 'Lost');

    INSERT INTO Fine (FineID, BorrowerID, LoanID, Amount, Reason, Status) VALUES
      ('F401', 'B001', NULL,     7.50,  'Late return (15 days)', 'Paid'),
      ('F402', 'B006', NULL,     2.00,  'Late return (4 days)', 'Unpaid'),
      ('F403', 'B004', 'LN5006', 24.99, 'Lost item: The Great Gatsby ($14.99 + $10 fee)', 'Unpaid'),
      ('F404', 'B004', NULL,     10.00, 'Damaged item fee', 'Unpaid'),
      ('F405', 'B003', NULL,     3.00,  'Late return (6 days)', 'Waived');

    INSERT INTO Wishlist (WishlistID, BorrowerID, Title, Author, RequestDate, Status) VALUES
      ('W201', 'B001', 'Atomic Habits', 'James Clear', '2026-10-10', 'Pending'),
      ('W202', 'B003', 'Project Hail Mary', 'Andy Weir', '2026-10-22', 'Approved'),
      ('W203', 'B005', 'Raspberry Pi 5 Starter Kit', 'Raspberry Pi', '2026-11-02', 'Pending'),
      ('W204', 'B002', 'Educated', 'Tara Westover', '2026-09-30', 'Denied');
  `);

  console.log('Database created with sample data.');
}

// Share this connection with server.js: const db = require('./db');
module.exports = db;
=======
// ---------- Sample data ----------
// Only added the first time, when the tables are empty.
// Demo logins:
//   Borrowers (card number / password): 1000001 ... 1000010 / borrower123
//   Librarian (username / password):    librarian / library123
const count = db.prepare('SELECT COUNT(*) AS n FROM ItemType').get().n;

if (count === 0) {
  const borrowerHash = bcrypt.hashSync('borrower123', 10);
  const librarianHash = bcrypt.hashSync('library123', 10);

  const seed = db.transaction(() => {
    // Item types and items (librarian's data, statuses: Available, CheckedOut, Damaged, Lost)
    db.exec(`
      INSERT INTO ItemType (ItemTypeID, TypeName, LoanDays) VALUES
        ('T-BOOK', 'Book', 30),
        ('T-ELEC', 'Electronic', 14),
        ('T-ART',  'Article', 7),
        ('T-RES',  'Research Paper', 7);

      INSERT INTO Item (ItemID, ItemTypeID, Title, Author, Description, ISBN, Price, Status) VALUES
        ('I1001', 'T-BOOK', 'The Hobbit', 'J.R.R. Tolkien', 'Bilbo Baggins joins a quest to reclaim a treasure guarded by a dragon.', '9780547928227', 25.30, 'CheckedOut'),
        ('I1002', 'T-BOOK', 'To Kill a Mockingbird', 'Harper Lee', 'A classic novel about justice and growing up in the American South.', '9780061120084', 18.99, 'Available'),
        ('I1003', 'T-BOOK', '1984', 'George Orwell', 'A dystopian novel about surveillance and control.', '9780451524935', 16.50, 'CheckedOut'),
        ('I1004', 'T-BOOK', 'Dune', 'Frank Herbert', 'An epic science fiction story set on the desert planet Arrakis.', '9780441172719', 22.00, 'Available'),
        ('I1005', 'T-BOOK', 'Pride and Prejudice', 'Jane Austen', 'A romantic novel about manners, marriage and first impressions.', '9780141439518', 12.99, 'Damaged'),
        ('I1006', 'T-ELEC', 'iPad (9th Generation)', 'Apple', 'Tablet available for in-library and home use.', NULL, 459.00, 'CheckedOut'),
        ('I1007', 'T-ELEC', 'TI-84 Plus Calculator', 'Texas Instruments', 'Graphing calculator for math and statistics courses.', NULL, 149.99, 'Available'),
        ('I1008', 'T-ART',  'Climate Change and Alberta Agriculture', 'Dr. L. Chen', 'Journal article on drought and crop yields in the prairies.', NULL, 15.00, 'Available'),
        ('I1009', 'T-RES',  'Machine Learning in Healthcare', 'A. Patel & R. Gomez', 'Research paper on predicting patient outcomes with ML models.', NULL, 20.00, 'CheckedOut'),
        ('I1010', 'T-BOOK', 'The Great Gatsby', 'F. Scott Fitzgerald', 'A story of wealth and longing in the Jazz Age.', '9780743273565', 14.99, 'Lost');
    `);

    // Borrowers (kept from the borrower side: B1-B10, card numbers 1000001-1000010)
    const addBorrower = db.prepare(`
      INSERT INTO Borrower (BorrowerID, CardNumber, FirstName, LastName, Email, PasswordHash, Phone, FineBalance, ViolationCount, BlockedUntil, IsBanned)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    addBorrower.run('B1',  '1000001', 'Alice',   'Nguyen',   'alice@example.com',   borrowerHash, '780-555-0101', 0,     0, null,         0);
    addBorrower.run('B2',  '1000002', 'Bob',     'Singh',    'bob@example.com',     borrowerHash, '780-555-0102', 0,     1, null,         0);
    addBorrower.run('B3',  '1000003', 'Chloe',   'Tremblay', 'chloe@example.com',   borrowerHash, '780-555-0103', 0,     0, null,         0);
    addBorrower.run('B4',  '1000004', 'David',   'Kim',      'david@example.com',   borrowerHash, '780-555-0104', 0,     0, null,         0);
    addBorrower.run('B5',  '1000005', 'Emma',    'Wilson',   'emma@example.com',    borrowerHash, '780-555-0105', 34.99, 5, null,         1);
    addBorrower.run('B6',  '1000006', 'Farah',   'Ahmed',    'farah@example.com',   borrowerHash, '780-555-0106', 2.00,  1, '2026-11-20', 0);
    addBorrower.run('B7',  '1000007', 'Gabriel', 'Roy',      'gabriel@example.com', borrowerHash, '780-555-0107', 0,     0, null,         0);
    addBorrower.run('B8',  '1000008', 'Hannah',  'Park',     'hannah@example.com',  borrowerHash, '780-555-0108', 0,     0, null,         0);
    addBorrower.run('B9',  '1000009', 'Ivan',    'Petrov',   'ivan@example.com',    borrowerHash, '780-555-0109', 0,     0, null,         0);
    addBorrower.run('B10', '1000010', 'Julia',   'Santos',   'julia@example.com',   borrowerHash, '780-555-0110', 0,     0, null,         0);

    // Librarian
    db.prepare(`
      INSERT INTO Librarian (LibrarianID, Username, PasswordHash, FirstName, LastName)
      VALUES (?, ?, ?, ?, ?)
    `).run('L001', 'librarian', librarianHash, 'Library', 'Admin');

    // Loans, fines, wishlist and holds (all point to the borrower and item IDs above)
    db.exec(`
      INSERT INTO Loan (LoanID, BorrowerID, ItemID, CheckoutDate, DueDate, ReturnDate, RenewCount, Status) VALUES
        ('LN5001', 'B1', 'I1001', '2026-10-20', '2026-11-19', NULL, 0, 'Active'),
        ('LN5002', 'B2', 'I1003', '2026-10-01', '2026-10-31', NULL, 0, 'Active'),
        ('LN5003', 'B3', 'I1006', '2026-11-01', '2026-11-15', NULL, 0, 'Active'),
        ('LN5004', 'B6', 'I1009', '2026-10-28', '2026-11-04', NULL, 1, 'Active'),
        ('LN5005', 'B4', 'I1002', '2026-09-15', '2026-10-15', '2026-10-14', 0, 'Returned'),
        ('LN5006', 'B5', 'I1010', '2026-08-01', '2026-08-31', NULL, 0, 'Lost');

      INSERT INTO Fine (FineID, BorrowerID, LoanID, Amount, Reason, Status) VALUES
        ('F401', 'B1', NULL,     7.50,  'Late return (15 days)', 'Paid'),
        ('F402', 'B6', NULL,     2.00,  'Late return (4 days)', 'Unpaid'),
        ('F403', 'B5', 'LN5006', 24.99, 'Lost item: The Great Gatsby ($14.99 + $10 fee)', 'Unpaid'),
        ('F404', 'B5', NULL,     10.00, 'Damaged item fee', 'Unpaid'),
        ('F405', 'B3', NULL,     3.00,  'Late return (6 days)', 'Waived');

      INSERT INTO Wishlist (WishlistID, BorrowerID, Title, Author, RequestDate, Status) VALUES
        ('W201', 'B1', 'Atomic Habits', 'James Clear', '2026-10-10', 'Pending'),
        ('W202', 'B3', 'Project Hail Mary', 'Andy Weir', '2026-10-22', 'Approved'),
        ('W203', 'B4', 'Raspberry Pi 5 Starter Kit', 'Raspberry Pi', '2026-11-02', 'Pending'),
        ('W204', 'B2', 'Educated', 'Tara Westover', '2026-09-30', 'Denied');

      INSERT INTO Hold (HoldID, BorrowerID, ItemID, HoldDate, Status) VALUES
        ('H1', 'B2', 'I1001', '2026-11-15', 'Active');
    `);
  });

  seed();
  console.log('Database created with sample data.');
}

// Share this connection: const db = require('./db');
module.exports = db;
>>>>>>> main
