import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import styles from './Librarian.module.css';
import { API_URL } from './api.js';

function LibrarianLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();

    if (username.trim() === '' || password === '') {
      setError('Please enter your username and password.');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await response.json();

      if (response.ok) {
        navigate('/librarian/dashboard');
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Could not connect to the server.');
    }
  }

  return (
    <div className={styles.loginPage}>
      <form className={styles.loginCard} onSubmit={handleSubmit} noValidate>
        <h1>Library System</h1>
        <p className={styles.muted}>Librarian Login</p>

        <label htmlFor="libUsername">Username</label>
        <input
          id="libUsername"
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => { setUsername(e.target.value); setError(''); }}
        />

        <label htmlFor="libPassword">Password</label>
        <input
          id="libPassword"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setError(''); }}
        />

        {error && <p className={styles.error}>{error}</p>}

        <button type="submit" className={styles.btnPrimary}>LOGIN</button>
        <p className={styles.hint}>Demo: librarian / library123</p>
        <Link to="/" className={styles.backLink}>← Back to start</Link>
      </form>
    </div>
  );
}

export default LibrarianLogin;
