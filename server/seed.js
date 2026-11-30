import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Author from "./models/Author.js";
import Book from "./models/Book.js";

async function seedDatabase() {
  try {
    await connectDB();

    // Clear existing collections
    await Book.deleteMany({});
    await Author.deleteMany({});

    // Create authors
    const authors = await Author.create([
      { name: "George Orwell", born: 1903 },
      { name: "J.K. Rowling", born: 1965 },
      { name: "Yuval Noah Harari", born: 1976 },
      { name: "Agatha Christie", born: 1890 }
    ]);

    // Create books
    const books = [
      {
        title: "1984",
        author: authors[0]._id,
        year: 1949,
        genre: "fiction",
        read: true,
        rating: 5,
        tags: ["classic", "dystopia"]
      },
      {
        title: "Animal Farm",
        author: authors[0]._id,
        year: 1945,
        genre: "fiction",
        read: true,
        rating: 4,
        tags: ["politics"]
      },
      {
        title: "Harry Potter and the Philosopher's Stone",
        author: authors[1]._id,
        year: 1997,
        genre: "fantasy",
        read: true,
        rating: 5,
        tags: ["magic", "adventure"]
      },
      {
        title: "Harry Potter and the Chamber of Secrets",
        author: authors[1]._id,
        year: 1998,
        genre: "fantasy",
        read: false,
        tags: ["magic"]
      },
      {
        title: "Sapiens",
        author: authors[2]._id,
        year: 2011,
        genre: "non-fiction",
        read: true,
        rating: 5,
        tags: ["history", "science"]
      },
      {
        title: "Homo Deus",
        author: authors[2]._id,
        year: 2015,
        genre: "science",
        read: false,
        tags: ["future"]
      },
      {
        title: "Murder on the Orient Express",
        author: authors[3]._id,
        year: 1934,
        genre: "fiction",
        read: false,
        tags: ["mystery"]
      },
      {
        title: "And Then There Were None",
        author: authors[3]._id,
        year: 1939,
        genre: "fiction",
        read: true,
        rating: 4,
        tags: ["mystery", "classic"]
      }
    ];

    await Book.create(books);

    console.log("Database seeded successfully!");
    console.log(`Authors created: ${authors.length}`);
    console.log(`Books created: ${books.length}`);

  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();