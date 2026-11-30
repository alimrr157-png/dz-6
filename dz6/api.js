const API = 'https://6b0cfcd6895470b8a15f7936.mockapi.io/books';

const request = async (url, method = 'GET', body) => {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Error ${response.status}`);
  return response.json();
};

export const getBooks = (query) => request(`${API}?${query}`);
export const createBook = (book) => request(API, 'POST', book);
export const updateBook = (id, book) => request(`${API}/${id}`, 'PUT', book);
export const deleteBook = (id) => request(`${API}/${id}`, 'DELETE');