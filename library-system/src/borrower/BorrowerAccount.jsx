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
                    setMessage("Could not reach the server.");
                }
            } catch (err) {
                console.error(err);
                setMessage("Could not reach the server.");
            }
        };

        checkUsername();
        fetchHolds();
    }, []);


    return (
        <div>
            <div>
                <BorrowerNavbar />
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
                        <button className={styles['button']}>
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
                    </div>
                ))}
            </section>

            <section className={styles['user-info']}>
                <h1 className={styles['text-design']}>Fines</h1>
                <label className={styles['text-design']}>None</label>
            </section>

            <section className={styles['user-info']}>
                <h1 className={styles['text-design']}>Wishlist</h1>
                <label className={styles['text-design']}>None</label>
            </section>

            <Footer />
        </div>
    );
}

export default BorrowerAccount;