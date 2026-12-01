import { useEffect, useState } from 'react';
import styles from './Librarian.module.css';
import StatusBadge from './StatusBadge.jsx';
import { API_URL } from './api.js';

function Fines() {
  const [fineList, setFineList] = useState([]);
  const [borrowers, setBorrowers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [newFine, setNewFine] = useState({ borrowerId: 'B001', amount: '', reason: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadFines() {
    try {
      const response = await fetch(`${API_URL}/fines`, { credentials: 'include' });
      if (response.ok) {
        setFineList(await response.json());
      }
    } catch (err) {
      setError('Could not connect to the server.');
    }
  }

  useEffect(() => {
    async function loadBorrowers() {
      try {
        const response = await fetch(`${API_URL}/borrowers`, { credentials: 'include' });
        if (response.ok) {
          setBorrowers(await response.json());
        }
      } catch (err) {
        setError('Could not connect to the server.');
      }
    }
    loadFines();
    loadBorrowers();
  }, []);

  const text = search.trim().toLowerCase();
  const shown = fineList.filter((f) => {
    const matchesText = f.BorrowerName.toLowerCase().includes(text);
    const matchesStatus = statusFilter === 'All' || f.Status === statusFilter;
    return matchesText && matchesStatus;
  });

  const unpaidTotal = shown
    .filter((f) => f.Status === 'Unpaid')
    .reduce((sum, f) => sum + f.Amount, 0);

  async function updateStatus(fineId, status) {
    try {
      const response = await fetch(`${API_URL}/fines/${fineId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      setMessage(data.message);
      if (response.ok) {
        loadFines();
      }
    } catch (err) {
      setError('Could not connect to the server.');
    }
  }

  async function handleAddFine(event) {
    event.preventDefault();
    const amount = Number(newFine.amount);
    if (newFine.amount === '' || amount <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }
    if (newFine.reason.trim() === '') {
      setError('Please enter a reason.');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/fines`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ borrowerId: newFine.borrowerId, amount, reason: newFine.reason.trim() }),
      });
      const data = await response.json();

      if (response.ok) {
        setMessage(data.message);
        setNewFine({ borrowerId: 'B001', amount: '', reason: '' });
        setError('');
        loadFines();
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Could not connect to the server.');
    }
  }

  return (
    <section>
      <h1 className={styles.pageTitle}>Fine Management</h1>

      <div className={styles.toolbar}>
        <input
          type="text"
          className={styles.search}
          placeholder="Search by borrower"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Paid">Paid</option>
          <option value="Waived">Waived</option>
        </select>
      </div>

      <p className={styles.estimate}>Unpaid total (shown): ${unpaidTotal.toFixed(2)}</p>
      {message && <p className={styles.success}>{message}</p>}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Fine ID</th>
              <th>Borrower Name</th>
              <th>Amount</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((f) => (
              <tr key={f.FineID}>
                <td>{f.FineID}</td>
                <td>{f.BorrowerName}</td>
                <td>${f.Amount.toFixed(2)}</td>
                <td>{f.Reason}</td>
                <td><StatusBadge status={f.Status} /></td>
                <td className={styles.actions}>
                  {f.Status === 'Unpaid' && (
                    <>
                      <button type="button" className={styles.btnSmall} onClick={() => updateStatus(f.FineID, 'Paid')}>Mark Paid</button>
                      <button type="button" className={styles.btnSmall} onClick={() => updateStatus(f.FineID, 'Waived')}>Waive</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan="6" className={styles.empty}>No fines found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add a fine */}
      <form className={styles.card} onSubmit={handleAddFine} noValidate>
        <h2 className={styles.sectionTitle}>Add a Fine</h2>
        <div className={styles.formGrid}>
          <label htmlFor="fineBorrower">Borrower</label>
          <select id="fineBorrower" value={newFine.borrowerId} onChange={(e) => setNewFine({ ...newFine, borrowerId: e.target.value })}>
            {borrowers.map((b) => (
              <option key={b.BorrowerID} value={b.BorrowerID}>{b.FirstName} {b.LastName} ({b.CardNumber})</option>
            ))}
          </select>

          <label htmlFor="fineAmount">Amount ($)</label>
          <input id="fineAmount" type="number" min="0" step="0.01" value={newFine.amount} onChange={(e) => setNewFine({ ...newFine, amount: e.target.value })} />

          <label htmlFor="fineReason">Reason</label>
          <input id="fineReason" type="text" value={newFine.reason} onChange={(e) => setNewFine({ ...newFine, reason: e.target.value })} />
        </div>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.formButtons}>
          <button type="submit" className={styles.btnPrimary}>Add Fine</button>
        </div>
      </form>
    </section>
  );
}

export default Fines;
