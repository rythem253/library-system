import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './Librarian.module.css';
import StatusBadge from './StatusBadge.jsx';
import { API_URL, todayString } from './api.js';

const LATE_FEE_PER_DAY = 0.5;
const DAMAGE_FEE = 10;

// Number of days from dateA to dateB (both "YYYY-MM-DD")
function daysBetween(dateA, dateB) {
  const ms = new Date(dateB) - new Date(dateA);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

function Loans() {
  const [loanList, setLoanList] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Open');
  const [returning, setReturning] = useState(null); // loan being processed
  const [damaged, setDamaged] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const today = todayString();

  async function loadLoans() {
    try {
      const response = await fetch(`${API_URL}/loans`, { credentials: 'include' });
      if (response.ok) {
        setLoanList(await response.json());
      }
    } catch (err) {
      setError('Could not connect to the server.');
    }
  }

  useEffect(() => {
    loadLoans();
  }, []);

  const text = search.trim().toLowerCase();
  const shownLoans = loanList.filter((loan) => {
    const matchesText = loan.BorrowerName.toLowerCase().includes(text);
    let matchesStatus = statusFilter === 'All' || loan.Status === statusFilter;
    // "Open" = still out (Active) or waiting for the librarian to check it (Review)
    if (statusFilter === 'Open') {
      matchesStatus = loan.Status === 'Active' || loan.Status === 'Review';
    }
    return matchesText && matchesStatus;
  });

  function isOverdue(loan) {
    return loan.Status === 'Active' && loan.DueDate < today;
  }

  function startReturn(loan) {
    setReturning(loan);
    setDamaged(false);
    setMessage('');
    setError('');
  }

  // Estimate shown before confirming (the server does the real calculation).
  // If the borrower already marked it returned, the late fee stops on that date.
  let returnDay = today;
  if (returning && returning.Status === 'Review' && returning.ReturnDate) {
    returnDay = returning.ReturnDate;
  }
  const daysLate = returning ? Math.max(0, daysBetween(returning.DueDate, returnDay)) : 0;
  const lateFee = returning ? Math.min(daysLate * LATE_FEE_PER_DAY, returning.Price) : 0;
  let totalEstimate = lateFee;
  if (returning && damaged) {
    totalEstimate += returning.Price + DAMAGE_FEE;
  }

  async function confirmReturn() {
    try {
      const response = await fetch(`${API_URL}/loans/${returning.LoanID}/return`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ damaged }),
      });
      const data = await response.json();

      if (response.ok) {
        const fees = data.lateFee + data.damageFee;
        setMessage(`Return processed for ${returning.LoanID}. Fees charged: $${fees.toFixed(2)}.`);
        setReturning(null);
        loadLoans();
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Could not connect to the server.');
    }
  }

  return (
    <section>
      <h1 className={styles.pageTitle}>Loans &amp; Returns</h1>

      <div className={styles.toolbar}>
        <input
          type="text"
          className={styles.search}
          placeholder="Search by borrower"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="Open">Open Loans</option>
          <option value="Review">Pending Review</option>
          <option value="Active">Active Loans</option>
          <option value="Returned">Returned</option>
          <option value="Lost">Lost</option>
          <option value="All">All Loans</option>
        </select>
        <Link to="/librarian/loans/overdue" className={styles.btnSmall}>Overdue Loans</Link>
      </div>

      {message && <p className={styles.success}>{message}</p>}
      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Loan ID</th>
              <th>Borrower Name</th>
              <th>Item Name</th>
              <th>Loan Date</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shownLoans.map((loan) => (
              <tr key={loan.LoanID}>
                <td>{loan.LoanID}</td>
                <td>{loan.BorrowerName}</td>
                <td>{loan.Title}</td>
                <td>{loan.CheckoutDate}</td>
                <td>{loan.DueDate}</td>
                <td><StatusBadge status={isOverdue(loan) ? 'Overdue' : loan.Status} /></td>
                <td>
                  {loan.Status === 'Active' && (
                    <button type="button" className={styles.btnSmall} onClick={() => startReturn(loan)}>Process Return</button>
                  )}
                  {loan.Status === 'Review' && (
                    <button type="button" className={styles.btnPrimary} onClick={() => startReturn(loan)}>Review Return</button>
                  )}
                </td>
              </tr>
            ))}
            {shownLoans.length === 0 && (
              <tr><td colSpan="7" className={styles.empty}>No loans found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Process Return panel with a live fee estimate */}
      {returning && (
        <div className={styles.card}>
          <h2 className={styles.sectionTitle}>Process Return: {returning.LoanID}</h2>
          <p><strong>Item:</strong> {returning.Title}</p>
          <p><strong>Borrower:</strong> {returning.BorrowerName}</p>
          {returning.Status === 'Review' && (
            <p><strong>Marked returned by borrower:</strong> {returning.ReturnDate}</p>
          )}
          <p><strong>Days late:</strong> {daysLate}</p>
          <p><strong>Late fee:</strong> ${lateFee.toFixed(2)}</p>

          <label className={styles.checkboxLabel}>
            <input type="checkbox" checked={damaged} onChange={(e) => setDamaged(e.target.checked)} />
            Item returned damaged (item price + ${DAMAGE_FEE} fee)
          </label>

          <p className={styles.estimate}>Estimated total fees: ${totalEstimate.toFixed(2)}</p>

          <div className={styles.formButtons}>
            <button type="button" className={styles.btnPrimary} onClick={confirmReturn}>Confirm Return</button>
            <button type="button" className={styles.btnSmall} onClick={() => setReturning(null)}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}

export default Loans;
