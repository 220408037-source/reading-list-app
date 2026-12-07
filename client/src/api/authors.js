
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

// Get all authors
export function getAuthors(options = {}) {
  return request("/api/authors", options);
}

// Add a new author
export function createAuthor(author) {
  return request("/api/authors", {
    method: "POST",
    body: JSON.stringify(author)
  });
}

