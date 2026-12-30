'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require(path.join(process.env.HOME, '.npm/_npx/e41f203b7505f1fb/node_modules/playwright'));

const site = path.resolve(process.argv[2] || path.join(__dirname, '../AutoIndustry'));
const output = path.resolve(process.argv[3] || path.join(__dirname, 'inventory.json'));
const pages = ['index', 'body', 'engine', 'transmission', 'suspension', 'control', 'electronics', 'thermal', 'cabin', 'appendix'];
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const normalize = value => value.normalize('NFC').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
const topic = path.resolve(site, '../Porsche911');
const sourceFiles = [...pages.map(name => `Porsche911/${name}.html`), ...pages.map(name => `assets/i18n/${name}.en.js`), 'assets/language.js', 'assets/reader.js', 'assets/reader.css', 'assets/language.css', 'assets/911-specs/guide.js'];
const sourcePath = name => name.startsWith('Porsche911/') ? path.join(topic, path.basename(name)) : path.join(site,name);
const fingerprints = () => Object.fromEntries(sourceFiles.map(name => [name, hash(fs.readFileSync(sourcePath(name)))]));
const before = fingerprints();
const guideSource = fs.readFileSync(path.join(site, 'assets/911-specs/guide.js'), 'utf8');
assert(guideSource.startsWith('window.polaris911 = '));
const speech = JSON.parse(guideSource.slice(guideSource.indexOf('=') + 1).trim().replace(/;$/, '')).speech;
assert.deepEqual(speech.voices, ['female', 'male']);
const exactLookup = new Map(Object.entries(speech.lookup).map(([key, value]) => [normalize(key), value]));
const foldedLookup = new Map(Object.entries(speech.lookup).map(([key, value]) => [normalize(key).toLowerCase(), { key: normalize(key), value }]));
const acronym = text => /^[A-Z][A-Z0-9]{1,}$/.test(text);
const reusable = text => {
  let index = exactLookup.get(text);
  if (index === undefined) {
    const match = foldedLookup.get(text.toLowerCase());
    if (match && acronym(text) === acronym(match.key)) index = match.value;
  }
  if (!Number.isInteger(index) || index < 0 || index >= speech.count) return null;
  const clips = {};
  for (const voice of speech.voices) {
    const stem = speech.clips[voice][index];
    assert(/^[a-f0-9]+$/.test(stem));
    const relative = `assets/911-specs/${voice}/${stem}.mp3`;
    const bytes = fs.readFileSync(path.join(site, relative));
    assert(bytes.length > 100 && (bytes.subarray(0, 3).toString() === 'ID3' || bytes[0] === 255 && (bytes[1] & 224) === 224), relative);
    clips[voice] = { path: relative, sha256: hash(bytes), bytes: bytes.length };
  }
  return clips;
};
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    if (req.method !== 'GET') { res.writeHead(405).end(); return; }
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const reader = pathname.startsWith('/Porsche911/');
    const root = reader ? topic : site;
    const file = path.resolve(root, '.' + pathname.replace(/^\/(AutoIndustry|Porsche911)\//, '/'));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
    res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store');
    const stream = fs.createReadStream(file);
    stream.on('error', () => res.destroy());
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  } catch { res.writeHead(404).end(); }
});

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    // This inventory covers the illustrated reading text. The interactive lab has its own controls.
    await page.route('**/911-lab/**', route => route.fulfill({contentType:'text/html',body:'<!doctype html>'}));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const entries = new Map();
    const pageBlocks = {};
    const audit = {};
    const add = (text, kind, name) => {
      text = normalize(text);
      if (!/[\p{Script=Latin}]/u.test(text)) return null;
      assert(!/\p{Script=Han}/u.test(text), text);
      assert(text.length < 10000, 'Clip exceeds the synchronous API limit');
      const id = hash(text);
      if (!entries.has(id)) entries.set(id, { id, text, kinds: [], pages: [], characters: [...text].length, reused: reusable(text) });
      const entry = entries.get(id);
      if (!entry.kinds.includes(kind)) entry.kinds.push(kind);
      if (!entry.pages.includes(name)) entry.pages.push(name);
      return id;
    };
    const segments = new Intl.Segmenter('en-US', { granularity: 'sentence' });
    for (const name of pages) {
      const response = await page.goto(`${base}Porsche911/${name}.html?lang=en`, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200);
      await page.waitForFunction(() => document.documentElement.dataset.aiMode === 'en');
      const extracted = await page.evaluate(() => {
        const selector = 'h1,h2,h3,h4,p,li,td,th,dt,dd';
        const excluded = 'nav,.sidebar,.workshop,.topic-variant,.topic-actions,.inline-links,.hero-actions,script,style,noscript,[aria-hidden="true"],[data-ai-lang="zh"]';
        const blocks = [];
        const skipped = [];
        let visibleTextNodes = 0;
        let coveredTextNodes = 0;
        for (const element of document.querySelectorAll('main ' + selector.split(',').join(',main '))) {
          if (element.closest(excluded)) continue;
          const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
          const parts = [];
          while (walker.nextNode()) {
            const node = walker.currentNode;
            if (node.parentElement.closest(selector) !== element || node.parentElement.closest(excluded)) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            if (!range.getClientRects().length) continue;
            parts.push(node.data);
            if (node.data.trim()) coveredTextNodes++;
          }
          const text = parts.join('').replace(/\s+/g, ' ').trim();
          if (!/[A-Za-z\u00C0-\u024F]/.test(text)) continue;
          const cleaned = text.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
          if (!/[A-Za-z\u00C0-\u024F]/.test(cleaned)) { skipped.push({ text, reason: 'URL only' }); continue; }
          blocks.push({ text: cleaned, anchor: element.id || element.closest('[id]')?.id || '', tag: element.tagName.toLowerCase() });
        }
        const uncovered = [];
        const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.data.trim() || node.parentElement.closest(excluded)) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          if (!range.getClientRects().length) continue;
          visibleTextNodes++;
          if (!node.parentElement.closest(selector) && /[A-Za-z\u00C0-\u024F]/.test(node.data)) uncovered.push(node.data.trim());
        }
        return { blocks, audit: { visibleTextNodes, coveredTextNodes, uncovered, skipped } };
      });
      assert.equal(extracted.audit.uncovered.length, 0, `${name}: uncovered English text ${JSON.stringify(extracted.audit.uncovered)}`);
      pageBlocks[name + '.html'] = extracted.blocks.map(block => {
        const sentenceIds = [...segments.segment(normalize(block.text))].map(part => add(part.segment, 'sentence', name)).filter(Boolean);
        const wordIds = [...normalize(block.text).matchAll(/[\p{Script=Latin}][\p{L}\p{N}]*(?:['’][\p{L}\p{N}]+)*(?:-[\p{L}\p{N}]+)*/gu)].map(match => {
          const text = acronym(match[0]) ? match[0] : match[0].toLowerCase();
          return add(text, 'word', name);
        });
        return { ...block, text: normalize(block.text), sentenceIds, wordIds: [...new Set(wordIds)] };
      });
      audit[name + '.html'] = extracted.audit;
      console.log(`${name}.html: ${extracted.blocks.length} blocks; uncovered English text: 0`);
    }
    const clips = [...entries.values()].sort((a, b) => a.id.localeCompare(b.id));
    const reused = clips.filter(clip => clip.reused);
    const reusedPaths = [...new Set(reused.flatMap(clip => Object.values(clip.reused).map(value => value.path)))];
    const decoding = await page.evaluate(async paths => {
      const context = new AudioContext();
      const failed = [];
      let next = 0;
      try {
        await Promise.all(Array.from({ length: 6 }, async () => {
          while (next < paths.length) {
            const name = paths[next++];
            try {
              const response = await fetch('/' + name);
              if (!response.ok) throw new Error('HTTP ' + response.status);
              const audio = await context.decodeAudioData(await response.arrayBuffer());
              if (audio.duration <= 0) throw new Error('Empty audio');
            } catch (error) { failed.push({ path: name, error: error.message }); }
          }
        }));
      } finally { await context.close(); }
      return { checked: paths.length, failed };
    }, reusedPaths);
    assert.deepEqual(decoding.failed, []);
    assert.deepEqual(errors, []);
    assert.deepEqual(fingerprints(), before, 'Collection modified source files');
    const newCharacters = clips.filter(clip => !clip.reused).reduce((sum, clip) => sum + clip.characters * 2, 0);
    const inventory = {
      version: 1,
      sourceFiles: before,
      scope: '10 illustrated pages; existing 911 manual unchanged',
      voices: ['female', 'male'],
      pages: pageBlocks,
      clips,
      audit,
      summary: {
        pages: pages.length,
        blocks: Object.values(pageBlocks).reduce((sum, blocks) => sum + blocks.length, 0),
        uniqueClips: clips.length,
        uniqueSentences: clips.filter(clip => clip.kinds.includes('sentence')).length,
        uniqueWords: clips.filter(clip => clip.kinds.includes('word')).length,
        reusedClips: reused.length,
        reusedFilesDecoded: decoding.checked,
        newFiles: (clips.length - reused.length) * 2,
        newCharacters,
        estimatedUsd: { hd: Number((newCharacters * 100 / 1000000).toFixed(4)), turbo: Number((newCharacters * 60 / 1000000).toFixed(4)) },
        consoleErrors: errors.length,
        sourceUnchanged: true
      }
    };
    fs.writeFileSync(output, JSON.stringify(inventory, null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify(inventory.summary, null, 2));
    console.log('INVENTORY_SHA256 ' + hash(fs.readFileSync(output)));
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => server.close());
