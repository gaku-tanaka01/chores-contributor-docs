function normalizeSearch(text) {
  return text.normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, letter => String.fromCharCode(letter.charCodeAt(0) - 0x60))
    .trim();
}

function setupFilter(root) {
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
    if (!keepHash) {
      url.hash = '';
      clearFragmentHighlight();
    }
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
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
  input.value = new URLSearchParams(window.location.search).get('q') ?? '';
  form.hidden = false;
  update();

  return () => {
    input.value = '';
    update();
    updateURL({ keepHash: true });
  };
}

const filters = new Map();
for (const root of document.querySelectorAll('[data-filter]')) {
  filters.set(root, setupFilter(root));
}

function fragmentTarget(hash) {
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

let highlightedTarget;

function clearFragmentHighlight() {
  highlightedTarget?.classList.remove('fragment-highlight');
  highlightedTarget = undefined;
  document.body.style.removeProperty('--fragment-scroll-room');
}

function showFragment(target) {
  clearFragmentHighlight();
  if (!(target instanceof HTMLElement)) return;
  if (target.closest('[hidden]')) filters.get(target.closest('[data-filter]'))?.();
  if (target.closest('[hidden]')) return;

  let summary;
  if (target instanceof HTMLDetailsElement) {
    target.open = true;
    summary = target.querySelector(':scope > summary');
  }

  const focusTarget = summary ?? target;
  if (focusTarget.tabIndex < 0 && !focusTarget.hasAttribute('tabindex')) focusTarget.tabIndex = -1;
  focusTarget.focus({ preventScroll: true });

  const viewport = document.documentElement.clientHeight;
  // Keep the start of a tall region visible while the outline covers the entire region.
  const tall = target.offsetHeight > viewport;
  const scrollTarget = (tall && summary) || target;
  const block = tall && !summary ? 'start' : 'center';
  if (block === 'center') {
    // The last region may need extra space below the footer to reach the center.
    const bounds = scrollTarget.getBoundingClientRect();
    const centerY = window.scrollY + bounds.top + bounds.height / 2;
    const extra = Math.ceil(centerY + viewport / 2 - document.scrollingElement.scrollHeight);
    if (extra > 0) document.body.style.setProperty('--fragment-scroll-room', `${extra}px`);
  }

  target.classList.add('fragment-highlight');
  highlightedTarget = target;
  scrollTarget.scrollIntoView({ block, inline: 'nearest', behavior: 'instant' });
}

function showCurrentFragment() {
  showFragment(fragmentTarget(window.location.hash));
}

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.target.closest('a[href]');
  if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
  const url = new URL(anchor.href);
  const current = new URL(window.location.href);
  current.hash = url.hash;
  if (!url.hash || current.href !== url.href) return;
  const target = fragmentTarget(url.hash);
  if (!(target instanceof HTMLElement)) return;

  // Bypass the native top-aligned jump and also replay feedback for the current hash.
  event.preventDefault();
  if (url.href !== window.location.href) window.history.pushState(null, '', url);
  showFragment(target);
});

document.addEventListener('toggle', event => {
  if (event.target === highlightedTarget && event.target instanceof HTMLDetailsElement && !event.target.open) {
    clearFragmentHighlight();
  }
}, true);
window.addEventListener('hashchange', showCurrentFragment);
// Let the browser finish its initial fragment jump before centering the panel.
window.addEventListener('load', () => window.requestAnimationFrame(showCurrentFragment), { once: true });
