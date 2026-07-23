const form = document.getElementById('scrape-form');
const urlInput = document.getElementById('url');
const submitBtn = document.getElementById('submit-btn');
const formError = document.getElementById('form-error');
const listEl = document.getElementById('list');
const refreshBtn = document.getElementById('refresh-btn');
const dialog = document.getElementById('detail-dialog');
const detailEl = document.getElementById('detail');

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function badge(status) {
  return `<span class="badge ${status}">${status}</span>`;
}

function renderList(items) {
  if (!items.length) {
    listEl.innerHTML = '<p class="muted">No scrapes yet.</p>';
    return;
  }

  listEl.innerHTML = items
    .map(
      (item) => `
      <button type="button" class="item" data-id="${item.id}">
        <div class="item-title">${escapeHtml(item.title || item.url)}</div>
        <div class="item-meta">
          ${badge(item.status)}
          <span>${escapeHtml(item.url)}</span>
          <span>${formatDate(item.createdAt)}</span>
        </div>
      </button>`,
    )
    .join('');
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderDetail(item) {
  const links = (item.links || [])
    .map((link) => `<li><a href="${escapeHtml(link)}" target="_blank" rel="noreferrer">${escapeHtml(link)}</a></li>`)
    .join('');

  detailEl.innerHTML = `
    <h3>${escapeHtml(item.title || 'Untitled')}</h3>
    <p class="item-meta">${badge(item.status)} <span>${escapeHtml(item.url)}</span></p>
    <p><strong>Description</strong><br>${escapeHtml(item.description || '—')}</p>
    <p><strong>HTTP status</strong>: ${item.statusCode ?? '—'}</p>
    <p><strong>Duration</strong>: ${item.durationMs != null ? `${item.durationMs} ms` : '—'}</p>
    ${item.errorMessage ? `<p class="error">${escapeHtml(item.errorMessage)}</p>` : ''}
    <p><strong>Content preview</strong></p>
    <pre>${escapeHtml(item.content || '—')}</pre>
    <p><strong>Links (${(item.links || []).length})</strong></p>
    <ul>${links || '<li>—</li>'}</ul>
  `;
  dialog.showModal();
}

async function loadScrapes() {
  const response = await fetch('/api/scrapes');
  if (!response.ok) {
    throw new Error('Failed to load scrapes');
  }
  const items = await response.json();
  renderList(items);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  formError.hidden = true;
  submitBtn.disabled = true;

  try {
    const response = await fetch('/api/scrapes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: urlInput.value.trim() }),
    });

    const data = await response.json();
    if (!response.ok) {
      const message = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Scrape failed';
      throw new Error(message);
    }

    urlInput.value = '';
    await loadScrapes();
    renderDetail(data);
  } catch (error) {
    formError.textContent = error.message;
    formError.hidden = false;
  } finally {
    submitBtn.disabled = false;
  }
});

listEl.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-id]');
  if (!button) return;

  const response = await fetch(`/api/scrapes/${button.dataset.id}`);
  if (!response.ok) return;
  const item = await response.json();
  renderDetail(item);
});

refreshBtn.addEventListener('click', () => {
  loadScrapes().catch((error) => {
    formError.textContent = error.message;
    formError.hidden = false;
  });
});

loadScrapes().catch((error) => {
  formError.textContent = error.message;
  formError.hidden = false;
});
