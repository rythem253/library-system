import { useEffect, useState } from 'react';
import styles from './Librarian.module.css';
import StatusBadge from './StatusBadge.jsx';
import { API_URL } from './api.js';

function Wishlist() {
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [message, setMessage] = useState('');

  async function loadRequests() {
    try {
      const response = await fetch(`${API_URL}/wishlist`, { credentials: 'include' });
      if (response.ok) {
        setRequests(await response.json());
      }
    } catch (err) {
      setMessage('Could not connect to the server.');
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  const shown = requests.filter((r) => statusFilter === 'All' || r.Status === statusFilter);

  async function updateStatus(wishlistId, status) {
    try {
      const response = await fetch(`${API_URL}/wishlist/${wishlistId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      setMessage(data.message);
      if (response.ok) {
        loadRequests();
      }
    } catch (err) {
      setMessage('Could not connect to the server.');
    }
  }

  async function removeRequest(wishlistId) {
    try {
      const response = await fetch(`${API_URL}/wishlist/${wishlistId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await response.json();
      setMessage(data.message);
      if (response.ok) {
        loadRequests();
      }
    } catch (err) {
      setMessage('Could not connect to the server.');
    }
  }

  return (
    <section>
      <h1 className={styles.pageTitle}>Wishlist Requests</h1>

      <div className={styles.toolbar}>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Denied">Denied</option>
        </select>
      </div>

      {message && <p className={styles.info}>{message}</p>}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Borrower</th>
              <th>Title</th>
              <th>Author</th>
              <th>Requested</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.WishlistID}>
                <td>{r.WishlistID}</td>
                <td>{r.BorrowerName}</td>
                <td>{r.Title}</td>
                <td>{r.Author}</td>
                <td>{r.RequestDate}</td>
                <td><StatusBadge status={r.Status} /></td>
                <td className={styles.actions}>
                  <select value={r.Status} onChange={(e) => updateStatus(r.WishlistID, e.target.value)}>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Denied">Denied</option>
                  </select>
                  <button type="button" className={styles.btnDanger} onClick={() => removeRequest(r.WishlistID)}>Remove</button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan="7" className={styles.empty}>No requests found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default Wishlist;
