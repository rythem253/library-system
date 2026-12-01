import { useEffect, useState } from 'react';
import styles from './Librarian.module.css';
import StatusBadge from './StatusBadge.jsx';
import { API_URL } from './api.js';

function Borrowers() {
  const [borrowerList, setBorrowerList] = useState([]);
  const [loans, setLoans] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState('');

  async function loadData() {
    try {
      const borrowersResponse = await fetch(`${API_URL}/borrowers`, { credentials: 'include' });
      const loansResponse = await fetch(`${API_URL}/loans`, { credentials: 'include' });
      if (borrowersResponse.ok && loansResponse.ok) {
        setBorrowerList(await borrowersResponse.json());
        setLoans(await loansResponse.json());
      }
    } catch (err) {
      setMessage('Could not connect to the server.');
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const text = search.trim().toLowerCase();
  const shown = borrowerList.filter((b) =>
    `${b.FirstName} ${b.LastName}`.toLowerCase().includes(text) || b.CardNumber.includes(text)
  );

  const selected = borrowerList.find((b) => b.BorrowerID === selectedId);
  const selectedLoans = loans.filter((l) => l.BorrowerID === selectedId && l.Status === 'Active');

  async function toggleBan(borrower) {
    // The server checks the rule: a ban can only be lifted once all fines are paid
    try {
      const response = await fetch(`${API_URL}/borrowers/${borrower.BorrowerID}/ban`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ banned: !borrower.IsBanned }),
      });
      const data = await response.json();
      setMessage(data.message);
      if (response.ok) {
        loadData();
      }
    } catch (err) {
      setMessage('Could not connect to the server.');
    }
  }

  return (
    <section>
      <h1 className={styles.pageTitle}>Borrowers</h1>

      <div className={styles.toolbar}>
        <input
          type="text"
          className={styles.search}
          placeholder="Search by name or card number"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {message && <p className={styles.info}>{message}</p>}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Card Number</th>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.BorrowerID}>
                <td>{b.CardNumber}</td>
                <td>{b.FirstName} {b.LastName}</td>
                <td>{b.Email}</td>
                <td>{b.Phone}</td>
                <td><StatusBadge status={b.IsBanned ? 'Banned' : 'Active'} /></td>
                <td className={styles.actions}>
                  <button type="button" className={styles.btnSmall} onClick={() => setSelectedId(b.BorrowerID)}>View</button>
                  <button type="button" className={b.IsBanned ? styles.btnSmall : styles.btnDanger} onClick={() => toggleBan(b)}>
                    {b.IsBanned ? 'Lift Ban' : 'Ban'}
                  </button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan="6" className={styles.empty}>No borrowers found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Details for the selected borrower */}
      {selected && (
        <div className={styles.card}>
          <h2 className={styles.sectionTitle}>{selected.FirstName} {selected.LastName}</h2>
          <div className={styles.detailGrid}>
            <p><strong>Card:</strong> {selected.CardNumber}</p>
            <p><strong>Fine balance:</strong> ${selected.FineBalance.toFixed(2)}</p>
            <p><strong>Violations:</strong> {selected.ViolationCount} / 5</p>
            <p><strong>Blocked until:</strong> {selected.BlockedUntil || 'Not blocked'}</p>
          </div>
          <h3>Current Loans</h3>
          {selectedLoans.length === 0 ? (
            <p className={styles.muted}>No current loans.</p>
          ) : (
            <ul>
              {selectedLoans.map((l) => (
                <li key={l.LoanID}>{l.Title} (due {l.DueDate})</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

export default Borrowers;
