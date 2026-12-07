import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './Librarian.module.css';
import { API_URL } from './api.js';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recentLoans, setRecentLoans] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      try {
        const statsResponse = await fetch(`${API_URL}/dashboard`, { credentials: 'include' });
        const loansResponse = await fetch(`${API_URL}/loans`, { credentials: 'include' });

        if (statsResponse.ok && loansResponse.ok) {
          setStats(await statsResponse.json());
          const loans = await loansResponse.json();
          setRecentLoans(loans.slice(0, 5)); // newest 5 (server sorts newest first)
        } else {
          setError('Could not load the dashboard.');
        }
      } catch (err) {
        setError('Could not connect to the server.');
      }
    }
    loadDashboard();
  }, []);

  if (error) {
    return <p className={styles.error}>{error}</p>;
  }
  if (!stats) {
    return <p className={styles.muted}>Loading...</p>;
  }

  return (
    <section>
      <h1 className={styles.pageTitle}>Welcome, Librarian</h1>

      <div className={styles.statGrid}>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Items</span>
          <span className={styles.statValue}>{stats.totalItems}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Active Loans</span>
          <span className={styles.statValue}>{stats.activeLoans}</span>
        </div>
        <div className={`${styles.statCard} ${styles.statWarning}`}>
          <span className={styles.statLabel}>Overdue Loans</span>
          <span className={styles.statValue}>{stats.overdue}</span>
        </div>
        <div className={`${styles.statCard} ${styles.statWarning}`}>
          <span className={styles.statLabel}>Pending Returns</span>
          <span className={styles.statValue}>{stats.pendingReturns}</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Total Borrowers</span>
          <span className={styles.statValue}>{stats.totalBorrowers}</span>
        </div>
      </div>

      <h2 className={styles.sectionTitle}>Quick Access</h2>
      <div className={styles.quickGrid}>
        <Link to="/librarian/items/new" className={styles.quickLink}>Add Item</Link>
        <Link to="/librarian/loans" className={styles.quickLink}>Process Returns</Link>
        <Link to="/librarian/loans/overdue" className={styles.quickLink}>View Overdue</Link>
        <Link to="/librarian/wishlist" className={styles.quickLink}>Wishlist Requests</Link>
      </div>

      <h2 className={styles.sectionTitle}>Recent Loans</h2>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Loan ID</th>
              <th>Borrower Name</th>
              <th>Item Title</th>
              <th>Loan Date</th>
              <th>Due Date</th>
            </tr>
          </thead>
          <tbody>
            {recentLoans.map((loan) => (
              <tr key={loan.LoanID}>
                <td>{loan.LoanID}</td>
                <td>{loan.BorrowerName}</td>
                <td>{loan.Title}</td>
                <td>{loan.CheckoutDate}</td>
                <td>{loan.DueDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default Dashboard;
