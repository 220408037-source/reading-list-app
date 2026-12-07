# Reading List â€” Assignment 10

## Project overview

A full-stack reading list application built with React, Node.js, Express 5, MongoDB and Mongoose. Users can manage books and authors, update reading status and ratings, search the collection, filter by genre or tags, sort results, paginate, and view library statistics.

## Technologies

- React and Vite
- Node.js with ES Modules
- Express 5
- MongoDB and Mongoose
- Docker Compose
- Fetch API

## Project structure

```text
ReadingList/
â”œâ”€â”€ client/
â”‚   â””â”€â”€ src/
â”‚       â”œâ”€â”€ api/                 # Centralized Fetch API modules
â”‚       â”œâ”€â”€ App.jsx
â”‚       â”œâ”€â”€ App.css
â”‚       â””â”€â”€ main.jsx
â”œâ”€â”€ server/
â”‚   â”œâ”€â”€ config/db.js
â”‚   â”œâ”€â”€ models/                  # Book and Author schemas
â”‚   â”œâ”€â”€ routes/                  # Books, authors and statistics
â”‚   â”œâ”€â”€ utils/jsonTransform.js
â”‚   â”œâ”€â”€ seed.js
â”‚   â”œâ”€â”€ server.js
â”‚   â””â”€â”€ package.json
â”œâ”€â”€ docker-compose.yml
â””â”€â”€ README.md
```

## Setup and run

Requirements: Node.js, npm, Docker Desktop and Git.

1. Clone the repository and enter the project folder:

```bash
git clone https://github.com/220408037-source/reading-list-app.git
cd reading-list-app
```

2. Start MongoDB from the project root:

```bash
docker compose up -d
```

3. Install backend dependencies and seed the database:

```bash
cd server
npm install
npm run seed
```

**Warning:** the seed script clears the Books and Authors collections before inserting four sample authors and eight sample books.

4. Start the backend in the `server` directory:

```bash
npm run dev
```

The API uses port 3000 by default. Optional server variables are `PORT`, `MONGODB_URI` and `CLIENT_ORIGIN`. Defaults are `3000`, `mongodb://127.0.0.1:27017/readinglist` and `http://localhost:5173`.

5. Open another terminal and start the client:

```bash
cd client
npm install
```

Create `client/.env` with:

```env
VITE_API_URL=http://localhost:3000
```

Then run:

```bash
npm run dev
```

Open the local URL shown by Vite (normally `http://localhost:5173`). Do not commit the real `.env` file. The repository includes `.env.example` as a template.

## MongoDB models

**Author** documents contain a required, trimmed, unique name and an optional birth year. **Book** documents contain title, an Author ObjectId reference, publication year, genre, read status, rating and tags. Mongoose schema validation checks lengths, year ranges, allowed genres, integer ratings from 1 to 5, and the rule that a rating can only be set for a read book. Tags are normalized and limited to five. A case-insensitive compound unique index prevents the same title from being stored twice for one author. Book routes use `populate()` to return author information.

## API endpoints

Base URL: `http://localhost:3000`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/books` | List, filter, search, sort and paginate books |
| GET | `/api/books/:id` | Retrieve one book |
| POST | `/api/books` | Create a book (201 and `Location` header) |
| PUT | `/api/books/:id` | Replace a book using a complete representation |
| PATCH | `/api/books/:id` | Update only supplied recognized fields |
| DELETE | `/api/books/:id` | Delete a book (204, empty response body) |
| GET | `/api/authors` | List authors |
| GET | `/api/authors/:id` | Retrieve one author |
| POST | `/api/authors` | Create an author |
| PUT | `/api/authors/:id` | Update an author |
| DELETE | `/api/authors/:id` | Delete an author when no books reference it |
| GET | `/api/stats` | Calculate current library statistics |

### Book-list query parameters

| Parameter | Description |
|---|---|
| `q` | Case-insensitive search in book title and author name |
| `author` | Filter by Author ObjectId |
| `genre` | Filter by one of the supported genres |
| `read` | `true` or `false` |
| `tag` | Filter by tag |
| `sort` | `id`, `title`, `author`, `year` or `rating` (default `id`) |
| `order` | `asc` (default) or `desc` |
| `page` | Page number, default `1` |
| `limit` | Page size from 1 to 50, default `50` |

Query parameters cannot be repeated. For example, `?genre=fiction&genre=history` returns 400. Books without a rating remain last when sorting by rating. The list response contains `data` and `pagination` (`total`, `page`, `limit`, `totalPages`) and the `X-Total-Count` header.

### Statistics response

`GET /api/stats` returns `total`, `read`, `unread`, `averageRating` and `byGenre`. The values are calculated from the current MongoDB records each time the endpoint is called. `averageRating` is `null` when there are no rated books; `byGenre` includes only genres that have at least one book.

## Client behaviour

Fetch calls are centralized in `client/src/api`. The API base URL is read from `import.meta.env.VITE_API_URL`. The client has loading, error and empty states; book add/edit/delete; read-status and rating updates; search; genre, read-status and tag filters; sort controls; pagination; and a statistics panel. Requests use AbortController cleanup to cancel stale list requests. UI state is updated after the server confirms a successful write.

## Error handling

The server parses JSON before mounting routes. Invalid data and IDs return 400, missing records return 404, duplicate records return 409, unknown API routes return JSON 404, malformed JSON returns JSON 400, and unexpected errors return `{ "error": "Something went wrong" }`. Successful deletion returns 204 with no body. The intentionally failing `GET /api/crash` endpoint is included to verify the async error middleware.

## Test commands

Start MongoDB and the backend first. Use `curl.exe` in Windows PowerShell. Replace the example IDs with IDs returned by `GET /api/authors` and `GET /api/books`.

```powershell
$base = "http://localhost:3000"
$authorId = "PASTE_REAL_AUTHOR_OBJECT_ID"
$bookId = "PASTE_REAL_BOOK_OBJECT_ID"

# 1. Combined query parameters (200)
curl.exe --include "$base/api/books?genre=fiction&read=true&sort=title&order=asc&limit=10&page=1"

# 2. One book (200)
curl.exe --include "$base/api/books/$bookId"

# 3. Create a book (201; response must include Location)
$body = '{"title":"Assignment 10 Test Book","author":"' + $authorId + '","year":2024,"genre":"fiction","read":false,"rating":null}'
curl.exe --include -X POST "$base/api/books" -H "Content-Type: application/json" -d $body

# 4. Invalid body (400)
curl.exe --include -X POST "$base/api/books" -H "Content-Type: application/json" -d '{"title":"","year":500}'

# 5. Repeated query parameter (400)
curl.exe --include "$base/api/books?genre=fiction&genre=history"

# 6. Valid-looking but missing MongoDB ID (404)
curl.exe --include "$base/api/books/507f1f77bcf86cd799439011"

# 7. Duplicate: repeat the same valid POST body from test 3 (409)
curl.exe --include -X POST "$base/api/books" -H "Content-Type: application/json" -d $body

# 8. PUT: send all required fields for an existing book (200)
$putBody = '{"title":"Assignment 10 Test Book Updated","author":"' + $authorId + '","year":2024,"genre":"fiction","read":false,"rating":null,"tags":[]}'
curl.exe --include -X PUT "$base/api/books/$bookId" -H "Content-Type: application/json" -d $putBody

# 9. PATCH the same book (200)
curl.exe --include -X PATCH "$base/api/books/$bookId" -H "Content-Type: application/json" -d '{"read":true,"rating":5}'

# 10. Delete (204), then repeat (404)
curl.exe --include -X DELETE "$base/api/books/$bookId"
curl.exe --include -X DELETE "$base/api/books/$bookId"

# 11. Statistics before and after a successful change
curl.exe --include "$base/api/stats"

# 12. CORS preflight (OPTIONS)
curl.exe --include -X OPTIONS "$base/api/books" -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: POST" -H "Access-Control-Request-Headers: content-type"
```

### Required testing evidence â€” complete with actual local results

Paste the real `curl.exe --include` output (status line, response headers and body) for the required cases above. Do not write expected results as if they were observed. Add a screenshot of the browser DevTools Network tab showing the `OPTIONS` preflight request and its response headers. For statistics, include one response before and one after a successful book change.

## Reasoning questions

1. **Why is the book ID a route parameter while genre and sort are query parameters?** An ID identifies one specific resource, so it belongs in `/api/books/:id`. Genre, search, sorting and pagination describe how to retrieve a collection, so they belong in the query string. An ID could technically be sent as a query parameter, but that would be a different endpoint design.
2. **What happens without `express.json()`?** Express does not parse the incoming JSON body into `req.body`. Run the POST experiment, record the status and error actually observed, then restore the middleware before submission.
3. **Why return after an early 404 response?** `return` stops the handler. Without it, later code may execute and try to send another response after the first response has already been sent.
4. **When is PATCH better than PUT?** PATCH is useful for changing only a book's read status or rating. PUT is appropriate when replacing the complete book representation.
5. **What happens when CLIENT_ORIGIN is wrong?** The browser blocks JavaScript from reading a response that lacks the matching CORS allow-origin header. The request may still reach the server. A curl request is not subject to browser CORS enforcement. Record the actual browser-console and server observations.
6. **Why validate on the server if the client already validates?** Client checks can be bypassed by direct HTTP requests. Server-side validation protects the database regardless of which client sends the request.
7. **What happens to data after restarting the server?** React state is temporary, while book and author records are stored in MongoDB. Verify persistence by restarting the Node process and requesting the same record again. The Docker named volume stores MongoDB files across container restarts.

## Self-study references

- [URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams): safely builds and encodes query strings from search and filter values.
- [String.localeCompare()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/localeCompare): locale-aware alphabetical comparison, used for title and author sorting.
- [Vite environment variables](https://vite.dev/guide/env-and-mode): client-exposed variables use the `VITE_` prefix; `VITE_API_URL` configures the API address and must not contain secrets.
- [Express response API](https://expressjs.com/en/5x/api/response/): HTTP 204 represents success with no response body; the Fetch helper avoids parsing JSON for 204.
- [AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController): cancels stale Fetch requests when the list query changes or a component effect is cleaned up.

## Challenges

The main challenges were connecting React to a separate Express API, configuring MongoDB with Docker Compose, modelling the Book-to-Author relationship with Mongoose references and `populate()`, validating data on the server, handling duplicate records and HTTP errors, and keeping the interface synchronized with server-confirmed changes.

## Git workflow

Repository: https://github.com/220408037-source/reading-list-app

The assignment requires at least 15 meaningful commits that show incremental development. The repository history should demonstrate real progress over time; artificial commits should not be created just to increase the count.
