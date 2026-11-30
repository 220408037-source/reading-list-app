
const GENRES = [
  "fiction",
  "non-fiction",
  "science",
  "history",
  "fantasy",
  "other"
];

export function validateBook(data, existingBooks = [], currentId = null) {
  const errors = {};

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return {
      value: null,
      errors: { body: "A valid JSON object is required." }
    };
  }

  const title =
    typeof data.title === "string" ? data.title.trim() : "";

  const author =
    typeof data.author === "string" ? data.author.trim() : "";

  const year = data.year;
  const genre = data.genre;
  const read = data.read === undefined ? false : data.read;
  const rating = data.rating === undefined ? null : data.rating;

  if (title.length < 1 || title.length > 100) {
    errors.title = "Title must contain 1 to 100 characters.";
  }

  if (author.length < 1 || author.length > 100) {
    errors.author = "Author must contain 1 to 100 characters.";
  }

  if (
    !Number.isInteger(year) ||
    year < 1000 ||
    year > new Date().getFullYear()
  ) {
    errors.year = "Year must be a valid integer.";
  }

  if (!GENRES.includes(genre)) {
    errors.genre = "Invalid genre.";
  }

  if (typeof read !== "boolean") {
    errors.read = "Read must be true or false.";
  }

  if (
    rating !== null &&
    (!Number.isInteger(rating) || rating < 1 || rating > 5)
  ) {
    errors.rating = "Rating must be an integer from 1 to 5 or null.";
  }

  if (rating !== null && read !== true) {
    errors.rating = "A book must be read before it can be rated.";
  }

  const duplicate = existingBooks.some(book =>
    book.id !== currentId &&
    book.title.toLowerCase() === title.toLowerCase() &&
    book.author.toLowerCase() === author.toLowerCase()
  );

  if (duplicate) {
    errors.title = "This book already exists for this author.";
  }

  if (Object.keys(errors).length > 0) {
    return { value: null, errors };
  }

  return {
    value: {
      title,
      author,
      year,
      genre,
      read,
      rating
    },
    errors: {}
  };
}
