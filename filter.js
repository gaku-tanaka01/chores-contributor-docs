function normalizeSearch(text) {
  return text.normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, letter => String.fromCharCode(letter.charCodeAt(0) - 0x60))
    .trim();
}

for (const root of document.querySelectorAll('[data-filter]')) {
  const form = root.querySelector('[data-filter-form]');
  const input = form.querySelector('input');
  const clear = form.querySelector('button');
  const status = form.querySelector('[role="status"]');
  const nav = root.querySelector('[data-filter-nav]');
  const items = Array.from(root.querySelectorAll('[data-filter-item]'), element => ({
    element,
    text: normalizeSearch(`${element.textContent} ${element.dataset.searchTerms ?? ''}`),
  }));
  const groups = Array.from(root.querySelectorAll('[data-filter-group]'));

  function update() {
    const words = normalizeSearch(input.value).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const { element, text } of items) {
      element.hidden = !words.every(word => text.includes(word));
      if (!element.hidden) count++;
    }
    for (const group of groups) {
      group.hidden = !group.querySelector('[data-filter-item]:not([hidden])');
    }
    if (nav) nav.hidden = words.length > 0;
    clear.hidden = input.value === '';
    status.textContent = words.length === 0 ? ''
      : count > 0 ? `${count}件`
      : '見つかりませんでした。別の言葉で探してください。';
  }

  function updateURL({ keepHash = false } = {}) {
    const url = new URL(window.location.href);
    const query = input.value.trim();
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (!keepHash) url.hash = '';
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
  }

  function openLinkedItem() {
    let id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    const linked = document.getElementById(id);
    if (!linked || !root.contains(linked) || !linked.matches('details[data-filter-item], [data-filter-group]')) return;
    if (linked.closest('[hidden]')) {
      input.value = '';
      update();
      updateURL({ keepHash: true });
    }
    if (linked instanceof HTMLDetailsElement) linked.open = true;
    linked.scrollIntoView();
  }

  input.addEventListener('input', () => {
    update();
    updateURL();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    input.value = '';
    update();
    updateURL();
    input.focus();
  });
  form.addEventListener('submit', event => event.preventDefault());
  window.addEventListener('hashchange', openLinkedItem);
  input.value = new URLSearchParams(window.location.search).get('q') ?? '';
  form.hidden = false;
  update();
  openLinkedItem();
}
