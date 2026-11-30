# Reading List Application

## Project Description

Reading List is a web application that allows users to manage their personal book collection. Users can add, view, update, delete, search, and filter books.

The application uses Node.js and Express.js for the backend and React for the frontend.

## Technologies Used

- HTML
- CSS
- JavaScript
- React
- Node.js
- Express.js
- REST API

## Project Structure

```text
ReadingList/
├── client/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── App.jsx
│       ├── App.css
│       └── main.jsx
├── server/
│   ├── server.js
│   ├── bookStore.js
│   └── validate.js
└── README.md
```

## Installation and Setup

### Backend

Open a terminal in the server directory and run:

```bash
npm install
node server.js
```

The backend runs at:

http://localhost:3000

### Frontend

Open another terminal in the client directory and run:

```bash
npm install
npm run dev
```

The frontend runs at:

http://localhost:5173

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/books | Get all books |
| GET | /api/books/:id | Get a book by ID |
| POST | /api/books | Add a new book |
| PUT | /api/books/:id | Update a book |
| PATCH | /api/books/:id | Update selected fields |
| DELETE | /api/books/:id | Delete a book |
| GET | /api/stats | Get book statistics |

## Query Parameters

The books endpoint supports:

- genre: Filter books by genre.
- read: Filter read or unread books.
- q: Search by title or author.
- sort: Sort books by title, author, year, rating, or ID.
- order: Ascending or descending order.
- limit: Number of books per page.
- page: Page number.

## Error Handling

The application handles invalid IDs, missing books, validation errors, duplicate books, malformed JSON, and unexpected server errors.

## Features

- Add new books
- Edit existing books
- Delete books
- Mark books as read or unread
- Search books
- Filter by genre and reading status
- Sort and paginate books
- Display reading statistics
- Validate user input

## Data Storage

The application currently uses an in-memory data store. Book data resets when the backend server restarts.

## API Usage Examples

Get all books:
GET /api/books

Get a book by ID:
GET /api/books/1

Add a new book:
POST /api/books

Update a book:
PUT /api/books/1

Partially update a book:
PATCH /api/books/1

Delete a book:
DELETE /api/books/1

Get statistics:
GET /api/stats