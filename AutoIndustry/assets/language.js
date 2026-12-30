(() => {
  'use strict';

  const modes = ['zh', 'en', 'bilingual'];
  const storageKey = 'AutoIndustry.language.v1';
  const root = document.documentElement;
  const han = /\p{Script=Han}/u;
  const normalize = (value) => value.trim().replace(/\s+/g, ' ');
  const dictionary = {
    'CARinfo3D｜随文截图': 'CARinfo3D | accompanying still',
    '· Black Gold · 992.1 拆车': '· Black Gold · 992.1 teardown',
    '· 构造示意': '· Schematic',
    '· 通用原理': '· General principle',
    '· 通用样件': '· Generic sample',
    '上一章': 'Previous chapter',
    '下一章': 'Next chapter',
    '以北美 2020 年款 911 Carrera S Coupé 为案例，图解七大系统、水平对置发动机与座舱。': 'An illustrated guide to seven vehicle systems, the flat engine, and the cabin, using the North American 2020 911 Carrera S Coupé as a case study.',
    '传动系统': 'Drivetrain',
    '位置与作用': 'Location and function',
    '保时捷 2020 911 技术发布': 'Porsche 2020 911 technical release',
    '保时捷 2020 Carrera S 与 4S 技术规格': 'Porsche 2020 Carrera S and 4S specifications',
    '保时捷 911 整车构造与原理图解': 'Porsche 911: An Illustrated Guide to Vehicle Systems',
    '保时捷 992.1 动力系统': 'Porsche 992.1 powertrain',
    '页面导航': 'Page navigation',
    '互动工坊工具栏': 'Workshop controls',
    '图解与章节': 'Guide and chapters',
    '全书目录': 'Book contents',
    '全书章节': 'Book chapters',
    '关闭大图': 'Close image preview',
    '前后章节': 'Previous and next chapters',
    '发动机本体': 'Engine internals',
    '发动机辅助系统与座舱暖通': 'Engine support systems and cabin HVAC',
    '回到本节原理': 'Back to the section overview',
    '回到顶部 ↑': 'Back to top ↑',
    '图片来源及车型资料': 'Image source and vehicle information',
    '大图预览': 'Image preview',
    '小节': 'Section',
    '座舱': 'Cabin',
    '座舱与用车体验': 'Cabin and everyday use',
    '悬架、车轮与轮胎': 'Suspension, wheels and tires',
    '整车总览': 'Vehicle overview',
    '本章总览': 'Chapter overview',
    '本章目录': 'In this chapter',
    '本章部件与路径': 'Components and paths in this chapter',
    '本节原理': 'Section overview',
    '汽车工业': 'AutoIndustry',
    '沿哪条路径读': 'Path to follow',
    '熾駒 Polaris': 'Polaris',
    '电气电子系统': 'Electrical and electronic systems',
    '目录': 'Contents',
    '章节导航': 'Chapter navigation',
    '结构与配置表格': 'Components and specifications table',
    '继续看': 'Read next',
    '资料': 'References',
    '跳到正文': 'Skip to main content',
    '车身与承载结构': 'Body and load-bearing structure',
    '转向、制动与车辆运动控制': 'Steering, braking and vehicle dynamics',
    '部件与连接': 'Components and connections',
    '部件或节点': 'Component or junction',
    '部件照片与拆解画面': 'Component photos and teardown views',
    '附录': 'Appendix',
    '附录与视频出处': 'Appendix and video sources',
    '页内目录': 'On this page',
    ...window.autoIndustryPageEnglish
  };

  function translate(value) {
    const key = normalize(value);
    if (Object.hasOwn(dictionary, key)) return dictionary[key];
    const zoomPrefix = '放大图像：';
    if (key.startsWith(zoomPrefix)) {
      const english = translate(key.slice(zoomPrefix.length));
      if (english) return `Enlarge image: ${english}`;
    }
    const midpoint = key.indexOf(' · ');
    if (midpoint > 0) {
      const title = key.slice(0, midpoint);
      const credit = key.slice(midpoint + 3);
      const englishTitle = Object.hasOwn(dictionary, title) ? dictionary[title] : !han.test(title) ? title : '';
      const englishCredit = Object.hasOwn(dictionary, `· ${credit}`)
        ? dictionary[`· ${credit}`].replace(/^·\s*/, '')
        : Object.hasOwn(dictionary, credit) ? dictionary[credit] : !han.test(credit) ? credit : '';
      if (englishTitle && englishCredit) return `${englishTitle} · ${englishCredit}`;
    }
    return han.test(key) ? '' : key;
  }

  function readPreference() {
    const parameter = new URLSearchParams(location.search).get('lang');
    if (modes.includes(parameter)) return parameter;
    try {
      const preference = localStorage.getItem(storageKey);
      if (modes.includes(preference)) return preference;
    } catch {
      // Local-file and privacy-restricted contexts can still switch the current page.
    }
    return 'zh';
  }

  const originallyEnglish = {
    '01 / MODEL OVERVIEW': '01 / 车型速览',
    '02 / SPECIFICATIONS': '02 / 参数对照',
    '03 / VOCABULARY': '03 / 术语本',
    '04 / REFERENCES': '04 / 参考资料',
    '992.1 / US COUPÉS': '992.1 / 美规双门车型'
  };
  const textItems = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const parent = node.parentElement;
    if (!parent || parent.closest('[data-ai-lang], script, style, noscript')) continue;
    const source = node.data;
    const key = normalize(source);
    const englishSource = Object.hasOwn(originallyEnglish, key);
    const left = source.match(/^\s*/)[0];
    const right = source.match(/\s*$/)[0];
    const zh = englishSource ? left + originallyEnglish[key] + right : source;
    const en = englishSource ? key : han.test(zh) ? translate(zh) : '';
    if (!en || normalize(zh) === en) continue;
    const fixedContent = parent.closest('option, textarea');
    const line = parent.closest('p:not(.reference-line), h1, h2, h3, h4');
    const newLine = line && normalize(line.textContent) === normalize(zh);
    const companion = fixedContent ? null : document.createElement('bdi');
    if (companion) {
      companion.className = newLine ? 'ai-translation ai-translation-line' : 'ai-translation';
      companion.lang = 'en';
      companion.textContent = !newLine && right ? en + ' ' : en;
    }
    textItems.push({ node, zh, en, left, right, companion });
  }

  const attributeItems = [];
  const attributes = ['aria-label', 'alt', 'title', 'placeholder', 'download', 'content'];
  for (const element of document.querySelectorAll('[aria-label], [alt], [title], [placeholder], [download], meta[name="description"]')) {
    for (const name of attributes) {
      if (name === 'content' && !element.matches('meta[name="description"]')) continue;
      const zh = element.getAttribute(name);
      const en = zh && ((name === 'alt' && element.dataset.altEn) || translate(zh));
      if (en && han.test(zh)) attributeItems.push({ element, name, zh, en });
    }
  }
  const originalTitle = document.title;
  const englishTitle = window.atlasEnglishTitle || translate(originalTitle) || originalTitle;
  const currentUrl = new URL(location.href);
  const pageLinks = [...document.querySelectorAll('a[href]')].flatMap((link) => {
    const href = link.getAttribute('href');
    return !link.hasAttribute('download') && /^(?:\.\/|\.\.\/[\w-]+\/)?[\w-]+\.html(?:[?#]|$)/.test(href)
      ? [{ link, href }] : [];
  });
  let shareMode = currentUrl.protocol === 'file:' || currentUrl.searchParams.has('lang');

  function updatePageLinks(mode) {
    if (!shareMode) return;
    for (const { link, href } of pageLinks) {
      const url = new URL(href, currentUrl);
      url.searchParams.set('lang', mode);
      link.href = url.href;
    }
  }

  const picker = document.createElement('div');
  picker.className = 'ai-language-picker';
  picker.setAttribute('role', 'group');
  const buttons = [];
  for (const [value, label, lang] of [['zh', '中文', 'zh-CN'], ['en', 'English', 'en'], ['bilingual', '中英对照', 'zh-CN']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.aiLanguage = value;
    button.lang = lang;
    button.textContent = label;
    picker.append(button);
    buttons.push(button);
  }
  const header = document.querySelector('.topbar-inner, .top .nav');
  header.append(picker);
  new ResizeObserver(([entry]) => {
    root.style.setProperty('--ai-header-height', `${entry.target.offsetHeight}px`);
  }).observe(header.parentElement);

  let mode;
  window.AutoIndustryLanguage = Object.freeze({ get mode() { return mode; } });
  function setMode(next) {
    if (!modes.includes(next) || next === mode) return;
    mode = next;
    root.dataset.aiMode = mode;
    root.lang = mode === 'en' ? 'en' : 'zh-CN';
    picker.setAttribute('aria-label', mode === 'en' ? 'Reading language' : mode === 'bilingual' ? '阅读语言 / Reading language' : '阅读语言');
    for (const button of buttons) {
      const value = button.dataset.aiLanguage;
      button.setAttribute('aria-pressed', String(value === mode));
      if (value === 'bilingual') {
        button.lang = mode === 'en' ? 'en' : 'zh-CN';
        button.textContent = mode === 'en' ? 'Bilingual' : '中英对照';
      }
    }
    for (const { node, zh, en, left, right, companion } of textItems) {
      if (mode === 'en') node.data = left + en + right;
      else if (mode === 'bilingual' && !companion) node.data = `${zh} / ${en}`;
      else node.data = zh;
      if (mode === 'bilingual' && companion) node.after(companion);
      else companion?.remove();
    }
    for (const { element, name, zh, en } of attributeItems) {
      element.setAttribute(name, mode === 'en' ? en : mode === 'bilingual' && name !== 'download' ? `${zh} / ${en}` : zh);
    }
    document.title = mode === 'en' ? englishTitle : mode === 'bilingual' ? `${originalTitle} / ${englishTitle}` : originalTitle;
    updatePageLinks(mode);
    document.dispatchEvent(new CustomEvent('autoindustry:languagechange', { detail: { mode } }));
  }

  setMode(readPreference());
  picker.addEventListener('click', (event) => {
    const next = event.target.dataset.aiLanguage;
    if (!next || next === mode) return;
    try { localStorage.setItem(storageKey, next); } catch { shareMode = true; }
    setMode(next);
    if (currentUrl.protocol !== 'file:' && shareMode) {
      const url = new URL(location.href);
      url.searchParams.set('lang', mode);
      history.replaceState(history.state, '', url);
    }
  });
  window.addEventListener('storage', (event) => {
    if ((event.key === storageKey || event.key === null) && !new URLSearchParams(location.search).has('lang')) setMode(event.newValue || 'zh');
  });
})();
