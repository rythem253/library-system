import BorrowerNavbar from './components/BorrowerNavbar.jsx';
import SearchBar from './components/SearchBar.jsx';
import styles from './Search.module.css';
import Footer from "./components/Footer.jsx";
import SelectButton from './components/SelectButton.jsx'; // NEW
import { useNavigate } from 'react-router-dom'; // NEW
import { useEffect, useState } from 'react';

function Search() {

    const navigate = useNavigate(); // NEW

    const [type, setType] = useState('');
    const [author, setAuthor] = useState('');
    const [newAuthor, setNewAuthor] = useState('');
    const [newTitle, setNewTitle] = useState('');
    const [query, setQuery] = useState('');
    const [books, setBooks] = useState([]);
    const [authors, setAuthors] = useState([]);
    const [addWishlist, setAddWishlist] = useState(false);
    const [wishlistTitle, setWishlistTitle] = useState("");

    const filteredBooks = books.filter((b) => {
        const authorMatch = author === '' || b.Author === author;

        const typeMatch = type === '' ||
            b.Type?.toUpperCase() === type.toUpperCase();

        return authorMatch && typeMatch;
    });

    // Display Books
    useEffect(() => {
        const displayBooks = async () => {
            try {
                const response = await fetch("http://localhost:3001/api/display", {
                    method: "GET",
                    credentials: "include",
                });

                if (response.ok) {
                    const result = await response.json();
                    setBooks(result);
                }
            } catch (err) {
                console.error(err);
            }
        };
        displayBooks();
    }, []);

    useEffect(() => {
        const displayAuthors = async () => {
            try {
                const response = await fetch("http://localhost:3001/api/authors", {
                    method: "GET",
                    credentials: "include",
                });

                if (response.ok) {
                    const result = await response.json();
                    setAuthors(result);
                }
            } catch (err) {
                console.error(err);
            }
        };

        displayAuthors();
    }, []);

    //Uses search, no fetch because its actually just a normal way when clicking the button
    const searchBooks = async () => {
        try {
            const response = await fetch(
                `http://localhost:3001/api/search?q=${encodeURIComponent(query)}`,
                {
                    method: "GET",
                    credentials: "include",
                }
            );

            if (response.ok) {
                const result = await response.json();
                setBooks(result);

                if (result.length === 0) {
                    setAddWishlist(true);
                    setNewTitle(query);
                } else {
                    setAddWishlist(false);
                }
            }
        } catch (err) {
            console.error(err);
        }
    };

    const addToWishlist = async () => {
        try {
            const response = await fetch("http://localhost:3001/api/wishlist",
                {
                    method: "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ title: newTitle, author: newAuthor }),
                });

            const data = await response.json();

            if (response.ok) {
                navigate("/account");
            } else {
                console.log("Error");
            }
        } catch {
            console.log("Something went wrong");
        }
    }

    return (
        <div>
            <BorrowerNavbar />
            <div className={styles['search-bar']}>
                <SearchBar query={query} setQuery={setQuery} onSearch={searchBooks} />
            </div>
            <div className={styles['filter-container']}>
                <div>
                    <label className={styles['filter-lbl']}>Filter</label>
                </div>
                <div>
                    <label htmlFor="author" className={styles['filter-lbl']}>Author</label>
                    <select
                        id="author"
                        className={styles['genre-select']}
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                    >
                        <option value="">All</option>
                        {authors.map((a) => (
                            <option key={a.Author} value={a.Author}>
                                {a.Author}
                            </option>
                        ))}
                    </select>

                    <label htmlFor="type" className={styles['filter-lbl']}>Type</label>
                    <select
                        id="type"
                        className={styles['genre-select']}
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                    >
                        <option value="">All</option>
                        <option value="BOOK">Book</option>
                        <option value="ELECTRONIC">Electronic</option>
                        <option value="ARTICLE">Article</option>
                        <option value="RESEARCH PAPER">Research Paper</option>
                    </select>

                </div>
                <div>
                </div>
            </div>

            <div className={styles['book-grid']}>
                {/* Maps books when in screen to browse */}
                {filteredBooks.map((b) => (
                    <section key={b.ItemID} className={styles['book-card']}>
                        <section className={styles['book-cover']}>
                            {b.CoverURL && (
                                <img src={b.CoverURL} alt={`Cover of ${b.Title}`} />
                            )}
                        </section>
                        <div className={styles['book-placement']}>
                            <p className={styles['book-title']}>{b.Title}</p>
                            <p className={styles['book-description']}>by {b.Author}</p>
                            <p className={styles['book-description']}> {b.Description}</p>
                            <SelectButton onClick={() => navigate("/item-details", { state: { item: b } })} />
                        </div>
                    </section>
                ))}
            </div>

            <div className={styles['wishlist-section']}>
                {addWishlist && (
                    <section className={styles['wishlist-section-inside']}>
                        <h2>No result found for "{query}"</h2>
                        <p> Add it to the wishlist ! We can always add new items on demand</p>

                        <p>Title:</p>
                        <input value={newTitle} className={styles['wish-input']} onChange={(e) => setNewTitle(e.target.value)} ></input>

                        <p>Author:</p>
                        <input value={newAuthor} className={styles['wish-input']} onChange={(e) => setNewAuthor(e.target.value)}></input>

                        <button className={styles['wish-button']} onClick={addToWishlist}>Submit</button>
                    </section>
                )}
            </div>
            <Footer />
        </div>
    );
}

export default Search;