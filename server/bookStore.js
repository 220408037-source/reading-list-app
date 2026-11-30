
let books = [
  {
    id: 1,
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    year: 1925,
    genre: "fiction",
    read: true,
    rating: 5
  },
  {
    id: 2,
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    year: 1988,
    genre: "science",
    read: true,
    rating: 4
  },
  {
    id: 3,
    title: "Harry Potter",
    author: "J.K. Rowling",
    year: 1997,
    genre: "fantasy",
    read: false,
    rating: null
  },
  {
    id: 4,
    title: "1984",
    author: "George Orwell",
    year: 1949,
    genre: "fiction",
    read: false,
    rating: null
  },
  {
    id: 5,
    title: "Sapiens",
    author: "Yuval Noah Harari",
    year: 2011,
    genre: "history",
    read: true,
    rating: 5
  },
  {
    id: 6,
    title: "Clean Code",
    author: "Robert C. Martin",
    year: 2008,
    genre: "science",
    read: false,
    rating: null
  }
];

let nextId = 7;

function copyBook(book) {
  return { ...book };
}

function delay() {
  return new Promise(resolve => setTimeout(resolve, 100));
}

export async function getBooks() {
  await delay();
 return books.map(copyBook);
}

export async function getBookById(id) {
  await delay();
  const book = books.find(book => book.id === id);
 return book ? copyBook(book) : null;
}

export async function addBook(bookData) {
  await delay();

  const newBook = {
    id: nextId++,
    ...bookData
  };

  books = [...books, newBook];

  return newBook;
}

export async function updateBook(id, changes) {
  await delay();

  const existingBook = books.find(book => book.id === id);

  if (!existingBook) {
    return null;
  }

  const updatedBook = {
    ...existingBook,
    ...changes,
    id
  };

  books = books.map(book =>
    book.id === id ? updatedBook : book
  );

  return updatedBook;
}

export async function deleteBook(id) {
  await delay();

  const exists = books.some(book => book.id === id);

  if (!exists) {
    return false;
  }

  books = books.filter(book => book.id !== id);

  return true;
}
