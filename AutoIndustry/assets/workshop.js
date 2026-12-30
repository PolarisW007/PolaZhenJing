(() => {
  'use strict';

  const book = window.autoWorkshop;
  const { lessons, systems, partTopics } = book;
  const section = document.querySelector('#workshop');
  const mode = () => document.documentElement.dataset.aiMode || 'zh';
  const label = (zh, en) => mode() === 'en' ? en : mode() === 'bilingual' ? zh + ' / ' + en : zh;
  const translate = callback => {
    callback();
    document.addEventListener('autoindustry:languagechange', callback);
  };
  const svg = path => '<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="' + path + '"/></svg>';
  const cube = svg('m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10');
  const icon = svg('M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5');
  const shrink = svg('M9 4v5H4 M20 9h-5V4 M15 20v-5h5 M4 15h5v5');
  const make = (tag, classes, parent) => {
    const element = document.createElement(tag);
    element.className = classes;
    if (tag === 'button') element.type = 'button';
    parent.append(element);
    return element;
  };

  if (!section) {
    const page = location.pathname.split('/').pop();
    for (const [id, [file, anchor, zh, en]] of Object.entries(lessons)) {
      if (page !== file + '.html') continue;
      const heading = document.getElementById(anchor);
      if (!heading) continue;
      const nav = document.createElement('nav');
      nav.className = 'lesson-return';
      heading.after(nav);
      const link = make('a', '', nav);
      link.innerHTML = cube + '<span></span> <span aria-hidden="true">↗</span>';
      translate(() => {
        link.href = 'index.html?lesson=' + id + '&lang=' + mode() + '#workshop';
        link.querySelector('span').textContent = label('三维演示 · ' + zh, '3D lesson · ' + en);
        nav.setAttribute('aria-label', link.querySelector('span').textContent);
      });
    }
    return;
  }

  const quick = section.querySelector('.workshop-lessons');
  const tools = section.querySelector('.workshop-tools');
  const open = section.querySelector('.workshop-open');
  const stage = section.querySelector('.workshop-stage');
  const foot = section.querySelector('.workshop-foot');

  const entry = open.getAttribute('href');
  const source = make('a', 'workshop-source', foot);
  source.href = book.source;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  const read = make('a', 'workshop-read', foot);
  const contents = make('a', 'workshop-contents', foot);
  contents.href = '#book-catalog';
  const enlarge = make('button', 'workshop-enlarge', tools);
  const frame = make('iframe', '', stage);
  frame.dataset.workshop = '';
  frame.allow = 'fullscreen; clipboard-write';
  const params = new URLSearchParams(location.search);
  const lesson = params.get('lesson');
  const system = params.get('system');
  let pending = Object.hasOwn(lessons, lesson) ? {scene: lesson} :
    (Object.hasOwn(systems, system) ? {system} : null);
  let state = { ...pending, hash: pending ? new URLSearchParams(pending).toString() : '' };
  let ready = false;
  let large = false;
  const fileMode = location.protocol === 'file:';
  const fullUrl = (embedded = false) => entry + (embedded && fileMode ? '?book=1' : '') +
    (state.hash ? '#' + state.hash : '');
  const buttons = book.quick.map(id => {
    const button = make('button', '', quick);
    button.dataset.lesson = id;
    button.addEventListener('click', () => {
      show({scene: id});
    });
    return button;
  });

  function update() {
    frame.title = label(`拆开 ${book.model} · 中文互动工坊`, `Explore the ${book.model} in 3D (Chinese)`);
    source.textContent = label(...book.credit) + ' ↗';
    contents.textContent = label('章节目录', 'Contents') + ' ↓';
    open.href = fullUrl();
    enlarge.innerHTML = (large ? shrink : icon) + '<span>' +
      (large ? label('还原', 'Exit') : label('全屏', 'Full screen')) + '</span>';
    enlarge.setAttribute('aria-label', large ? label('退出全屏', 'Exit full screen') : label('全屏操作', 'Full screen'));
    enlarge.setAttribute('aria-pressed', String(large));
    for (const button of buttons) {
      const id = button.dataset.lesson;
      button.textContent = label(...lessons[id].slice(2));
      button.setAttribute('aria-pressed', String(state.scene === id));
    }
    const topic = lessons[state.scene] || partTopics.get(state.part) || systems[state.system];
    const [page, anchor, zh, en] = topic || ['index', 'book-catalog', '整车系统', 'Vehicle systems'];
    read.href = page === 'index' ? '#book-catalog' : page + '.html?lang=' + mode() + '#' + anchor;
    read.textContent = label('阅读图解 · ' + zh, 'Read · ' + en) + (topic ? ' ↗' : ' ↓');
  }
  translate(update);
  function alignStage() {
    if (large) return;
    const rect = frame.getBoundingClientRect();
    const topBar = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0;
    if (rect.top < topBar || rect.bottom > innerHeight) {
      frame.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }
  // Switching to bilingual text changes the height of the book cover. Keep
  // the active workshop in view without pulling readers back from later chapters.
  document.addEventListener('autoindustry:languagechange', () => {
    const rect = section.getBoundingClientRect();
    if (location.hash === '#workshop' && rect.top < innerHeight / 2 && rect.bottom > innerHeight / 2) {
      requestAnimationFrame(() => section.scrollIntoView({ block: 'start', behavior: 'instant' }));
    }
  });
  frame.addEventListener('lab:dialog', alignStage);

  // Only file: frames have opaque origins. Never exchange progress, files or credentials.
  function send(type, detail) {
    if (fileMode) frame.contentWindow.postMessage({ type, detail }, '*');
    else frame.contentWindow.dispatchEvent(new CustomEvent(type, { detail }));
  }
  if (fileMode) window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || !['null', 'file://'].includes(event.origin)) return;
    const { type, detail } = event.data || {};
    if (!['lab:state', 'lab:error', 'lab:close', 'lab:dialog'].includes(type)) return;
    if (type === 'lab:state' && (typeof detail?.hash !== 'string' || detail.hash.length > 500)) return;
    frame.dispatchEvent(new CustomEvent(type, { detail }));
  });
  function viewChange() {
    if (ready) send('book:view', { large, offscreen: frame.hasAttribute('data-offscreen') });
  }
  function setLarge(value) {
    if (large === value) return;
    large = value;
    section.classList.toggle('is-large', value);
    document.documentElement.classList.toggle('workshop-focus', value);
    frame.toggleAttribute('data-large', value);
    for (const sibling of document.querySelectorAll('body > .topbar, .layout > :not(#workshop), .page-footer, .skip-link')) {
      sibling.inert = value;
    }
    viewChange();
    update();
    if (!value) {
      enlarge.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }
  async function leave() {
    if (document.fullscreenElement === section) await document.exitFullscreen();
    setLarge(false);
  }
  enlarge.addEventListener('click', async () => {
    if (large) return leave();
    start();
    setLarge(true);
    // The same frame remains live on phones without the Fullscreen API.
    try { await section.requestFullscreen?.(); } catch { /* use the viewport */ }
  });
  document.addEventListener('fullscreenchange', () => setLarge(document.fullscreenElement === section));
  document.addEventListener('keydown', e => { if (large && e.key === 'Escape') leave(); });
  frame.addEventListener('lab:close', leave);
  for (const link of [contents, read]) link.addEventListener('click', async event => {
    if (!large || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    await leave();
    location.assign(link.href);
  });

  function show(request) {
    if (!ready) {
      pending = request;
      return start();
    }
    alignStage();
    if (request.scene) send('book:lesson', request.scene);
    else send('book:system', request.system);
  }

  // Reuse the live model when the reader moves back from a system card.
  for (const link of document.querySelectorAll('a[data-system], a[data-replay]')) {
    link.addEventListener('click', event => {
      if (event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      const request = link.dataset.system ? {system: link.dataset.system} : {scene: link.dataset.replay};
      const dest = new URL(link.href);
      history.pushState(null, '', dest.search + '#workshop');
      section.scrollIntoView({block: 'start', behavior: 'instant'});
      show(request);
    });
  }
  window.addEventListener('popstate', () => {
    if (location.hash !== '#workshop') return;
    const next = new URLSearchParams(location.search);
    if (Object.hasOwn(lessons, next.get('lesson'))) show({scene: next.get('lesson')});
    else if (Object.hasOwn(systems, next.get('system'))) show({system: next.get('system')});
  });
  function start() {
    if (frame.hasAttribute('src')) return;
    frame.src = fullUrl(true);
  }
  frame.addEventListener('lab:state', event => {
    ready = true;
    viewChange();
    state = event.detail;
    if (pending) {
      const desired = pending;
      pending = null;
      if ((desired.scene && desired.scene !== state.scene) || (desired.system && desired.system !== state.system)) {
        show(desired);
        return;
      }
    }
    update();
  });
  frame.addEventListener('lab:error', () => {
    ready = false;
    for (const button of buttons) button.disabled = true;
    frame.addEventListener('lab:state', () => {
      for (const button of buttons) button.disabled = false;
    }, { once: true });
  });
  if ('IntersectionObserver' in window) {
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      start();
    }, { rootMargin: '260px' });
    near.observe(section);
    const visible = new IntersectionObserver(([entry]) => {
      frame.toggleAttribute('data-offscreen', !entry.isIntersecting);
      viewChange();
    });
    visible.observe(frame);
  } else start();
})();
