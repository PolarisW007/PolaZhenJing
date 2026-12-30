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

  for (const group of document.querySelectorAll('[data-switch]')) {
    const list = group.querySelector('.switch-nav');
    const links = Array.from(list.querySelectorAll('[data-tab]'));
    const panels = Array.from(group.querySelectorAll('[data-pane]'));
    const labels = {
      plate: ['车身视图','Vehicle view'],
      power: ['动力形式','Powertrain type'],
      model: ['车型选择','Choose model']
    };
    const key = group.dataset.switch;
    const setLabel = () => list.setAttribute('aria-label', labels[key][document.documentElement.lang === 'en' ? 1 : 0]);
    setLabel();
    document.addEventListener('autoindustry:languagechange', setLabel);
    list.setAttribute('role', 'tablist');
    group.classList.add('enhanced');

    function select(id, sync = false) {
      if (!links.some(item => item.dataset.tab === id)) return;
      for (const link of links) {
        const active = link.dataset.tab === id;
        link.setAttribute('aria-selected', String(active));
        link.tabIndex = active ? 0 : -1;
      }
      for (const pane of panels) pane.hidden = pane.dataset.pane !== id;
      if (sync && key === 'model') {
        const dest = new URL(location.href);
        dest.searchParams.set('model', id);
        dest.hash = 'models';
        history.replaceState(history.state, '', dest.href);
      }
    }

    links.forEach((link, index) => {
      link.setAttribute('role', 'tab');
      link.setAttribute('aria-controls', link.dataset.tab);
      const panel = panels.find(item => item.dataset.pane === link.dataset.tab);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', link.id);
      link.addEventListener('click', event => {
        if (event.metaKey || event.altKey || event.shiftKey || event.ctrlKey) return;
        event.preventDefault();
        select(link.dataset.tab, true);
      });
      link.addEventListener('keydown', event => {
        const last = links.length - 1;
        const dest = {ArrowLeft:index ? index-1 : last, ArrowRight:index === last ? 0 : index+1,
          Home:0, End:last, ' ':index}[event.key];
        if (dest === undefined) return;
        event.preventDefault();
        links[dest].focus({preventScroll:true});
        select(links[dest].dataset.tab, true);
      });
    });

    const fromAddress = () => {
      if (key === 'model') select(new URL(location.href).searchParams.get('model')?.toLowerCase());
      select(location.hash.slice(1));
    };
    select(group.dataset.selected);
    fromAddress();
    window.addEventListener('hashchange', fromAddress);
  }
  const openTarget = () => {
    const row = document.getElementById(location.hash.slice(1));
    if (row?.matches('details.index-row')) row.open = true;
  };
  openTarget();
  window.addEventListener('hashchange', openTarget);
})();
