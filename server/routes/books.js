import express from "express";
import mongoose from "mongoose";
import Book from "../models/Book.js";
import Author from "../models/Author.js";

const router = express.Router();
const allowedGenres = ["fiction", "non-fiction", "science", "history", "fantasy", "other"];

// GET /api/books - filter, search, sort and paginate books
router.get("/", async (req, res) => {
  for (const [key, value] of Object.entries(req.query)) {
    if (Array.isArray(value)) {
      return res.status(400).json({ error: `Query parameter '${key}' cannot be repeated` });
    }
  }

  const {
    author,
    genre,
    read,
    q,
    tag,
    sort = "id",
    order = "asc",
    page = 1,
    limit = 50
  } = req.query;

  const filter = {};

  if (genre && !allowedGenres.includes(genre)) {
    return res.status(400).json({ error: "Invalid genre" });
  }

  if (author) {
    if (!mongoose.isValidObjectId(author)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }
    filter.author = author;
  }

  if (genre) filter.genre = genre;

  if (read !== undefined) {
    if (!["true", "false"].includes(read)) {
      return res.status(400).json({ error: "Read must be true or false" });
    }
    filter.read = read === "true";
  }

  if (tag) filter.tags = tag.toLowerCase();

  if (q) {
    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const matchingAuthors = await Author.find({
      name: { $regex: escapedQ, $options: "i" }
    }).select("_id");

    filter.$or = [
      { title: { $regex: escapedQ, $options: "i" } },
      { author: { $in: matchingAuthors.map(item => item._id) } }
    ];
  }

  const allowedSortFields = ["id", "title", "author", "year", "rating"];
  if (!allowedSortFields.includes(sort)) {
    return res.status(400).json({ error: "Invalid sort field" });
  }

  if (!["asc", "desc"].includes(order)) {
    return res.status(400).json({ error: "Invalid sort order" });
  }

  const pageNumber = Number(page);
  const pageSize = Number(limit);
  if (
    !Number.isInteger(pageNumber) ||
    !Number.isInteger(pageSize) ||
    pageNumber < 1 ||
    pageSize < 1 ||
    pageSize > 50
  ) {
    return res.status(400).json({ error: "Invalid pagination values" });
  }

  const allBooks = await Book.find(filter).populate("author", "name born");
  const sortedBooks = [...allBooks].sort((a, b) => {
    let comparison = 0;

    // Books without a rating must stay last in either sort direction.
    if (sort === "rating") {
      if (a.rating == null && b.rating != null) return 1;
      if (a.rating != null && b.rating == null) return -1;
    }

    switch (sort) {
      case "title":
        comparison = a.title.localeCompare(b.title, "tr");
        break;
      case "author":
        comparison = (a.author?.name || "").localeCompare(b.author?.name || "", "tr");
        break;
      case "year":
        comparison = a.year - b.year;
        break;
      case "rating":
        comparison = (a.rating ?? 0) - (b.rating ?? 0);
        break;
      case "id":
        comparison = String(a._id).localeCompare(String(b._id));
        break;
    }

    return order === "asc" ? comparison : -comparison;
  });

  const total = sortedBooks.length;
  const books = sortedBooks.slice((pageNumber - 1) * pageSize, pageNumber * pageSize);

  res.set("X-Total-Count", String(total));
  res.json({
    data: books,
    pagination: {
      total,
      page: pageNumber,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize)
    }
  });
});

// GET /api/books/:id - retrieve one book
router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const book = await Book.findById(req.params.id).populate("author");
  if (!book) return res.status(404).json({ error: "Book not found" });
  res.json(book);
});

// POST /api/books - create a book; never accept a client-supplied id
router.post("/", async (req, res) => {
  const body = req.body || {};
  const { title, author, year, genre, read, rating, tags } = body;

  if (!mongoose.isValidObjectId(author)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  const authorExists = await Author.exists({ _id: author });
  if (!authorExists) {
    return res.status(400).json({ error: "Author does not exist" });
  }

  const book = await Book.create({ title, author, year, genre, read, rating, tags });
  await book.populate("author");
  res.location("/api/books/" + book.id).status(201).json(book);
});

// PUT /api/books/:id - replace a book using a complete representation
router.put("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const body = req.body || {};
  const requiredFields = ["title", "author", "year", "genre", "read"];
  if (requiredFields.some(field => body[field] === undefined)) {
    return res.status(400).json({ error: "PUT requires a complete book representation" });
  }

  if (!mongoose.isValidObjectId(body.author)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }
  const authorExists = await Author.exists({ _id: body.author });
  if (!authorExists) {
    return res.status(400).json({ error: "Author does not exist" });
  }

  const book = await Book.findById(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });

  book.set({
    title: body.title,
    author: body.author,
    year: body.year,
    genre: body.genre,
    read: body.read,
    rating: body.rating === undefined ? null : body.rating,
    tags: body.tags === undefined ? [] : body.tags
  });

  await book.save();
  await book.populate("author");
  res.json(book);
});

// PATCH /api/books/:id - update only recognized fields that were sent
router.patch("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const body = req.body || {};
  if (body.author !== undefined) {
    if (!mongoose.isValidObjectId(body.author)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }
    const authorExists = await Author.exists({ _id: body.author });
    if (!authorExists) {
      return res.status(400).json({ error: "Author does not exist" });
    }
  }

  const book = await Book.findById(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });

  const allowedFields = ["title", "author", "year", "genre", "read", "rating", "tags"];
  for (const field of allowedFields) {
    if (Object.hasOwn(body, field)) book.set(field, body[field]);
  }

  await book.save();
  await book.populate("author");
  res.json(book);
});

// DELETE /api/books/:id - delete a book
router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const book = await Book.findByIdAndDelete(req.params.id);
  if (!book) return res.status(404).json({ error: "Book not found" });
  res.status(204).end();
});

export default router;
