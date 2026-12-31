(() => {
  'use strict';
  const url = new URL(location.href);
  const portal = document.body.classList.contains('portal');
  // Preserve previous book and workshop bookmarks, including the language and lesson.
  const oldAnchors = /^#(?:workshop|book-catalog|contents|systemAtlas|section-1|section-23|fig-\d+)$/;
  if (portal && (oldAnchors.test(url.hash) || url.searchParams.has('lesson'))) {
    location.replace('../Porsche911/index.html' + url.search + url.hash);
    return;
  }

  // Canonical directory links on HTTP, explicit files on local file systems.
  if (url.protocol !== 'file:') {
    function directoryLinks() {
      for (const node of document.querySelectorAll('a[href*="/index.html"]')) {
        const href = new URL(node.href);
        if (href.origin === url.origin && /\/(?:AutoIndustry|Porsche911|BMWM5)\/index\.html$/.test(href.pathname)) {
          href.pathname = href.pathname.slice(0, -10);
          node.href = href.href;
        }
      }
    }
    directoryLinks();
    document.addEventListener('autoindustry:languagechange', directoryLinks);
  }

  if (!portal) return;

  const principles = document.getElementById('principles');
  const gallery = document.getElementById('models');
  if (!principles || !gallery) return;
  gallery.hidden = true;
  const menu = document.querySelector('.atlas-nav');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const topLinks = document.querySelectorAll('.portal .skip-link, .portal .page-footer a[href="#main-content"]');
  const language = (zh, en) => {
    const mode = document.documentElement.dataset.aiMode;
    return mode === 'en' ? en : mode === 'bilingual' ? zh + ' / ' + en : zh;
  };

  function tabs(group, onSelect) {
    const key = group.dataset.switch;
    const titles = {
      plate: ['车身视图','Vehicle view'], power: ['动力形式','Powertrain type'], model: ['车型选择','Choose a model']
    };
    const rail = group.querySelector('.switch-nav');
    const keys = [...rail.querySelectorAll('[data-tab]')];
    const panels = keys.map(key => document.getElementById(key.dataset.tab));
    const setLabel = () => rail.setAttribute('aria-label', language(...titles[key]));
    setLabel();
    document.addEventListener('autoindustry:languagechange', setLabel);
    rail.setAttribute('role', 'tablist');
    group.classList.add('enhanced');
    let current = -1;

    function select(index, action = 'restore') {
      if (index < 0 || index >= keys.length) return;
      const changed = current !== index;
      current = index;
      keys.forEach((button, i) => {
        const active = index === i;
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
        panels[i].hidden = !active;
      });
      group.dataset.selected = keys[current].dataset.tab;
      onSelect?.(current, action, changed);
    }
    const byName = name => keys.findIndex(node => node.dataset.tab === name);
    keys.forEach((key, i) => {
      key.setAttribute('role', 'tab');
      key.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', key.id);
      key.addEventListener('click', e => {
        if (e.metaKey || e.altKey || e.shiftKey || e.ctrlKey) return;
        e.preventDefault();
        select(i, 'click');
      });
      key.addEventListener('keydown', e => {
        const next = {ArrowLeft:(i+keys.length-1)%keys.length, ArrowRight:(i+1)%keys.length,
          Home:0, End:keys.length-1, ' ':i}[e.key];
        if (next === undefined) return;
        e.preventDefault();
        keys[next].focus({preventScroll:true});
        select(next, 'key');
      });
    });
    select(Math.max(0, byName(group.dataset.selected)));
    return {byName, select, get index() {return current;}};
  }

  const ordinary = [...document.querySelectorAll('#principles [data-switch]')].map(el => tabs(el));
  const rail = gallery.querySelector('.car-rail');
  const cards = [...rail.querySelectorAll('[data-tab]')];
  document.body.classList.add('has-gallery');
  const picker = gallery.querySelector('[data-model-picker]');
  const marks = [...gallery.querySelectorAll('.model-marks i')];
  const counter = gallery.querySelector('.model-position b');
  const announcement = gallery.querySelector('.model-announcement');
  const wrap = n => (n + cards.length) % cards.length;
  const labelControls = () => gallery.querySelectorAll('[data-label-zh]').forEach(el => {
    el.setAttribute('aria-label', language(el.dataset.labelZh, el.dataset.labelEn));
  });
  labelControls();
  document.addEventListener('autoindustry:languagechange', labelControls);

  let swiping = false;
  let scrollTimer;
  // Keep the selected tile in the horizontal rail without moving the page vertically.
  function showCard(index, animate) {
    if (gallery.hidden) return;
    const railBox = rail.getBoundingClientRect();
    const cardBox = cards[index].getBoundingClientRect();
    const startsBefore = cardBox.left < railBox.left - 1;
    const endsAfter = cardBox.right > railBox.right + 1;
    if (!startsBefore && !endsAfter) return;
    const offset = startsBefore || cardBox.width > railBox.width*.65
      ? cardBox.left-railBox.left : cardBox.right-railBox.right;
    rail.scrollTo({left:rail.scrollLeft+offset,behavior:animate&&!motion.matches?'smooth':'instant'});
  }
  function rememberModel(name) {
    const address = new URL(location.href);
    address.searchParams.set('model', name);
    address.hash = 'models';
    try { history.replaceState(history.state, '', address.href); }
    catch { location.replace('#' + name); } // some local file readers restrict query changes
  }
  const models = tabs(gallery.querySelector('.switch-model'), (index, action, changed) => {
    const card = cards[index];
    picker.value = card.dataset.tab;
    counter.textContent = String(index + 1).padStart(2,'0');
    marks.forEach((node, n) => node.classList.toggle('is-selected', index === n));
    if (action !== 'restore') {
      if (action !== 'swipe') swiping = false;
      rememberModel(card.dataset.tab);
      if (changed) announcement.textContent = picker.selectedOptions[0].textContent;
      showCard(index, action !== 'swipe');
    }
  });
  gallery.querySelectorAll('[data-dir]').forEach(button => {
    button.addEventListener('click', () => models.select(wrap(models.index+Number(button.dataset.dir)), 'step'));
  });
  picker.addEventListener('change', () => models.select(picker.selectedIndex, 'pick'));
  const startSwipe = () => { clearTimeout(scrollTimer); swiping = true; };
  rail.addEventListener('pointerdown', startSwipe, {passive:true});
  rail.addEventListener('wheel', startSwipe, {passive:true});
  rail.addEventListener('scroll', () => {
    if (!swiping) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (!swiping || gallery.hidden) return;
      swiping = false;
      const box = rail.getBoundingClientRect();
      const visible = cards.map(el => {
        const rect = el.getBoundingClientRect();
        return Math.min(rect.right,box.right)-Math.max(rect.left,box.left);
      });
      const widest = Math.max(...visible);
      if (visible[models.index] + 3 < widest) models.select(visible.indexOf(widest), 'swipe');
    }, 150);
  }, {passive:true});
  new ResizeObserver(() => showCard(models.index, false)).observe(rail);

  // Camera changes affect every vehicle so that their silhouettes can be compared.
  // Keep the existing angle visible while the new plate is decoded.
  let angle = 'show';
  const views = gallery.querySelectorAll('[data-angle]');
  const images = rail.querySelectorAll('.tile-photo img');
  views.forEach(button => button.addEventListener('click', () => {
    if (button.dataset.angle === angle) return;
    angle = button.dataset.angle;
    views.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    for (const image of images) {
      const src = image.dataset[angle];
      if (image.getAttribute('src') === src) continue;
      const next = new Image();
      next.src = src;
      next.decode().then(() => {
        if (image.dataset[angle] !== src) return;
        image.src = src;
        if (!motion.matches) image.animate([
          {opacity:.35,transform:'translateX(-2%)'}, {opacity:1,transform:'translateX(0)'}
        ], {duration:300,easing:'ease-out'});
      }).catch(() => {}); // Leave the last working view on screen.
    }
  }));

  // Don't fetch the hidden landing view. Give visible cards or the current 911
  // plate priority over the chapter thumbnails below them.
  function prioritizeView(openModels, target) {
    let lead;
    if (openModels) {
      const box = rail.getBoundingClientRect();
      lead = cards.filter(card => {
        const rect = card.getBoundingClientRect();
        return rect.left >= box.left - 1 && rect.right <= box.right + 1;
      });
      if (!lead.length) lead = [cards[models.index]];
    } else {
      const selector = target?.matches('.index-row, #systems, #power')
        ? '.index-row[open]' : '.switch-plate [data-pane]:not([hidden])';
      lead = [principles.querySelector(selector)];
    }
    for (const panel of lead) {
      const image = panel?.querySelector('img');
      if (image) {
        image.fetchPriority = 'high';
        image.loading = 'eager';
      }
    }
  }

  function route(initial = false) {
    const address = new URL(location.href);
    const hash = address.hash.slice(1);
    const linkModel = models.byName(hash.toLowerCase());
    const selected = models.byName(address.searchParams.get('model')?.toLowerCase());
    const openModels = hash === 'models' || linkModel !== -1 || (!hash && selected !== -1);
    const changed = principles.hidden !== openModels;
    principles.hidden = openModels;
    gallery.hidden = !openModels;
    // Each entry's "back to top" must still identify that entry in browser history.
    for (const item of topLinks) item.setAttribute('href', openModels ? '#models' : '#overview');
    if (initial) {
      document.documentElement.style.setProperty('--ai-header-height', menu.closest('header').offsetHeight + 'px');
    }
    for (const item of menu.querySelectorAll('a')) {
      if (item.hash === (openModels ? '#models' : '#overview')) item.setAttribute('aria-current','page');
      else item.removeAttribute('aria-current');
    }
    if (linkModel >= 0) {
      models.select(linkModel);
      rememberModel(cards[linkModel].dataset.tab);
    } else if (selected >= 0) models.select(selected);
    if (openModels) showCard(models.index, false);
    for (const group of ordinary) group.select(group.byName(hash));
    const target = document.getElementById(hash);
    if (target?.matches('details.index-row')) target.open = true;
    if (changed || initial) {
      prioritizeView(openModels, target);
      document.documentElement.classList.remove('atlas-start');
      if (!openModels && target && principles.contains(target) && hash !== 'overview') {
        target.scrollIntoView({block:'start',behavior:'instant'});
      } else if (hash || changed) {
        window.scrollTo({top:0,behavior:'instant'});
      }
    }
    if (changed && !initial) (openModels ? gallery : principles).querySelector('h1').focus({preventScroll:true});
  }
  route(true);
  window.addEventListener('hashchange', () => route());
})();
