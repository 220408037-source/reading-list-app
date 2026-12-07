import express from "express";
import Book from "../models/Book.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const [total, read, unread, ratingResult, genreResults] = await Promise.all([
    Book.countDocuments(),
    Book.countDocuments({ read: true }),
    Book.countDocuments({ read: false }),
    Book.aggregate([
      { $match: { rating: { $ne: null } } },
      { $group: { _id: null, average: { $avg: "$rating" } } }
    ]),
    Book.aggregate([
      { $group: { _id: "$genre", count: { $sum: 1 } } }
    ])
  ]);

  const averageRating = ratingResult.length
    ? Number(ratingResult[0].average.toFixed(2))
    : null;
  const byGenre = Object.fromEntries(
    genreResults.map(item => [item._id, item.count])
  );

  res.json({ total, read, unread, averageRating, byGenre });
});

export default router;
