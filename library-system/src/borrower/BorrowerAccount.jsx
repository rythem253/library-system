import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import BorrowerNavbar from "./components/BorrowerNavbar.jsx";
import styles from "./BorrowerAccount.module.css";
import Footer from "./components/Footer.jsx";
import { useNavigate } from "react-router-dom";

function BorrowerAccount() {

    const { state } = useLocation();
    const [data, setData] = useState(null);
    const [message, setMessage] = useState("");
    const [checkout, setCheckout] = useState([]);
    const [holds, setHolds] = useState([]);
    const [wishlist, setWishlist] = useState([]);
    const [fines, setFines] = useState([]);
    const [fineTotal, setFineTotal] = useState(0);
    const navigate = useNavigate();

    const fetchHolds = async () => {
        try {
            const response = await fetch("http://localhost:3001/api/hold", {
                method: "GET",
                credentials: "include",

            });

            if (response.ok) {
                const result = await response.json();
                setHolds(result);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchWishlist = async () => {
        try {
            const response = await fetch("http://localhost:3001/api/wishlist", {
                method: "GET",
                credentials: "include",
            });

            if (response.ok) {
                const result = await response.json();
                setWishlist(result);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchFines = async () => {
        try {
            const response = await fetch("http://localhost:3001/api/fines", {
                method: "GET",
                credentials: "include",
            });

            if (response.ok) {
                const result = await response.json();
                setFines(result.fines);
                setFineTotal(result.total);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const returnItem = async (itemId) => {
        try {
            const response = await fetch("http://localhost:3001/api/return", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ itemId }),
            });

            if (response.ok) {
                // remove it from the Checked Out list right away
                setCheckout((prev) => prev.filter((b) => b.ItemID !== itemId));
            } else {
                const err = await response.json();
                setMessage(err.message || "Could not return item.");
            }
        } catch (err) {
            console.error(err);
            setMessage("Could not reach the server.");
        }
    };

    useEffect(() => {
        const checkUsername = async () => {
            try {
                const response = await fetch("http://localhost:3001/api/account", {
                    method: "GET",
                    credentials: "include",
                });

                if (response.ok) {
                    const result = await response.json();
                    setData(result.name);
                    setCheckout(result.checkout);

                } else {
                    if (response.status === 401) {
                        navigate("/login");
                        return;
                    }
                    const err = await response.json().catch(() => ({}));
                    setMessage(err.message || "Could not load account.");
                }
            } catch (err) {
                console.error(err);
                setMessage("Could not reach the server.");
            }
        };

        checkUsername();
        fetchHolds();
        fetchWishlist();
        fetchFines();
    }, []);

    const cancelHold = async (holdId) => {
        try {
            const response = await fetch("http://localhost:3001/api/hold/cancel", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ holdId }),
            });

            if (response.ok) {
                setHolds((prev) => prev.filter((h) => h.HoldID !== holdId));
            } else {
                const err = await response.json().catch(() => ({}));
                setMessage(err.message || "Could not cancel hold.");
            }
        } catch (err) {
            console.error(err);
            setMessage("Could not reach the server.");
        }
    };
    return (
        <div>
            <div>
                <BorrowerNavbar />
                {message && <p className={styles['text-design']}>{message}</p>}
            </div>

            <section className={styles['user-info']}>
                <h1 className={styles['text-design']}>Borrower Information</h1>

                <label className={styles['text-design']}>
                    Name: {data?.FirstName} {data?.LastName}
                </label>

                <label className={styles['text-design']}>
                    Email: {data?.Email}
                </label>

                <label className={styles['text-design']}>
                    Phone: {data?.Phone}
                </label>

            </section>
            <section className={styles['user-info']}>
                <h1 className={styles['text-design']}>Checked Out</h1>
                {checkout.map((b) => (
                    <div key={b.ItemID}>
                        <label className={styles['text-design']}>
                            {b?.Title} By {b?.Author}
                        </label>
                        <button className={styles['button']} onClick={() => returnItem(b.ItemID)}>
                            Mark as returned
                        </button >
                    </div>
                ))}
            </section>

            <section className={styles['user-info']}>
                <h1 className={styles['text-design']}>Holds</h1>

                {holds.map((a) => (
                    <div key={a.HoldID}>
                        <label className={styles['text-design']}>
                            {a?.Title} By   {a?.Author}
                        </label>
                        <button className={styles['button']} onClick={() => cancelHold(a.HoldID)}>
                            Cancel Hold
                        </button>
                    </div>
                ))}
            </section>

            <section className={styles['user-info']}>
                <h1 className={styles['text-design']}>Fines</h1>
                {fines.length === 0 ? (
                    <label className={styles['text-design']}>None</label>
                ) : (
                    <>
                        <label className={styles['text-design']}>
                            Amount owing: ${Number(fineTotal).toFixed(2)}
                        </label>
                        {fines.map((f) => (
                            <div key={f.FineID}>
                                <label className={styles['text-design']}>
                                    ${Number(f.Amount).toFixed(2)} - {f.Reason} ({f.Status})
                                </label>
                            </div>
                        ))}
                    </>
                )}
            </section>

            <section className={styles['user-info']}>
                <h1 className={styles['text-design']}>Wishlist</h1>
                {wishlist.length === 0 ? (
                    <label className={styles['text-design']}>None</label>
                ) : (
                    wishlist.map((w) => (
                        <div key={w.WishlistID}>
                            <label className={styles['text-design']}>
                                {w.Title} By {w.Author} ({w.Status})
                            </label>
                        </div>
                    ))
                )}
            </section>

            <Footer />
        </div>
    );
}

export default BorrowerAccount;