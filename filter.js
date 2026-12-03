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
    clear.disabled = input.value === '';
    status.textContent = words.length === 0 ? ''
      : count > 0 ? `${count}件`
      : '見つかりませんでした。別の言葉で探してください。';
  }

  function openLinkedCommand() {
    let id;
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return;
    }
    const linked = document.getElementById(id);
    if (linked instanceof HTMLDetailsElement && root.contains(linked)) linked.open = true;
  }

  input.addEventListener('input', update);
  form.addEventListener('reset', event => {
    event.preventDefault();
    input.value = '';
    update();
    input.focus();
  });
  form.addEventListener('submit', event => event.preventDefault());
  window.addEventListener('hashchange', openLinkedCommand);
  openLinkedCommand();
  update();
  form.hidden = false;
}
