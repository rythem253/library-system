import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './Librarian.module.css';
import { API_URL, todayString } from './api.js';

function OverdueLoans() {
  const [overdue, setOverdue] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadOverdue() {
      try {
        // The server sorts them most overdue first
        const response = await fetch(`${API_URL}/loans/overdue`, { credentials: 'include' });
        if (response.ok) {
          setOverdue(await response.json());
        }
      } catch (err) {
        setError('Could not connect to the server.');
      }
    }
    loadOverdue();
  }, []);

  return (
    <section>
      <Link to="/librarian/loans" className={styles.backLink}>← Back to Loans</Link>
      <h1 className={styles.pageTitle}>Overdue Loans</h1>
      <p className={styles.muted}>As of {todayString()}. Late fee: $0.50 per day, capped at the item price.</p>

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Loan ID</th>
              <th>Borrower Name</th>
              <th>Item Name</th>
              <th>Due Date</th>
              <th>Days Late</th>
              <th>Late Fee So Far</th>
            </tr>
          </thead>
          <tbody>
            {overdue.map((loan) => (
              <tr key={loan.LoanID}>
                <td>{loan.LoanID}</td>
                <td>{loan.BorrowerName}</td>
                <td>{loan.Title}</td>
                <td>{loan.DueDate}</td>
                <td>{loan.DaysLate}</td>
                <td>${loan.EstimatedFee.toFixed(2)}</td>
              </tr>
            ))}
            {overdue.length === 0 && (
              <tr><td colSpan="6" className={styles.empty}>No overdue loans.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default OverdueLoans;
