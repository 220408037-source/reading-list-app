
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";

import authorsRouter from "./routes/authors.js";
import booksRouter from "./routes/books.js";
import statsRouter from "./routes/stats.js";

const app = express();

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN =
  process.env.CLIENT_ORIGIN || "http://localhost:5173";

app.use(cors({
  origin: CLIENT_ORIGIN
}));

app.use(express.json());

// Home route
app.get("/", (req, res) => {
  res.json({
    message: "Reading List API is running!"
  });
});

// MongoDB API routes
app.use("/api/authors", authorsRouter);
app.use("/api/books", booksRouter);
app.use("/api/stats", statsRouter);

// Test route for error handling
app.get("/api/crash", async (req, res) => {
  throw new Error("This is a test error");
});

// 404 - Unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    error: "Not found"
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error(error);

  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({
      error: "Invalid JSON"
    });
  }

  if (error.name === "ValidationError" ||
      error.name === "CastError") {
    return res.status(400).json({
      error: error.message
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      error: "Duplicate record"
    });
  }

  return res.status(500).json({
    error: "Internal Server Error",
    message: process.env.NODE_ENV === "development"
      ? error.message
      : "Something went wrong"
  });
});

// Start server after database connection
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
});
