
import { useEffect, useState } from "react";
import {
  getBooks,
  getStats,
  createBook,
  updateBook,
  patchBook,
  removeBook
} from "./api/books";

import { getAuthors } from "./api/authors";

import "./App.css";

const emptyForm = {
  title: "",
  author: "",
  year: new Date().getFullYear(),
  genre: "fiction",
  read: false,
  rating: null
};

function App() {
  const [books, setBooks] = useState([]);
  const [stats, setStats] = useState(null);
  const [authors, setAuthors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [read, setRead] = useState("");
  const [sort, setSort] = useState("id");
  const [order, setOrder] = useState("asc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const limit = 50;

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (genre) params.set("genre", genre);
      if (read !== "") params.set("read", read);
      params.set("sort", sort);
      params.set("order", order);
      params.set("limit", String(limit));
      params.set("page", String(page));

      try {
        const [bookData, statsData, authorsData] = await Promise.all([
  getBooks(`?${params.toString()}`, {
    signal: controller.signal
  }),
  getStats({ signal: controller.signal }),
  getAuthors()
]);

        if (controller.signal.aborted) return;

       const items = bookData.data || [];
        setBooks(items);
       setTotalPages(bookData.pagination?.totalPages || 1);
        setStats(statsData);
        setAuthors(authorsData);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => controller.abort();
  }, [search, genre, read, sort, order, page]);

  function updateForm(event) {
    const { name, value, type, checked } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: type === "checkbox"
        ? checked
        : name === "year"
          ? Number(value)
          : name === "rating"
            ? value === "" ? null : Number(value)
            : value
    }));
  }

  async function refreshStats() {
    try {
      const data = await getStats();
      setStats(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      if (editingId !== null) {
        await updateBook(editingId, form);
      } else {
        await createBook(form);
      }

      setForm(emptyForm);
      setEditingId(null);
      setPage(1);

      // Refresh the list and statistics
      const params = new URLSearchParams({
       ...(search.trim() ? { search: search.trim() } : {}),
        ...(genre ? { genre } : {}),
        ...(read !== "" ? { read } : {}),
        sort,
        order,
        limit: String(limit),
        page: "1"
      });

      const [data, newStats] = await Promise.all([
        getBooks(`?${params.toString()}`),
        getStats()
      ]);

      setBooks(data.data || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setStats(newStats);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(book) {
    setEditingId(book.id);
    setForm({
      title: book.title,
     author: book.author?.id || book.author,
      year: book.year,
      genre: book.genre,
      read: book.read,
      rating: book.rating
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function toggleRead(book) {
    setError("");

    try {
      await patchBook(book.id, {
        read: !book.read,
        rating: book.read ? null : book.rating
      });

      const data = await getBooks(
        `?limit=${limit}&page=${page}&sort=${sort}&order=${order}`
      );

      setBooks(data.data || []);
      await refreshStats();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this book?")) {
      return;
    }

    try {
      await removeBook(id);
      setBooks(previous => previous.filter(book => book.id !== id));
      await refreshStats();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="brand">📚 Reading List</div>
        <p>Keep track of the books you love.</p>
      </header>

      <main className="container">
        {stats && (
          <section className="stats">
            <div className="stat-card">
              <span>Total Books</span>
              <strong>{stats.totalBooks}</strong>
            </div>
            <div className="stat-card">
              <span>Read</span>
              <strong>{stats.readBooks}</strong>
            </div>
            <div className="stat-card">
              <span>Unread</span>
              <strong>{stats.unreadBooks}</strong>
            </div>
            <div className="stat-card">
              <span>Average Rating</span>
              <strong>{stats.averageRating ?? "—"}</strong>
            </div>
          </section>
        )}

        <section className="form-card">
          <h2>{editingId !== null ? "Edit Book" : "Add New Book"}</h2>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <input
                name="title"
                placeholder="Book title"
                value={form.title}
                onChange={updateForm}
                required
                minLength={1}
                maxLength={100}
              />

             <select
  name="author"
  value={form.author}
  onChange={updateForm}
  required
>
  <option value="">Select an author</option>
  {authors.map(author => (
    <option key={author.id} value={author.id}>
      {author.name}
    </option>
  ))}
</select>

              <input
                name="year"
                type="number"
                min="1000"
                max={new Date().getFullYear()}
                value={form.year}
                onChange={updateForm}
                required
              />

              <select
                name="genre"
                value={form.genre}
                onChange={updateForm}
              >
                {["fiction", "non-fiction", "science", "history", "fantasy", "other"].map(item => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <label className="checkbox">
              <input
                type="checkbox"
                name="read"
                checked={form.read}
                onChange={updateForm}
              />
              I have read this book
            </label>

            <label className="field-label">
              Rating
              <select
                name="rating"
                value={form.rating ?? ""}
                onChange={updateForm}
                disabled={!form.read}
              >
                <option value="">No rating</option>
                {[1, 2, 3, 4, 5].map(number => (
                  <option key={number} value={number}>
                    {number} / 5
                  </option>
                ))}
              </select>
            </label>

            <div className="form-actions">
              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : editingId !== null ? "Update Book" : "Add Book"}
              </button>

              {editingId !== null && (
                <button type="button" className="secondary" onClick={cancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="books-section">
          <h2>My Books</h2>

          <div className="filters">
            <input
              placeholder="Search title or author..."
              value={search}
              onChange={event => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />

            <select value={genre} onChange={event => {
              setGenre(event.target.value);
              setPage(1);
            }}>
              <option value="">All genres</option>
              {["fiction", "non-fiction", "science", "history", "fantasy", "other"].map(item => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <select value={read} onChange={event => {
              setRead(event.target.value);
              setPage(1);
            }}>
              <option value="">All books</option>
              <option value="true">Read</option>
              <option value="false">Unread</option>
            </select>

            <select value={sort} onChange={event => setSort(event.target.value)}>
              <option value="title">Title</option>
              <option value="author">Author</option>
              <option value="year">Year</option>
              <option value="rating">Rating</option>
            </select>

            <select value={order} onChange={event => setOrder(event.target.value)}>
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>

          {error && <div className="error">{error}</div>}

          {loading ? (
            <p className="message">Loading books...</p>
          ) : books.length === 0 ? (
            <p className="message">No books found.</p>
          ) : (
            <div className="book-grid">
              {books.map(book => (
                <article className="book-card" key={book.id}>
                  <div className="book-top">
                    <span className="genre-tag">{book.genre}</span>
                    <span className={book.read ? "read-tag" : "unread-tag"}>
                      {book.read ? "Read" : "Unread"}
                    </span>
                  </div>

                  <h3>{book.title}</h3>
                  <p className="author">{book.author?.name || "Unknown author"}</p>
                  <p>Published: {book.year}</p>
                  <p>Rating: {book.rating ?? "Not rated"}</p>

                  <div className="book-actions">
                    <button onClick={() => toggleRead(book)}>
                      {book.read ? "Mark Unread" : "Mark Read"}
                    </button>
                    <button className="secondary" onClick={() => startEdit(book)}>
                      Edit
                    </button>
                    <button className="danger" onClick={() => handleDelete(book.id)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="pagination">
            <button
              disabled={page <= 1}
              onClick={() => setPage(current => current - 1)}
            >
              Previous
            </button>

            <span>Page {page} of {totalPages}</span>

            <button
              disabled={page >= totalPages}
              onClick={() => setPage(current => current + 1)}
            >
              Next
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
