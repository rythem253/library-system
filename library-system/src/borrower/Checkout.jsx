import { useLocation, useNavigate } from "react-router-dom";
import BorrowerNavbar from "./components/BorrowerNavbar.jsx";
import styles from "./Checkout.module.css";
import { useState } from "react";
import Footer from "./components/Footer.jsx";

function Checkout() {

    const navigate = useNavigate();
    const { state } = useLocation();
    const item = state?.item;
    const [popup, setPopup] = useState("");

    const handleCancel = () => {
        navigate('/search');
    };

    async function handleCheckout() {
        try {
            const response = await fetch("http://localhost:3001/api/checkout", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ itemId: item.ItemID })
            });

            const data = await response.json();
            if (response.ok) {
                navigate("/account");
            } else {
                setPopup(data.message || "Could not check out this item.");
            }
        } catch (err) {
            console.log(err);
            setPopup("Could not reach the server.");
        }
    }

    const LOAN_PERIODS = {
        "T-BOOK": 30,  // Books
        "T-ELEC": 14,  // Electronics
        "T-ART": 7,    // Articles
        "T-RES": 7     // Research papers
    };

    function getLoanPeriod(item) {
        return LOAN_PERIODS[item.ItemTypeID];
    }

    if (!item) {
    return (
        <div>
            <BorrowerNavbar />
            <p>No item selected.</p>
            <button onClick={handleCancel}>Back to search</button>
        </div>
    );
}

    const loanPeriodDays = getLoanPeriod(item);
    const today = new Date();
    const dueDate = new Date(today.getTime() + loanPeriodDays * 24 * 60 * 60 * 1000);

    return (
        <div className={styles["page"]}>
            <BorrowerNavbar />
            <div className={styles["content"]}>
                <div className={styles["details"]}>
                    <section className={styles['book-cover']}>
                        {item.CoverURL ? (
                            <img src={item.CoverURL} alt={`Cover of ${item.Title}`} />
                        ) : (
                            <div className={styles['cover-placeholder']}>Cover</div>
                        )}
                    </section>
                    <section className={styles["item-details"]}>
                        <p>{item.Title}</p>
                        <p>{item.Author}</p>
                        <p>Loan Period: {loanPeriodDays} Days</p>
                        <p>Checkout Date: {today.toLocaleDateString()}</p>
                        <p>Return Date: {dueDate.toLocaleDateString()}</p>
                    </section>
                    <button className={styles["button"]} onClick={handleCheckout}>Checkout</button>
                    <button className={styles["button-cancel"]} onClick={handleCancel}>Cancel</button>
                    <div className={styles["late-fee"]}>Late returns are subject to a fee</div>
                </div>
            </div>

            {popup && (
                <div className={styles["popup-overlay"]} onClick={() => setPopup("")}>
                    <div className={styles["popup"]} onClick={(e) => e.stopPropagation()}>
                        <p>{popup}</p>
                        <button className={styles["button"]} onClick={() => setPopup("")}>OK</button>
                    </div>
                </div>
            )}
            <Footer />
        </div>
    );
}

export default Checkout;