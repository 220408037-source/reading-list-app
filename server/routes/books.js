
import express from "express";
import mongoose from "mongoose";
import Book from "../models/Book.js";
import Author from "../models/Author.js";

const router = express.Router();

// GET /api/books - Get books with filtering, sorting and pagination
router.get("/", async (req, res) => {
  const {
    author,
    genre,
    read,
    search,
    tag,
    sort = "title",
    order = "asc",
    page = 1,
    limit = 10
  } = req.query;

  const filter = {};

  const allowedGenres = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other"
];

if (genre && !allowedGenres.includes(genre)) {
  return res.status(400).json({
    error: "Invalid genre"
  });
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

  if (search) {
  const matchingAuthors = await Author.find({
    name: { $regex: search, $options: "i" }
  }).select("_id");

  filter.$or = [
    { title: { $regex: search, $options: "i" } },
    { author: { $in: matchingAuthors.map(author => author._id) } }
  ];
}

  const allowedSortFields = ["title", "year", "rating", "createdAt"];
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
    pageSize > 100
  ) {
    return res.status(400).json({ error: "Invalid pagination values" });
  }

  const sortOrder = order === "asc" ? 1 : -1;

  const [books, total] = await Promise.all([
    Book.find(filter)
      .populate("author", "name born")
      .sort({ [sort]: sortOrder })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize),
    Book.countDocuments(filter)
  ]);

  res.set("X-Total-Count", total);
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

// GET /api/books/:id - Get one book
router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const book = await Book.findById(req.params.id).populate("author");

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  res.json(book);
});

// POST /api/books - Create a book
router.post("/", async (req, res) => {
  const authorExists = await Author.exists({ _id: req.body.author });

  if (!authorExists) {
    return res.status(400).json({ error: "Author does not exist" });
  }

  const book = await Book.create(req.body);
  const populatedBook = await book.populate("author");

  res.status(201).json(populatedBook);
});

// PUT /api/books/:id - Update a book
router.put("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  if (req.body.author) {
    if (!mongoose.isValidObjectId(req.body.author)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }

    const authorExists = await Author.exists({ _id: req.body.author });

    if (!authorExists) {
      return res.status(400).json({ error: "Author does not exist" });
    }
  }

 const book = await Book.findById(req.params.id);

if (!book) {
  return res.status(404).json({ error: "Book not found" });
}

Object.assign(book, req.body);

await book.save();

await book.populate("author");

res.json(book);
});

// PATCH /api/books/:id - Partially update a book
router.patch("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  if (req.body.author) {
    if (!mongoose.isValidObjectId(req.body.author)) {
      return res.status(400).json({ error: "Invalid author ID" });
    }

    const authorExists = await Author.exists({
      _id: req.body.author
    });

    if (!authorExists) {
      return res.status(400).json({ error: "Author does not exist" });
    }
  }

  const book = await Book.findById(req.params.id);

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  Object.assign(book, req.body);

  await book.save();
  await book.populate("author");

  res.json(book);
});

// DELETE /api/books/:id - Delete a book
router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const book = await Book.findByIdAndDelete(req.params.id);

  if (!book) {
    return res.status(404).json({ error: "Book not found" });
  }

  res.status(204).end();
});

export default router;
