import { getBooks, createBook, updateBook, deleteBook } from './api.js';

const form = document.getElementById('book-form');
const titleInput = document.getElementById('title');
const authorInput = document.getElementById('author');
const yearInput = document.getElementById('year');
const isReadInput = document.getElementById('isRead');
const searchInput = document.getElementById('search');
const filterReadSelect = document.getElementById('filter-read');
const booksListEl = document.getElementById('books-list');
const paginationEl = document.getElementById('pagination');

const PAGE_SIZE = 6;
let allBooks = [];
let currentPage = 1;
let editingId = null;

const escapeHtml = (str = '') =>
  String(str)
    .replaceAll('&', '&')
    .replaceAll('<', '<')
    .replaceAll('>', '>')
    .replaceAll('"', '"');

const getFilteredBooks = () => {
  const query = searchInput.value.trim().toLowerCase();
  const readFilter = filterReadSelect.value;

  return allBooks.filter((book) => {
    const matchesSearch =
      !query ||
      String(book.title || '').toLowerCase().includes(query) ||
      String(book.author || '').toLowerCase().includes(query);

    const matchesRead =
      readFilter === 'all' ||
      (readFilter === 'read' && Boolean(book.isRead)) ||
      (readFilter === 'unread' && !Boolean(book.isRead));

    return matchesSearch && matchesRead;
  });
};

const renderPagination = (totalItems) => {
  const totalPages = Math.ceil(totalItems / PAGE_SIZE);
  paginationEl.innerHTML = '';

  if (totalPages <= 1) return;

  for (let page = 1; page <= totalPages; page++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = String(page);
    if (page === currentPage) {
      btn.classList.add('active-page');
    }
    btn.addEventListener('click', () => {
      currentPage = page;
      render();
    });
    paginationEl.appendChild(btn);
  }
};

const renderBooks = (booksToShow) => {
  if (!booksToShow.length) {
    booksListEl.innerHTML = '<p class="book-meta">Книги не найдены.</p>';
    return;
  }

  booksListEl.innerHTML = booksToShow
    .map(
      (book) => `
      <article class="book-card" data-id="${escapeHtml(book.id)}">
        <div>
          <h2 class="book-title">${escapeHtml(book.title)}</h2>
          <p class="book-meta">Автор: ${escapeHtml(book.author)}</p>
          <p class="book-meta">Год: ${escapeHtml(book.year)}</p>
        </div>
        <div>
          <span class="badge ${book.isRead ? 'badge-read' : 'badge-unread'}">
            ${book.isRead ? 'Прочитано' : 'Не прочитано'}
          </span>
        </div>
        <div class="book-actions">
          <button type="button" class="btn-secondary" data-action="toggle">
            ${book.isRead ? 'Отметить непрочитанной' : 'Отметить прочитанной'}
          </button>
          <button type="button" class="btn-secondary" data-action="edit">Изменить</button>
          <button type="button" class="btn-delete" data-action="delete">Удалить</button>
        </div>
      </article>
    `
    )
    .join('');
};

const render = () => {
  const filtered = getFilteredBooks();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

  renderBooks(pageItems);
  renderPagination(filtered.length);
};

const loadBooks = async () => {
  booksListEl.innerHTML = '<p class="book-meta">Загрузка книг...</p>';
  try {
    const data = await getBooks('');
    allBooks = Array.isArray(data) ? data : [];
    render();
  } catch (err) {
    booksListEl.innerHTML = `<p class="book-meta">Ошибка загрузки: ${escapeHtml(err.message)}</p>`;
  }
};

const resetForm = () => {
  form.reset();
  editingId = null;
  form.querySelector('button[type="submit"]').textContent = 'Добавить книгу';
};

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    title: titleInput.value.trim(),
    author: authorInput.value.trim(),
    year: Number(yearInput.value),
    isRead: isReadInput.checked,
  };

  if (!payload.title || !payload.author || Number.isNaN(payload.year)) return;

  try {
    if (editingId) {
      const updated = await updateBook(editingId, payload);
      allBooks = allBooks.map((item) => (item.id === editingId ? updated : item));
    } else {
      const created = await createBook(payload);
      allBooks = [created, ...allBooks];
      currentPage = 1;
    }
    resetForm();
    render();
  } catch (err) {
    alert(`Не удалось сохранить книгу: ${err.message}`);
  }
});

booksListEl.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const card = button.closest('.book-card');
  const id = card?.dataset.id;
  const book = allBooks.find((item) => String(item.id) === String(id));
  if (!book) return;

  const action = button.dataset.action;

  try {
    if (action === 'toggle') {
      const updated = await updateBook(book.id, {
        title: book.title,
        author: book.author,
        year: Number(book.year),
        isRead: !book.isRead,
      });
      allBooks = allBooks.map((item) => (item.id === book.id ? updated : item));
      render();
    } else if (action === 'edit') {
      editingId = book.id;
      titleInput.value = book.title || '';
      authorInput.value = book.author || '';
      yearInput.value = book.year || '';
      isReadInput.checked = Boolean(book.isRead);
      form.querySelector('button[type="submit"]').textContent = 'Сохранить изменения';
      titleInput.focus();
    } else if (action === 'delete') {
      await deleteBook(book.id);
      allBooks = allBooks.filter((item) => String(item.id) !== String(book.id));
      render();
    }
  } catch (err) {
    alert(`Ошибка при выполнении действия: ${err.message}`);
  }
});

searchInput.addEventListener('input', () => {
  currentPage = 1;
  render();
});

filterReadSelect.addEventListener('change', () => {
  currentPage = 1;
  render();
});

loadBooks();