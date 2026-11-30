import mongoose from "mongoose";
import { jsonTransform } from "../utils/jsonTransform.js";

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      minlength: [1, "Author name cannot be empty"],
      maxlength: [100, "Author name cannot exceed 100 characters"],
      unique: true
    },

    born: {
      type: Number,
      min: 1000,
      max: new Date().getFullYear()
    }
  },
  {
  timestamps: true,
  toJSON: {
    transform: jsonTransform
  }
}
);

const Author = mongoose.model("Author", authorSchema);

export default Author;