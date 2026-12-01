(() => {
  let index = document.querySelector('.diary-index');
  if (!index) return;

  const feed = new URL('entries.html', location.href);
  let lastMarkup;
  let pending;
  let timer;

  function update(markup) {
    if (markup === lastMarkup) return;
    const template = document.createElement('template');
    template.innerHTML = markup;
    const next = template.content.querySelector('.diary-index');
    if (!next) return;
    lastMarkup = markup;

    const months = new Map(Array.from(next.querySelectorAll('.diary-month'), month =>
      [month.querySelector('time').dateTime, month]));
    for (const month of index.querySelectorAll('.diary-month[open]')) {
      const matching = months.get(month.querySelector('time').dateTime);
      if (matching) matching.open = true;
    }
    if (index.isEqualNode(next)) return;

    const focused = document.activeElement;
    let focusAfterUpdate;
    if (index.contains(focused)) {
      const month = focused.closest('.diary-month');
      const matching = month && months.get(month.querySelector('time').dateTime);
      if (matching) {
        focusAfterUpdate = Array.from(matching.querySelectorAll('a')).find(link =>
          link.getAttribute('href') === focused.getAttribute('href')) || matching.querySelector('summary');
      } else {
        focusAfterUpdate = next.querySelector('.diary-index-latest');
      }
    }
    index.replaceWith(next);
    index = next;
    if (focusAfterUpdate) focusAfterUpdate.focus({ preventScroll: true });
  }

  async function refresh() {
    if (!index.isConnected) {
      clearInterval(timer);
      return;
    }
    if (document.hidden || pending) return;
    pending = new AbortController();
    try {
      const response = await fetch(feed, { cache: 'no-cache', signal: pending.signal });
      if (response.ok) {
        const markup = await response.text();
        if (index.isConnected) update(markup);
      }
    } catch {
      // Keep the published list readable offline. The next check will retry.
    } finally {
      pending = null;
    }
  }

  function watch() {
    clearInterval(timer);
    if (document.hidden || !index.isConnected) return;
    refresh();
    timer = setInterval(refresh, 30000);
  }
  document.addEventListener('visibilitychange', watch);
  window.addEventListener('pageshow', watch);
  window.addEventListener('focus', refresh);
  window.addEventListener('online', refresh);
  window.addEventListener('pagehide', () => {
    clearInterval(timer);
    if (pending) pending.abort();
  });
  watch();
})();
