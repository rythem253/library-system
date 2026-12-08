import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import BorrowerNavbar from "./components/BorrowerNavbar.jsx";
import styles from "./ItemDetails.module.css";
import Footer from "./components/Footer.jsx";

function ItemDetails() {

    const [error, setError] = useState("");

    const { state } = useLocation();
    const navigate = useNavigate();
    const item = state?.item; //Got all the item details from search through state

    const isAvailable = item?.Status === "Available";

    async function handleHold() {
        try {
            const response = await fetch("http://localhost:3001/api/hold", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ itemId: item.ItemID })
            });

            const data = await response.json();

            if (response.ok) {
                navigate("/account");
            } else {
                setError(data.message || "Could not place hold.");
            }
        } catch (err) {
            console.log(err);
            setError("Could not reach the server.");
        }
    }

    function handleCheckout() {
        navigate("/checkout", { state: { item } });
    }

    function handleBack() {
        navigate("/search");
    }

    if (!item) {
        return (
            <div>
                <BorrowerNavbar />
                <p>No item selected.</p>
                <button onClick={() => navigate("/search")}>Back to search</button>
            </div>
        );
    }

    return (
        <div className={styles["page"]}>
            <BorrowerNavbar />

            <div className={styles["content"]}>
                <h1 className={styles["page-title"]}>Item Details</h1>

                <div className={styles["details"]}>
                    <div className={styles["cover"]}>
                        <section className={styles['book-cover']}>
                            {item.CoverURL && (
                                <img src={item.CoverURL} alt={item.Title} />
                            )}
                        </section>
                    </div>

                    <div className={styles["right"]}>
                        <div className={styles["info-box"]}>
                            <h2 className={styles["title"]}>{item.Title}</h2>
                            <p className={styles["author"]}>by {item.Author}</p>

                            <span className={isAvailable ? styles["badge-available"] : styles["badge-unavailable"]}>
                                {isAvailable ? "Available" : "Not available"}
                            </span>

                            <p className={styles["description"]}>{item.Description}</p>
                        </div>

                        {error && <p>{error}</p>}
                        <div className={styles["button-row"]}>
                            {isAvailable ? (
                                <button className={styles["checkout-btn"]} onClick={handleCheckout}>
                                    Checkout
                                </button>
                            ) : (
                                <button className={styles["checkout-btn"]} onClick={handleHold}>
                                    Place Hold
                                </button>
                            )}
                            <button className={styles["back-btn"]} onClick={handleBack}>
                                Back
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <Footer />
        </div>
    );
}

export default ItemDetails;