
import express from "express";
import mongoose from "mongoose";
import Author from "../models/Author.js";
import Book from "../models/Book.js";

const router = express.Router();

// GET /api/authors - Get all authors
router.get("/", async (req, res) => {
  const authors = await Author.find().sort({ name: 1 });
  res.json(authors);
});

// GET /api/authors/:id - Get one author
router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  const author = await Author.findById(req.params.id);

  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  res.json(author);
});

// POST /api/authors - Create an author
router.post("/", async (req, res) => {
  const author = await Author.create({
    name: req.body.name,
    born: req.body.born
  });

  res.status(201).json(author);
});

// PUT /api/authors/:id - Update an author
router.put("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  const author = await Author.findByIdAndUpdate(
    req.params.id,
    {
      name: req.body.name,
      born: req.body.born
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  res.json(author);
});

// DELETE /api/authors/:id - Delete an author
router.delete("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: "Invalid author ID" });
  }

  const hasBooks = await Book.exists({ author: req.params.id });

  if (hasBooks) {
    return res.status(409).json({
      error: "Cannot delete an author who has books"
    });
  }

  const author = await Author.findByIdAndDelete(req.params.id);

  if (!author) {
    return res.status(404).json({ error: "Author not found" });
  }

  res.status(204).end();
});

export default router;
