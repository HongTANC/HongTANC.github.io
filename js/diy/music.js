(() => {
  const container = document.getElementById('aplayer');
  const frame = window.frameElement;
  if (frame && typeof frame.blogPageReady === 'function') {
    if (container) container.remove();
    if (frame.backgroundMusicPlaying()) {
      for (const embed of document.querySelectorAll('.aplayer[data-autoplay="true"]')) {
        embed.dataset.autoplay = 'false';
      }
    }
    document.addEventListener('DOMContentLoaded', frame.blogPageReady, { once: true });
    return;
  }
  if (!container || typeof APlayer !== 'function') return;

  const player = new APlayer({
    container,
    fixed: true,
    theme: 'var(--htc-accent)',
    autoplay: false,
    audio: [
      {
        name: '懐古',
        artist: '藤間仁',
        url: 'https://music.163.com/song/media/outer/url?id=2150490377.mp3',
        cover: 'https://p1.music.126.net/zDoZtG0NE7fJ4H3ZnA2aCw==/109951169541188907.jpg?param=200y200'
      },
      {
        name: 'snowfall (Slowed + Reverb)',
        artist: 'Øneheart / reidenshi',
        url: 'https://music.163.com/song/media/outer/url?id=2038100973.mp3',
        cover: 'https://p1.music.126.net/nUY5QfLTPfmK4n2Dy2bMsQ==/109951167177161525.jpg?param=200y200'
      }
    ]
  });

  const cover = container.querySelector('.aplayer-pic');
  cover.tabIndex = 0;
  cover.setAttribute('role', 'button');
  cover.setAttribute('aria-label', '播放音乐');
  player.on('play', () => cover.setAttribute('aria-label', '暂停音乐'));
  player.on('pause', () => cover.setAttribute('aria-label', '播放音乐'));
  cover.addEventListener('keydown', event => {
    if (!['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat) player.toggle();
  });
  const toggle = container.querySelector('.aplayer-miniswitcher button');
  function labelToggle() {
    const expanded = !container.classList.contains('aplayer-narrow');
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? '收起播放器' : '展开播放器');
  }
  labelToggle();
  new MutationObserver(labelToggle).observe(container, { attributes: true, attributeFilter: ['class'] });

  // Direct visits use the full static page. Keep one player throughout site navigation.
  if (window !== window.top || !/^https?:$/.test(location.protocol)) return;
  let activeFrame;
  let pendingFrame;
  let serial = 0;
  let visibleEntry = 0;
  const scrollPositions = new Map();
  const currentView = () => activeFrame ? activeFrame.contentWindow : window;

  player.on('play', () => {
    if (!activeFrame) return;
    const view = currentView();
    for (const embed of view.aplayers || []) embed.pause();
    for (const media of view.document.querySelectorAll('audio, video')) media.pause();
  });

  function handleLink(event) {
    if (event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest && event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || link.matches('[role="button"], [data-toggle], [data-fancybox]') ||
        (link.target && !['_self', '_top', '_parent'].includes(link.target))) return;
    let url;
    try { url = new URL(link.getAttribute('href'), link.baseURI); } catch { return; }
    if (!/^https?:$/.test(url.protocol)) return;
    const filename = url.pathname.split('/').pop();
    if (url.origin !== location.origin || (filename.includes('.') && !/\.html?$/i.test(filename))) {
      if (activeFrame) link.target = '_top';
      return;
    }
    const current = new URL(event.currentTarget.URL);
    const samePage = url.pathname === current.pathname && url.search === current.search;
    if (samePage && !activeFrame && !pendingFrame) return;
    event.preventDefault();
    if (url.href === location.href && !url.hash) {
      currentView().scrollTo(0, 0);
      return;
    }
    if (!serial) {
      history.replaceState({ ...history.state, blogMusicEntry: visibleEntry }, '');
      history.scrollRestoration = 'manual';
    }
    const entry = ++serial;
    history.pushState({ blogMusicEntry: entry }, '', url);
    showPage(url, entry);
  }

  function scrollToAddress(view, url, position) {
    if (position !== undefined) {
      view.scrollTo(0, position);
    } else if (url.hash) {
      let name;
      try { name = decodeURIComponent(url.hash.slice(1)); } catch { name = url.hash.slice(1); }
      const anchor = view.document.getElementById(name) || view.document.getElementsByName(name)[0];
      if (anchor) anchor.scrollIntoView();
    } else {
      view.scrollTo(0, 0);
    }
  }

  function showPage(url, entry) {
    const view = currentView();
    scrollPositions.set(visibleEntry, view.scrollY);
    if (pendingFrame) {
      pendingFrame.remove();
      pendingFrame = null;
    }
    if (activeFrame && view.location.pathname === url.pathname && view.location.search === url.search) {
      view.history.replaceState(view.history.state, '', url);
      visibleEntry = entry;
      scrollToAddress(view, url, scrollPositions.get(entry));
      return;
    }

    // Each article keeps its own Fluid scripts, comments and games. Only the
    // outer page owns the audio element and the address-bar history.
    const next = document.createElement('iframe');
    next.className = 'blog-music-page';
    next.title = '正在加载博客页面';
    next.inert = true;
    next.setAttribute('aria-hidden', 'true');
    next.backgroundMusicPlaying = () => !player.audio.paused;
    next.blogPageReady = () => {
      if (next !== pendingFrame) return;
      const content = next.contentDocument;
      if (!content || !content.body || !/^https?:/.test(content.URL)) {
        // Frame blocking or a cross-origin redirect needs a top-level visit.
        location.replace(url.href);
        return;
      }
      const page = next.contentWindow;
      const keepControlFocus = container.contains(document.activeElement);
      if (activeFrame) {
        activeFrame.remove();
      } else {
        for (const embed of window.aplayers || []) embed.pause();
        for (const media of document.querySelectorAll('audio, video')) media.pause();
        document.body.append(container);
        for (const node of Array.from(document.body.children)) {
          if (node !== container && node !== next) node.remove();
        }
        document.documentElement.classList.add('blog-music-shell');
      }
      pendingFrame = null;
      activeFrame = next;
      visibleEntry = entry;
      next.inert = false;
      next.removeAttribute('aria-hidden');
      document.title = next.title = content.title || '博客';
      const address = new URL(content.URL);
      if (address.href !== location.href) history.replaceState(history.state, '', address);
      const syncColor = () => {
        const scheme = content.documentElement.getAttribute('data-user-color-scheme');
        if (scheme) document.documentElement.setAttribute('data-user-color-scheme', scheme);
      };
      syncColor();
      new page.MutationObserver(syncColor).observe(content.documentElement, {
        attributes: true, attributeFilter: ['data-user-color-scheme']
      });
      content.addEventListener('click', handleLink);
      content.addEventListener('play', () => { if (!player.audio.paused) player.pause(); }, true);
      bindArticlePlayers(page);
      page.addEventListener('hashchange', () => {
        if (activeFrame === next && !pendingFrame) history.replaceState(history.state, '', page.location.href);
      });
      if (!keepControlFocus) next.focus({ preventScroll: true });
      scrollToAddress(page, address, scrollPositions.get(entry));
    };
    next.addEventListener('load', next.blogPageReady, { once: true });
    pendingFrame = next;
    next.src = url.href;
    if (activeFrame) document.body.insertBefore(next, container);
    else document.body.append(next);
  }

  function bindArticlePlayers(page) {
    const embeds = page.document.querySelectorAll('.aplayer[data-id], .aplayer[data-url]');
    if (!embeds.length) return;
    const bound = new Set();
    const observer = new page.MutationObserver(bind);
    function bind() {
      for (const embed of page.aplayers || []) {
        if (bound.has(embed)) continue;
        bound.add(embed);
        embed.on('play', () => { if (!player.audio.paused) player.pause(); });
      }
      if (bound.size >= embeds.length) observer.disconnect();
    }
    for (const embed of embeds) observer.observe(embed, { childList: true });
    bind();
  }

  document.addEventListener('click', handleLink);
  window.addEventListener('popstate', event => {
    if (!serial) return;
    const entry = event.state?.blogMusicEntry ?? ++serial;
    showPage(new URL(location.href), entry);
  });
})();
