import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import styles from './Librarian.module.css';
import { API_URL } from './api.js';

const itemStatuses = ['Available', 'CheckedOut', 'Damaged', 'Lost'];

// Used for two pages: Add Item (/librarian/items/new)
// and Edit Item (/librarian/items/:itemId/edit)
function ItemForm() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(itemId);

  const [form, setForm] = useState({
    title: '',
    author: '',
    isbn: '',
    itemTypeId: 'T-BOOK',
    status: 'Available',
    price: '',
    description: '',
  });
  const [itemTypes, setItemTypes] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const typesResponse = await fetch(`${API_URL}/item-types`, { credentials: 'include' });
        if (typesResponse.ok) {
          setItemTypes(await typesResponse.json());
        }

        // Edit page: fill the form with the saved item
        if (itemId) {
          const itemResponse = await fetch(`${API_URL}/items/${itemId}`, { credentials: 'include' });
          if (itemResponse.ok) {
            const item = await itemResponse.json();
            setForm({
              title: item.Title,
              author: item.Author || '',
              isbn: item.ISBN || '',
              itemTypeId: item.ItemTypeID,
              status: item.Status,
              price: String(item.Price),
              description: item.Description || '',
            });
          } else {
            setNotFound(true);
          }
        }
      } catch (err) {
        setError('Could not connect to the server.');
      }
    }
    loadData();
  }, [itemId]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    setError('');
    setSaved('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (form.title.trim() === '') {
      setError('Title is required.');
      return;
    }
    const price = Number(form.price);
    if (form.price === '' || price <= 0) {
      setError('Price must be a number greater than 0.');
      return;
    }

    // Add = POST /items, Edit = PUT /items/:itemId
    const url = isEdit ? `${API_URL}/items/${itemId}` : `${API_URL}/items`;

    try {
      const response = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...form, title: form.title.trim(), price }),
      });
      const data = await response.json();

      if (response.ok) {
        setSaved(isEdit ? `"${form.title}" was updated.` : `"${form.title}" was added as ${data.itemId}.`);
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Could not connect to the server.');
    }
  }

  if (notFound) {
    return (
      <section>
        <h1 className={styles.pageTitle}>Item not found</h1>
        <button type="button" className={styles.btnSmall} onClick={() => navigate('/librarian/inventory')}>Back to Inventory</button>
      </section>
    );
  }

  return (
    <section>
      <button type="button" className={styles.backLink} onClick={() => navigate('/librarian/inventory')}>← Back</button>
      <h1 className={styles.pageTitle}>{isEdit ? `Edit Item (${itemId})` : 'Add New Item'}</h1>

      <form className={styles.card} onSubmit={handleSubmit} noValidate>
        <div className={styles.formGrid}>
          <label htmlFor="title">Title</label>
          <input id="title" name="title" value={form.title} onChange={handleChange} />

          <label htmlFor="author">Author</label>
          <input id="author" name="author" value={form.author} onChange={handleChange} />

          <label htmlFor="isbn">ISBN</label>
          <input id="isbn" name="isbn" value={form.isbn} onChange={handleChange} />

          <label htmlFor="itemTypeId">Category</label>
          <select id="itemTypeId" name="itemTypeId" value={form.itemTypeId} onChange={handleChange}>
            {itemTypes.map((t) => (
              <option key={t.ItemTypeID} value={t.ItemTypeID}>{t.TypeName} ({t.LoanDays}-day loan)</option>
            ))}
          </select>

          <label htmlFor="status">Status</label>
          <select id="status" name="status" value={form.status} onChange={handleChange}>
            {itemStatuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <label htmlFor="price">Price ($)</label>
          <input id="price" name="price" type="number" min="0" step="0.01" value={form.price} onChange={handleChange} />

          <label htmlFor="description">Description</label>
          <textarea id="description" name="description" rows="4" value={form.description} onChange={handleChange} />
        </div>

        {error && <p className={styles.error}>{error}</p>}
        {saved && <p className={styles.success}>{saved}</p>}

        <div className={styles.formButtons}>
          <button type="submit" className={styles.btnPrimary}>SAVE</button>
        </div>
      </form>
    </section>
  );
}

export default ItemForm;
