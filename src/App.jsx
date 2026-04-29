import { useState, useEffect } from "react";
import "./App.css";

const LAMBDA_URL = "https://eizw2utf2vsrjzksdiszvzg24m0khogk.lambda-url.us-east-1.on.aws/";

async function gql(query) {
  const res = await fetch(LAMBDA_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  const data = await res.json();
  return data.data;
}

const GENRES = ["All", "Dystopian", "Political Satire", "Sci-Fi", "Fantasy", "Sci-Fi Comedy"];

export default function App() {
  const [books, setBooks] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [activeTab, setActiveTab] = useState("books");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [loading, setLoading] = useState(true);
  const [showAddBook, setShowAddBook] = useState(false);
  const [showAddAuthor, setShowAddAuthor] = useState(false);
  const [newBook, setNewBook] = useState({ title: "", year: "", genre: "", authorId: "" });
  const [newAuthor, setNewAuthor] = useState({ name: "", bio: "" });
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchBooks = async () => {
    const data = await gql(`{ books { id title year genre author { id name } } }`);
    setBooks(data.books);
  };

  const fetchAuthors = async () => {
    const data = await gql(`{ authors { id name bio books { title } } }`);
    setAuthors(data.authors);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([fetchBooks(), fetchAuthors()]);
      setLoading(false);
    })();
  }, []);

  const filteredBooks = selectedGenre === "All"
    ? books
    : books.filter(b => b.genre === selectedGenre);

  const handleAddBook = async () => {
    if (!newBook.title || !newBook.year || !newBook.genre || !newBook.authorId) {
      showToast("Fill all fields!", "error"); return;
    }
    await gql(`mutation { addBook(title: "${newBook.title}", year: ${newBook.year}, genre: "${newBook.genre}", authorId: "${newBook.authorId}") { id } }`);
    await fetchBooks();
    setNewBook({ title: "", year: "", genre: "", authorId: "" });
    setShowAddBook(false);
    showToast("Book added successfully!");
  };

  const handleAddAuthor = async () => {
    if (!newAuthor.name) { showToast("Name is required!", "error"); return; }
    await gql(`mutation { addAuthor(name: "${newAuthor.name}", bio: "${newAuthor.bio}") { id } }`);
    await fetchAuthors();
    setNewAuthor({ name: "", bio: "" });
    setShowAddAuthor(false);
    showToast("Author added successfully!");
  };

  const genreColor = (genre) => {
    const map = {
      "Dystopian": "#ff6b6b", "Political Satire": "#ffd93d",
      "Sci-Fi": "#6bcbff", "Fantasy": "#c77dff",
      "Sci-Fi Comedy": "#6bffb8",
    };
    return map[genre] || "#aaa";
  };

  return (
    <div className="app">
      <div className="bg-grid" />
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

      <header>
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">📚</span>
            <div>
              <h1>BookVault</h1>
              <p>GraphQL · AWS Lambda</p>
            </div>
          </div>
          <div className="header-stats">
            <div className="stat"><span>{books.length}</span><small>Books</small></div>
            <div className="stat"><span>{authors.length}</span><small>Authors</small></div>
          </div>
        </div>
      </header>

      <div className="tabs">
        <button className={activeTab === "books" ? "active" : ""} onClick={() => setActiveTab("books")}>📖 Books</button>
        <button className={activeTab === "authors" ? "active" : ""} onClick={() => setActiveTab("authors")}>✍️ Authors</button>
      </div>

      <main>
        {loading ? (
          <div className="loader">
            <div className="spinner" />
            <p>Fetching from Lambda...</p>
          </div>
        ) : activeTab === "books" ? (
          <>
            <div className="controls">
              <div className="genre-filters">
                {GENRES.map(g => (
                  <button key={g}
                    className={`genre-btn ${selectedGenre === g ? "active" : ""}`}
                    style={selectedGenre === g ? { borderColor: genreColor(g), color: genreColor(g) } : {}}
                    onClick={() => setSelectedGenre(g)}>{g}
                  </button>
                ))}
              </div>
              <button className="add-btn" onClick={() => setShowAddBook(true)}>+ Add Book</button>
            </div>

            <div className="grid">
              {filteredBooks.map((book, i) => (
                <div className="card book-card" key={book.id} style={{ animationDelay: `${i * 0.05}s` }}>
                  <div className="card-accent" style={{ background: genreColor(book.genre) }} />
                  <div className="card-body">
                    <span className="genre-tag" style={{ color: genreColor(book.genre), borderColor: genreColor(book.genre) }}>
                      {book.genre}
                    </span>
                    <h3>{book.title}</h3>
                    <p className="author-name">by {book.author?.name}</p>
                    <div className="card-footer">
                      <span className="year">{book.year}</span>
                      <span className="book-id">{book.id}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {filteredBooks.length === 0 && <div className="empty">No books in "{selectedGenre}"</div>}
          </>
        ) : (
          <>
            <div className="controls">
              <div />
              <button className="add-btn" onClick={() => setShowAddAuthor(true)}>+ Add Author</button>
            </div>
            <div className="grid">
              {authors.map((author, i) => (
                <div className="card author-card" key={author.id} style={{ animationDelay: `${i * 0.05}s` }}>
                  <div className="author-avatar">{author.name.split(" ").map(n => n[0]).join("").slice(0, 2)}</div>
                  <h3>{author.name}</h3>
                  <p className="bio">{author.bio || "No bio available"}</p>
                  <div className="book-count"><span>{author.books?.length || 0}</span> books</div>
                  <div className="author-books">
                    {author.books?.map(b => <span key={b.title} className="book-pill">{b.title}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      {showAddBook && (
        <div className="modal-overlay" onClick={() => setShowAddBook(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Add New Book</h2>
            <input placeholder="Title" value={newBook.title} onChange={e => setNewBook({ ...newBook, title: e.target.value })} />
            <input placeholder="Year (e.g. 1984)" type="number" value={newBook.year} onChange={e => setNewBook({ ...newBook, year: e.target.value })} />
            <input placeholder="Genre (e.g. Sci-Fi)" value={newBook.genre} onChange={e => setNewBook({ ...newBook, genre: e.target.value })} />
            <select value={newBook.authorId} onChange={e => setNewBook({ ...newBook, authorId: e.target.value })}>
              <option value="">Select Author</option>
              {authors.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowAddBook(false)}>Cancel</button>
              <button className="confirm-btn" onClick={handleAddBook}>Add Book</button>
            </div>
          </div>
        </div>
      )}

      {showAddAuthor && (
        <div className="modal-overlay" onClick={() => setShowAddAuthor(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Add New Author</h2>
            <input placeholder="Full Name" value={newAuthor.name} onChange={e => setNewAuthor({ ...newAuthor, name: e.target.value })} />
            <input placeholder="Bio (optional)" value={newAuthor.bio} onChange={e => setNewAuthor({ ...newAuthor, bio: e.target.value })} />
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setShowAddAuthor(false)}>Cancel</button>
              <button className="confirm-btn" onClick={handleAddAuthor}>Add Author</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
