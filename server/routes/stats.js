
import express from "express";
import Book from "../models/Book.js";
import Author from "../models/Author.js";

const router = express.Router();

// GET /api/stats - Get library statistics
router.get("/", async (req, res) => {
  const [
    totalBooks,
    totalAuthors,
    readBooks,
    unreadBooks,
    averageRating,
    booksByGenre
  ] = await Promise.all([
    Book.countDocuments(),
    Author.countDocuments(),
    Book.countDocuments({ read: true }),
    Book.countDocuments({ read: false }),
    Book.aggregate([
      { $match: { rating: { $ne: null } } },
      { $group: { _id: null, average: { $avg: "$rating" } } }
    ]),
    Book.aggregate([
      {
        $group: {
          _id: "$genre",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ])
  ]);

  res.json({
    totalBooks,
    totalAuthors,
    readBooks,
    unreadBooks,
    averageRating: averageRating[0]?.average || 0,
    booksByGenre
  });
});

export default router;
