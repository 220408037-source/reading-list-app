
const API_URL = import.meta.env.VITE_API_URL;

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers
    }
  });

  const data = response.status === 204
    ? null
    : await response.json();

  if (!response.ok) {
    throw new Error(data?.error || "Request failed");
  }

  return data;
}

// Get all books
export function getBooks(params = "", options = {}) {
  return request(`/api/books${params}`, options);
}

// Get statistics
export function getStats(options = {}) {
  return request("/api/stats", options);
}

// Add a book
export function createBook(book) {
  return request("/api/books", {
    method: "POST",
    body: JSON.stringify(book)
  });
}

// Update a complete book
export function updateBook(id, book) {
  return request(`/api/books/${id}`, {
    method: "PUT",
    body: JSON.stringify(book)
  });
}

// Update selected fields
export function patchBook(id, changes) {
  return request(`/api/books/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes)
  });
}

// Delete a book
export function removeBook(id) {
  return request(`/api/books/${id}`, {
    method: "DELETE"
  });
}
