const section = document.getElementById('keynote-highlights');
const apiBase = (section.dataset.apiBase || 'http://localhost:3001').replace(/\/+$/, '');
const filters = section.querySelector('.highlight-filters');
const status = section.querySelector('.highlight-status');
const list = section.querySelector('.highlight-list');
const retry = section.querySelector('[data-retry]');
let activeTopic = '';
let requestId = 0;

async function fetchJson(path) {
  const response = await fetch(`${apiBase}${path}`, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
  return response.json();
}

function renderFilters(topics) {
  filters.replaceChildren(...[{ name: 'All', slug: '' }, ...topics].map(({ name, slug }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'highlight-filter';
    button.textContent = name;
    button.setAttribute('aria-pressed', String(slug === activeTopic));
    button.addEventListener('click', () => {
      if (slug === activeTopic) return;
      filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      activeTopic = slug;
      loadHighlights();
    });
    return button;
  }));
}

function renderHighlight({ topic, title, summary, tryIt }) {
  const item = document.createElement('li');
  const heading = document.createElement('h3');
  heading.textContent = title;
  const category = document.createElement('p');
  category.className = 'highlight-topic';
  category.textContent = topic;
  const description = document.createElement('p');
  description.textContent = summary;
  const action = document.createElement('p');
  const label = document.createElement('strong');
  label.textContent = 'Try it: ';
  action.append(label, tryIt);
  item.append(heading, category, description, action);
  return item;
}

async function loadHighlights() {
  const id = ++requestId;
  const query = activeTopic ? `?${new URLSearchParams({ topic: activeTopic })}` : '';
  const needsTopics = !filters.firstElementChild;
  retry.hidden = true;
  status.textContent = 'Loading highlights...';
  list.replaceChildren();

  try {
    const [{ highlights }, topicsResponse] = await Promise.all([
      fetchJson(`/api/highlights${query}`),
      needsTopics ? fetchJson('/api/topics') : null,
    ]);
    if (id !== requestId) return;
    if (needsTopics) renderFilters(topicsResponse.topics);
    list.replaceChildren(...highlights.map(renderHighlight));
    const count = highlights.length;
    status.textContent = count === 0 ? 'No highlights for this topic.' :
      `${count} ${count === 1 ? 'highlight' : 'highlights'}`;
  } catch (error) {
    if (id !== requestId) return;
    console.warn('Could not load keynote highlights', error);
    status.textContent = 'Highlights are unavailable right now. Retry or explore the keynote below.';
    retry.hidden = false;
  }
}

retry.addEventListener('click', () => {
  status.focus();
  loadHighlights();
});
loadHighlights();
