
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";

import {
  getBooks,
  getBookById,
  addBook,
  updateBook,
  deleteBook
} from "./bookStore.js";

import { validateBook } from "./validate.js";

const app = express();

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN =
  process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({
  origin: CLIENT_ORIGIN
}));

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Reading List API is running!" });
});

// GET all books with query options
app.get("/api/books", async (req, res, next) => {
  try {
    const allowedParams = [
      "genre", "read", "q", "sort", "order", "limit", "page"
    ];

    // Check for repeated or unknown parameters
    for (const key of Object.keys(req.query)) {
      if (!allowedParams.includes(key) || Array.isArray(req.query[key])) {
        return res.status(400).json({
          error: "Invalid or repeated query parameter"
        });
      }
    }

    const {
      genre,
      read,
      q,
      sort = "id",
      order = "asc",
      limit = "50",
      page = "1"
    } = req.query;

    const genres = [
      "fiction",
      "non-fiction",
      "science",
      "history",
      "fantasy",
      "other"
    ];

    const sortFields = ["title", "author", "year", "rating", "id"];

    // Validate query parameters
    if (genre !== undefined && !genres.includes(genre)) {
      return res.status(400).json({
        error: "Invalid genre"
      });
    }

    if (read !== undefined && !["true", "false"].includes(read)) {
      return res.status(400).json({
        error: "Invalid read value"
      });
    }

    if (q !== undefined && typeof q !== "string") {
      return res.status(400).json({
        error: "Invalid search query"
      });
    }

    if (!sortFields.includes(sort)) {
      return res.status(400).json({
        error: "Invalid sort field"
      });
    }

    if (!["asc", "desc"].includes(order)) {
      return res.status(400).json({
        error: "Invalid order"
      });
    }

    if (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 50) {
      return res.status(400).json({
        error: "Limit must be between 1 and 50"
      });
    }

    if (!/^\d+$/.test(page) || Number(page) < 1) {
      return res.status(400).json({
        error: "Page must be a positive integer"
      });
    }

    const books = await getBooks();

    // Filtering
    let result = books.filter(book => {
      if (genre && book.genre !== genre) return false;

      if (read !== undefined && book.read !== (read === "true")) {
        return false;
      }

      if (q) {
        const search = q.toLocaleLowerCase();

        const matchesTitle = book.title.toLocaleLowerCase().includes(search);
        const matchesAuthor = book.author.toLocaleLowerCase().includes(search);

        if (!matchesTitle && !matchesAuthor) return false;
      }

      return true;
    });

    // Sorting without changing the original array
    result = [...result].sort((a, b) => {
      const aValue = a[sort];
      const bValue = b[sort];

      // Unrated books always stay last
      if (sort === "rating") {
        if (aValue === null) return bValue === null ? 0 : 1;
        if (bValue === null) return -1;
      }

      let comparison;

      if (typeof aValue === "string") {
        comparison = aValue.localeCompare(bValue, undefined, {
          sensitivity: "base"
        });
      } else {
        comparison = aValue - bValue;
      }

      return order === "asc" ? comparison : -comparison;
    });

    // Pagination
    const total = result.length;
    const pageSize = Number(limit);
    const currentPage = Number(page);

    const startIndex = (currentPage - 1) * pageSize;

    const paginatedBooks = result.slice(
      startIndex,
      startIndex + pageSize
    );

    return res.status(200).json({
      items: paginatedBooks,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize)
    });

  } catch (error) {
    next(error);
  }
});


// GET one book by ID
app.get("/api/books/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "Invalid ID"
      });
    }

    const book = await getBookById(id);

    if (!book) {
      return res.status(404).json({
        error: "Book not found"
      });
    }

    res.status(200).json(book);
  } catch (error) {
    next(error);
  }
});

// POST - Add a new book
app.post("/api/books", async (req, res, next) => {
  try {
    const books = await getBooks();

    const result = validateBook(req.body, books);

    if (Object.keys(result.errors).length > 0) {
      const isDuplicate = Object.values(result.errors)
        .some(message => message.toLowerCase().includes("already exists"));

      return res.status(isDuplicate ? 409 : 400).json({
        error: isDuplicate ? "Duplicate book" : "Validation failed",
        details: result.errors
      });
    }

    const newBook = await addBook(result.value);

    res.location(`/api/books/${newBook.id}`);
    return res.status(201).json(newBook);

  } catch (error) {
    next(error);
  }
});


// PUT - Update an existing book
app.put("/api/books/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "Invalid ID"
      });
    }

    const books = await getBooks();
    const existingBook = await getBookById(id);

    if (!existingBook) {
      return res.status(404).json({
        error: "Book not found"
      });
    }

    const updatedData = {
      ...existingBook,
      ...req.body
    };

    const result = validateBook(
      updatedData,
      books.filter(book => book.id !== id),
      id
    );

    if (Object.keys(result.errors).length > 0) {
      return res.status(400).json({
        error: "Validation failed",
        details: result.errors
      });
    }

    const updatedBook = await updateBook(id, result.value);

    return res.status(200).json(updatedBook);

  } catch (error) {
    next(error);
  }
});

// DELETE - Delete a book
app.delete("/api/books/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "Invalid ID"
      });
    }

    const deleted = await deleteBook(id);

    if (!deleted) {
      return res.status(404).json({
        error: "Book not found"
      });
    }

    return res.status(204).end();

  } catch (error) {
    next(error);
  }
});

// PATCH - Update only the sent fields
app.patch("/api/books/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "Invalid ID"
      });
    }

    const books = await getBooks();
    const existingBook = await getBookById(id);

    if (!existingBook) {
      return res.status(404).json({
        error: "Book not found"
      });
    }

    const updatedData = {
      ...existingBook,
      ...req.body
    };

    const result = validateBook(
      updatedData,
      books.filter(book => book.id !== id),
      id
    );

    if (Object.keys(result.errors).length > 0) {
      const isDuplicate = Object.values(result.errors)
        .some(message => message.toLowerCase().includes("already exists"));

      return res.status(isDuplicate ? 409 : 400).json({
        error: isDuplicate ? "Duplicate book" : "Validation failed",
        details: result.errors
      });
    }

    const updatedBook = await updateBook(id, result.value);

    return res.status(200).json(updatedBook);

  } catch (error) {
    next(error);
  }
});

// GET - Book statistics
app.get("/api/stats", async (req, res, next) => {
  try {
    const books = await getBooks();

    const total = books.length;

    const read = books.filter(book => book.read).length;

    const unread = total - read;

    const ratedBooks = books.filter(book => book.rating !== null);

    const averageRating = ratedBooks.length > 0
      ? Number((
          ratedBooks.reduce((sum, book) => sum + book.rating, 0) /
          ratedBooks.length
        ).toFixed(1))
      : null;

    const byGenre = {};

    books.forEach(book => {
      byGenre[book.genre] = (byGenre[book.genre] || 0) + 1;
    });

    return res.status(200).json({
      total,
      read,
      unread,
      averageRating,
      byGenre
    });

  } catch (error) {
    next(error);
  }
});

// Test route for error handling
app.get("/api/crash", async (req, res) => {
  throw new Error("This is a test error");
});

// 404 - Unknown API routes
app.use("/api", (req, res) => {
  return res.status(404).json({
    error: "Not found"
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error(error);

  // Malformed JSON
  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({
      error: "Invalid JSON"
    });
  }
  
return res.status(500).json({
  error: "Internal Server Error",
  message: process.env.NODE_ENV === "development"
    ? error.message
    : "Something went wrong"
});
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});