import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from './Librarian.module.css';
import StatusBadge from './StatusBadge.jsx';
import { API_URL } from './api.js';

const itemStatuses = ['Available', 'CheckedOut', 'Damaged', 'Lost'];

function Inventory() {
  const [itemList, setItemList] = useState([]);
  const [itemTypes, setItemTypes] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [message, setMessage] = useState('');

  // Get the items from the server
  async function loadItems() {
    try {
      const response = await fetch(`${API_URL}/items`, { credentials: 'include' });
      if (response.ok) {
        setItemList(await response.json());
      }
    } catch (err) {
      setMessage('Could not connect to the server.');
    }
  }

  useEffect(() => {
    async function loadTypes() {
      try {
        const response = await fetch(`${API_URL}/item-types`, { credentials: 'include' });
        if (response.ok) {
          setItemTypes(await response.json());
        }
      } catch (err) {
        setMessage('Could not connect to the server.');
      }
    }
    loadItems();
    loadTypes();
  }, []);

  // Filter by search text (title, author, ISBN), type and status
  const text = search.trim().toLowerCase();
  const shownItems = itemList.filter((item) => {
    const matchesText =
      item.Title.toLowerCase().includes(text) ||
      (item.Author || '').toLowerCase().includes(text) ||
      (item.ISBN || '').includes(text);
    const matchesType = typeFilter === 'All' || item.ItemTypeID === typeFilter;
    const matchesStatus = statusFilter === 'All' || item.Status === statusFilter;
    return matchesText && matchesType && matchesStatus;
  });

  async function handleRemove(item) {
    try {
      const response = await fetch(`${API_URL}/items/${item.ItemID}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await response.json();
      setMessage(data.message);
      if (response.ok) {
        loadItems();
      }
    } catch (err) {
      setMessage('Could not connect to the server.');
    }
  }

  return (
    <section>
      <div className={styles.titleRow}>
        <h1 className={styles.pageTitle}>Inventory</h1>
        <Link to="/librarian/items/new" className={styles.btnPrimary}>Add Item</Link>
      </div>

      <div className={styles.toolbar}>
        <input
          type="text"
          className={styles.search}
          placeholder="Search by title, author or ISBN"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {itemTypes.map((t) => (
            <option key={t.ItemTypeID} value={t.ItemTypeID}>{t.TypeName}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {itemStatuses.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {message && <p className={styles.info}>{message}</p>}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Item ID</th>
              <th>Title</th>
              <th>Author</th>
              <th>Category</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shownItems.map((item) => (
              <tr key={item.ItemID}>
                <td>{item.ItemID}</td>
                <td>{item.Title}</td>
                <td>{item.Author}</td>
                <td>{item.TypeName}</td>
                <td><StatusBadge status={item.Status} /></td>
                <td className={styles.actions}>
                  <Link to={`/librarian/items/${item.ItemID}/edit`} className={styles.btnSmall}>Edit</Link>
                  <button type="button" className={styles.btnDanger} onClick={() => handleRemove(item)}>Remove</button>
                </td>
              </tr>
            ))}
            {shownItems.length === 0 && (
              <tr><td colSpan="6" className={styles.empty}>No items match your search.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default Inventory;
