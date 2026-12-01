import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import styles from './Librarian.module.css';
import { API_URL } from './api.js';

// Shared layout for every librarian page: navbar + page content + footer
function LibrarianLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const navigate = useNavigate();

  // Only a logged-in librarian can see these pages
  useEffect(() => {
    async function checkLogin() {
      try {
        const response = await fetch(`${API_URL}/me`, { credentials: 'include' });
        if (response.ok) {
          setChecked(true);
        } else {
          navigate('/librarian/login');
        }
      } catch (err) {
        navigate('/librarian/login');
      }
    }
    checkLogin();
  }, [navigate]);

  const linkClass = ({ isActive }) =>
    isActive ? `${styles.navLink} ${styles.active}` : styles.navLink;

  async function handleLogout() {
    try {
      await fetch(`${API_URL}/logout`, { method: 'POST', credentials: 'include' });
    } catch (err) {
      // Go to the login page even if the server cannot be reached
    }
    navigate('/librarian/login');
  }

  if (!checked) {
    return <p className={styles.muted}>Checking login...</p>;
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerTop}>
          <span className={styles.brand}>Library System</span>
          <button
            type="button"
            className={styles.menuButton}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>

        <nav className={menuOpen ? `${styles.nav} ${styles.navOpen}` : styles.nav}>
          <NavLink to="/librarian/dashboard" className={linkClass} onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
          <NavLink to="/librarian/inventory" className={linkClass} onClick={() => setMenuOpen(false)}>Inventory</NavLink>
          <NavLink to="/librarian/loans" end className={linkClass} onClick={() => setMenuOpen(false)}>Loans &amp; Returns</NavLink>
          <NavLink to="/librarian/borrowers" className={linkClass} onClick={() => setMenuOpen(false)}>Borrowers</NavLink>
          <NavLink to="/librarian/fines" className={linkClass} onClick={() => setMenuOpen(false)}>Fines</NavLink>
          <NavLink to="/librarian/wishlist" className={linkClass} onClick={() => setMenuOpen(false)}>Wishlist</NavLink>
          <button type="button" className={styles.logout} onClick={handleLogout}>Logout</button>
        </nav>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <p>&copy; 2026 Library Management System</p>
      </footer>
    </div>
  );
}

export default LibrarianLayout;
