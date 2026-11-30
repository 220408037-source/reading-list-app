import mongoose from "mongoose";
import { jsonTransform } from "../utils/jsonTransform.js";

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Book title is required"],
      trim: true,
      minlength: [1, "Title cannot be empty"],
      maxlength: [100, "Title cannot exceed 100 characters"]
    },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      required: [true, "Author is required"]
    },

    year: {
      type: Number,
      required: [true, "Year is required"],
      min: 1000,
      max: new Date().getFullYear(),
      validate: {
        validator: Number.isInteger,
        message: "Year must be an integer"
      }
    },

    genre: {
      type: String,
      enum: [
        "fiction",
        "non-fiction",
        "science",
        "history",
        "fantasy",
        "other"
      ],
      default: "other"
    },

    read: {
      type: Boolean,
      default: false
    },

    rating: {
      type: Number,
      default: null,
      min: 1,
      max: 5,
      validate: {
        validator: function (value) {
          if (value === null) return true;
          return this.read === true && Number.isInteger(value);
        },
        message: "Rating must be an integer from 1 to 5 and the book must be read"
      }
    },

    tags: {
      type: [{
        type: String,
        trim: true,
        lowercase: true,
        minlength: 1,
        maxlength: 20
      }],
      default: [],
      validate: {
        validator: function (value) {
          return value.length <= 5;
        },
        message: "A book can have at most 5 tags"
      }
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform: jsonTransform
    }
  }
);

// A book title must be unique for the same author.
// Title comparison is case-insensitive.
bookSchema.index(
  { title: 1, author: 1 },
  {
    unique: true,
    collation: {
      locale: "en",
      strength: 2
    }
  }
);

const Book = mongoose.model("Book", bookSchema);

export default Book;