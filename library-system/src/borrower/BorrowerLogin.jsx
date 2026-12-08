import styles from './BorrowerLogin.module.css';
import { useNavigate } from 'react-router-dom';
import LoginButton from './components/LoginButton.jsx';
import { useState } from 'react';

function BorrowerLogin() {

  const [cardNumber, setCardNumber] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  const navigate = useNavigate();

  async function handleLogin(e) {
    e.preventDefault();
    setMessage("");

    try {
      const response = await fetch("http://localhost:3001/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: cardNumber, password: password }),
      });

      const data = await response.json();

      if (response.ok) {
        navigate("/home");
      } else {
        setMessage(data.message || "Login failed.");
      }
    } catch (err) {
      console.error(err);
      setMessage("Could not reach the server.");
    }
  }

  return (
    <div className={styles.layout}>
      <div className={styles.card}>
        <img className={styles.logo} src="/covers/logo.jpg" alt="Library logo" />
        <h1 className={styles.title}>Login</h1>

        <div className={styles['form-login']}>
          <label className={styles['label-field']}>Card Number:</label>
          <input
            className={styles['text-field']}
            value={cardNumber}
            type="text"
            placeholder="card number"
            onChange={(e) => setCardNumber(e.target.value)}
          />
        </div>

        <div className={styles['form-login']}>
          <label className={styles['label-field']}>Password</label>
          <input
            className={styles['text-field']}
            value={password}
            type="password" /* CHANGED: was "text", now hides the password */
            placeholder="password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className={styles['form-login-button']}>
          <LoginButton onClick={handleLogin} />
        </div>

        <div className={styles['form-login']}>
          <p>{message}</p>
        </div>
      </div>

    </div>
  );
}

export default BorrowerLogin;