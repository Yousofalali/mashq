/*!
 * mashq: Arabic lines that fill their measure, the way calligraphers do it.
 * MIT licence. STEADYWRK, Aqaba. https://steadywrk.app
 */

// ---------------------------------------------------------------- letters
const range = (s) => new RegExp(`[${s}]`);
/** Joins on both sides (Unicode joining type D). */
const DUAL = range('\u0620\u0626\u0628\u062a-\u062e\u0633-\u063f\u0641-\u0647\u0649\u064a\u066e\u066f\u0678-\u0687\u069a-\u06bf\u06c1\u06c2\u06cc\u06ce\u06d0\u06d1\u06fa-\u06fc\u06ff\u074e-\u0758\u075c-\u076a\u076d-\u0770\u0772\u0775-\u0777\u077a-\u077f\u08a0-\u08a9\u08af\u08b0\u08b3\u08b4\u08b6-\u08b8\u08ba-\u08c7');
/** Joins only to the letter before it (joining type R). */
const RIGHT = range('\u0622-\u0625\u0627\u0629\u062f-\u0632\u0648\u0671-\u0673\u0675-\u0677\u0688-\u0699\u06c0\u06c3-\u06cb\u06cd\u06cf\u06d2\u06d3\u06d5\u06ee\u06ef\u0759-\u075b\u076b\u076c\u0771\u0773\u0774\u0778\u0779\u08aa-\u08ac\u08ae\u08b1\u08b2\u08b9');
/** Vowel signs and other marks: they stay with their letter. */
const MARK = range('\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7\u06e8\u06ea-\u06ed\u08d3-\u08e1\u08e3-\u08ff');
const WORD = /[\u0620-\u065f\u066e-\u06d3\u06d5-\u06dc\u06df-\u06ff\u0750-\u077f\u08a0-\u08ff]{2,}/g;
const TATWEEL = '\u0640';
const LAM = range('\u0644\u06b5-\u06b8');
const ALEF = range('\u0622\u0623\u0625\u0627\u0671-\u0673\u0675');
/** The name of God, alone, after و ف ب ت ك, or at the end of a name such as عبدالله. */
const GOD = /[\u0627\u0671]?\u0644\u0644\u0647\u0645?$/;

/**
 * Every place in a word where it may be stretched, the best one first.
 * `at` counts the characters before the place, `rank` is how much a scribe likes it, `rule` says why:
 * seen (after seen, sad), heh (before a final heh, dal), tall (before a final alef, tah, kaf, lam),
 * bowl (before reh, waw), end (before the last letter), article (after its lam: only if nothing else), any.
 * The name of God is never stretched: in عبدالله the stroke belongs to عبد.
 * @param {string} word
 * @returns {{ at: number, rank: number, rule: string }[]}
 */
export function joints(word) {
  const letters = [];
  for (let i = 0; i < word.length; i++) if (!MARK.test(word[i])) letters.push(i);
  const out = [];
  const bare = letters.map((i) => word[i]).join('');
  const god = bare.search(GOD);
  const end = god < 0 ? letters.length : /^[\u0648\u0641\u0628\u062a\u0643]*$/.test(bare.slice(0, god)) ? 0 : god;
  for (let k = 0; k + 1 < end; k++) {
    const a = word[letters[k]];
    const b = word[letters[k + 1]];
    const last = k + 2 === end;
    if (!DUAL.test(a) || !(DUAL.test(b) || RIGHT.test(b))) continue; // they do not join
    if (LAM.test(a) && ALEF.test(b)) continue; // lam and alef are one letter
    let [rank, rule] = [3, 'any'];
    if (/[\u0633-\u0636\u069a-\u069e\u06fa\u06fb]/.test(a)) [rank, rule] = [9, 'seen']; // after seen, sheen, sad, dad
    else if (last && /[\u0629\u062f\u0630\u0647\u06c1-\u06c3\u06d5]/.test(b)) [rank, rule] = [8, 'heh']; // before a final teh marbuta, heh, dal
    else if (last && /[\u0627\u0637\u0638\u0643\u0644\u06a9\u06af]/.test(b)) [rank, rule] = [7, 'tall']; // before a final alef, tah, kaf, lam
    else if (/[\u0631\u0632\u0648\u0691\u0698]/.test(b) && a !== '\u0645') [rank, rule] = [6.5, 'bowl']; // before reh, waw
    else if (last) [rank, rule] = [6, 'end']; // before any other final letter
    // the later in the word, the better: the hand gains speed; and the article keeps close to its word
    if (LAM.test(a) && k > 0 && ALEF.test(word[letters[k - 1]]) && letters.length - k > 3) [rank, rule] = [rank - 5, 'article'];
    out.push({ at: letters[k + 1], rank: rank + k / 10, rule });
  }
  return out.sort((x, y) => y.rank - x.rank);
}

/** The best place to stretch a word, or -1. */
export const joint = (word) => joints(word)[0]?.at ?? -1;

/** A text without any stretching and without invisible joiners. */
export const clean = (text) => text.replace(/[\u0640\u200d]/g, '');

/**
 * One line filled with tatweels to a width, for places without a page: canvas, a terminal, a label printer.
 * The last word that can carry the stroke takes it.
 * @param {string} line
 * @param {number} width
 * @param {(text: string) => number} [measure] how wide a text is; counts letters when left out
 */
export function fill(line, width, measure = (t) => [...t].filter((c) => !MARK.test(c)).length) {
  const words = [...line.matchAll(WORD)].reverse();
  for (const w of words) {
    const at = joint(w[0]);
    if (at < 0) continue;
    const a = line.slice(0, w.index + at);
    const b = line.slice(w.index + at);
    let n = 0;
    while (n < 999 && measure(a + TATWEEL.repeat(n + 1) + b) <= width) n++;
    return a + TATWEEL.repeat(n) + b;
  }
  return line;
}

// ---------------------------------------------------------------- strokes
// The stroke itself is generated content: it is seen, never copied, never searched. The two halves of the word keep
// their joined shapes through an invisible joiner at the seam (Safari does not join letters over the edge of an
// element); a copy leaves the joiners out again.
const ZWJ = '\u200d';
const CSS = `.kashida-word{white-space:nowrap}
.kashida{display:inline-block;width:var(--k);margin:0 var(--o);clip-path:inset(-3em 0);white-space:nowrap;font-style:inherit;text-indent:0;direction:ltr;text-align:left}
.kashida::before{content:"\\640";display:inline-block;transform:scaleX(var(--s));transform-origin:0 0}
.kashida-line{display:block;white-space:nowrap}
.kashida-read{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;-webkit-user-select:none;user-select:none}`;
let styled = null;
function style(doc) {
  if (styled === doc) return;
  styled = doc;
  doc.addEventListener('copy', copy);
  try {
    const s = new CSSStyleSheet(); // works under a strict Content-Security-Policy too
    s.replaceSync(CSS);
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, s];
  } catch {
    doc.head.append(Object.assign(doc.createElement('style'), { textContent: CSS }));
  }
}

/** Parts a word at `at` and lays a stroke of `px` between the halves. */
function stroke(text, at, px, unit) {
  const doc = text.ownerDocument;
  const d = text.data;
  let from = at;
  let to = at;
  while (from > 0 && !/\s/.test(d[from - 1])) from--;
  while (to < d.length && !/\s/.test(d[to])) to++;
  const word = doc.createElement('span');
  const k = doc.createElement('i');
  word.className = 'kashida-word';
  k.className = 'kashida';
  k.setAttribute('aria-hidden', 'true');
  // one tatweel of the font itself, drawn as long as it has to be: no seams inside, and a curved one stays one curve
  // it reaches a hair into the letters on both sides, so that no light falls through the seam
  const over = Math.min(1.5, parseFloat(getComputedStyle(text.parentElement).fontSize) * 0.05);
  const wide = px + 2 * over;
  k.style.setProperty('--o', `${-over}px`);
  k.style.setProperty('--k', `${wide.toFixed(2)}px`);
  k.style.setProperty('--s', (wide / unit).toFixed(4));
  word.append(d.slice(from, at) + ZWJ, k, ZWJ + d.slice(at, to));
  const rest = text.splitText(from);
  rest.data = rest.data.slice(to - from);
  rest.before(word);
}

/** Copies are the plain text: no joiner, no stroke. Joiners elsewhere, in an emoji for example, stay. */
const SEAM = /([\u0600-\u08ff])\u200d|\u200d(?=[\u0600-\u08ff])/g;
const whole = (t) => t.replace(SEAM, '$1');
function copy(e) {
  const chosen = e.target.ownerDocument?.getSelection() ?? document.getSelection();
  if (!e.clipboardData || !chosen?.rangeCount || chosen.isCollapsed) return;
  const box = document.createElement('div');
  box.append(chosen.getRangeAt(0).cloneContents());
  if (!box.querySelector('.kashida')) return;
  bare(box);
  for (const n of box.querySelectorAll('.kashida-read')) n.remove();
  for (const n of box.querySelectorAll('.kashida-line')) n.replaceWith(...n.childNodes);
  e.clipboardData.setData('text/plain', whole(chosen.toString()));
  e.clipboardData.setData('text/html', box.innerHTML);
  e.preventDefault();
}

/** Width of one tatweel in this element's own font. */
function unit(el) {
  const s = el.ownerDocument.createElement('span');
  s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
  s.textContent = TATWEEL.repeat(20);
  el.append(s);
  const w = s.getBoundingClientRect().width / 20;
  s.remove();
  return Math.max(w, 1);
}

/** All Arabic words under an element with their places on the page. */
function words(el) {
  const doc = el.ownerDocument;
  const walk = doc.createTreeWalker(el, 4 /* text */);
  const r = doc.createRange();
  const out = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.parentElement.closest('.kashida-read')) continue;
    for (const m of n.data.matchAll(WORD)) {
      r.setStart(n, m.index);
      r.setEnd(n, m.index + m[0].length);
      const box = r.getClientRects()[0];
      if (box) out.push({ node: n, from: m.index, text: m[0], box });
    }
  }
  return out;
}

/** The lines as the browser has broken them. */
function lines(el) {
  const doc = el.ownerDocument;
  const r = doc.createRange();
  r.selectNodeContents(el);
  const rows = [];
  for (const b of r.getClientRects()) {
    if (!b.width) continue;
    const y = b.top + b.height / 2;
    let row = rows.find((q) => y > q.top && y < q.bottom);
    if (!row) rows.push((row = { top: b.top, bottom: b.bottom, left: b.left, right: b.right, words: [] }));
    row.left = Math.min(row.left, b.left);
    row.right = Math.max(row.right, b.right);
  }
  rows.sort((a, b) => a.top - b.top);
  for (const w of words(el)) rows.find((q) => w.box.top + w.box.height / 2 > q.top && w.box.top + w.box.height / 2 < q.bottom)?.words.push(w);
  return rows;
}

/** The words of an element as they are read: a line break counts as a space. */
const plain = (el) => el.innerText.replace(/\s+/g, ' ').trim();
const INNER = 'a[href],button,input,select,textarea,summary,[tabindex],audio,video,iframe';
const NAMED = /^(H[1-6]|A|BUTTON|SUMMARY)$/;
/**
 * Ears and eyes. A heading gets its plain words as a label. A paragraph keeps its plain words for screen
 * readers, and the stretched copy is for eyes only. A paragraph with links in it is stretched as it stands.
 */
function voices(el) {
  if (NAMED.test(el.tagName) || el.getAttribute('role') === 'heading') {
    if (el.hasAttribute('aria-label')) return { draw: el, undo() {} };
    el.setAttribute('aria-label', plain(el));
    return { draw: el, undo: () => el.removeAttribute('aria-label') };
  }
  if (el.querySelector(INNER)) return { draw: el, undo() {} };
  const doc = el.ownerDocument;
  const read = doc.createElement('span');
  const draw = doc.createElement('span');
  read.className = 'kashida-read';
  draw.setAttribute('aria-hidden', 'true');
  for (const n of [...el.childNodes]) {
    draw.append(n.cloneNode(true));
    read.append(n);
  }
  el.append(read, draw);
  return {
    draw,
    undo() {
      el.append(...read.childNodes);
      read.remove();
      draw.remove();
    },
  };
}

/** Takes the strokes out again; the text nodes are whole as before. */
function bare(el) {
  for (const w of el.querySelectorAll('.kashida-word')) w.replaceWith(whole(w.textContent));
  el.normalize();
}

// ---------------------------------------------------------------- paragraphs
/**
 * Sets a paragraph to the full measure with strokes and spaces together.
 * @param {string | Element | Iterable<Element>} target
 * @param {{ share?: number, longest?: number, most?: number }} [options]
 *   share: how much of the empty space the strokes take, the word spaces take the rest (0.8)
 *   longest: the longest stroke, in em (1.1); most: strokes per line at most (3)
 * @returns {{ update(): void, undo(): void }}
 */
export function justify(target, options = {}) {
  const { share = 0.8, longest = 1.1, most = 3 } = options;
  return watch(target, (el) => {
    const v = voices(el);
    const align = el.style.textAlign;
    const last = el.style.textAlignLast;
    el.style.textAlign = 'start';
    const s = getComputedStyle(el);
    const em = parseFloat(s.fontSize);
    const u = unit(el);
    const b = el.getBoundingClientRect();
    const room = b.width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - parseFloat(s.borderLeftWidth) - parseFloat(s.borderRightWidth);
    // Two halves of a word are not always exactly as wide as the word was. When a line has become too long and lets
    // its last word fall, it is set again with a little less, until every line ends where the browser ended it.
    const less = [];
    for (let round = 0; round < 9; round++) {
      const rows = lines(v.draw);
      const plan = [];
      const wide = rows.map((row) => row.right - row.left);
      let above = [];
      rows.forEach((row, i) => {
        const free = (room - wide[i]) * share - (less[i] ?? 0.5);
        // the last line of a paragraph, and a line that ends on purpose, stay as they are
        if (!rows[i + 1] || free < u * 0.3 || free > room * 0.4) {
          above = [];
          return;
        }
        const places = row.words
          .map((w, n) => ({ ...w, ...joints(w.text)[0], n }))
          .filter((w) => w.rank)
          .map((w) => {
            const x = (w.box.left + w.box.right) / 2;
            const size = w.text.replace(/[\u064b-\u065f\u0670]/g, '').length;
            // towards the end of the line, never above one another, not in the shortest words
            const rank = w.rank + (3 * w.n) / row.words.length - (above.some((a) => Math.abs(a - x) < 3 * em) ? 6 : 0) - ([0, 0, 7, 2.5][size] ?? 0);
            return { ...w, x, rank };
          })
          .sort((a, c) => c.rank - a.rank);
        const count = Math.min(places.length, most, Math.max(1, Math.ceil(free / (longest * em * 0.75))));
        const chosen = places.slice(0, count);
        const each = Math.min(free / count, longest * em);
        above = chosen.map((w) => w.x);
        wide[i] += each * chosen.length;
        for (const w of chosen) plan.push({ node: w.node, at: w.from + w.at, px: each });
      });
      for (const p of plan.sort((a, c) => c.at - a.at)) stroke(p.node, p.at, p.px, u);
      const now = lines(v.draw);
      const off = wide.findIndex((w, i) => !now[i] || Math.abs(now[i].right - now[i].left - w) > 4);
      if (off < 0) break;
      bare(v.draw);
      less[off] = (less[off] ?? 0.5) + 1 + round;
    }
    el.style.textAlign = 'justify';
    el.style.textAlignLast = 'start';
    return () => {
      bare(v.draw);
      v.undo();
      el.style.textAlign = align;
      el.style.textAlignLast = last;
    };
  });
}

// ---------------------------------------------------------------- headlines
/** Breaks words into n lines as even as they can be. */
function even(list, n, width) {
  if (n >= list.length) return list.map((w) => [w]);
  let best = null;
  const walk = (from, left, done) => {
    if (left === 1) {
      const all = [...done, list.slice(from)];
      const w = all.map((l) => width(l.join(' ')));
      const cost = Math.max(...w) + w.reduce((a, x) => a + (Math.max(...w) - x) / 8, 0);
      if (!best || cost < best.cost) best = { cost, all };
      return;
    }
    for (let i = from + 1; i <= list.length - left + 1; i++) walk(i, left - 1, [...done, list.slice(from, i)]);
  };
  walk(0, n, []);
  return best.all;
}

/**
 * Sets a headline as large as its column allows; every line reaches both edges.
 * Lines come from <br>, or from `lines`. The last word of a line that can carry it takes the stroke.
 * @param {string | Element | Iterable<Element>} target
 * @param {{ lines?: number | ((width: number) => number), max?: number, min?: number, gap?: number, full?: boolean }} [options]
 *   max, min: the size of the letters in px; gap: room after the line for a full stop, in em (0);
 *   full: letters that may not grow any more still reach the edge, with their strokes
 * @returns {{ update(): void, undo(): void }}
 */
export function fit(target, options = {}) {
  const { max = Infinity, min = 12, gap = 0, full = false } = options;
  return watch(target, (el) => {
    const doc = el.ownerDocument;
    const kept = [...el.childNodes];
    const v = NAMED.test(el.tagName) && !el.hasAttribute('aria-label');
    if (v) el.setAttribute('aria-label', plain(el));
    const size = el.style.fontSize;
    const s = getComputedStyle(el);
    const room = el.getBoundingClientRect().width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    const probe = doc.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:100px';
    el.append(probe);
    const width = (t) => {
      probe.textContent = t;
      return probe.getBoundingClientRect().width / 100;
    };
    let text = [[]];
    for (const n of kept) {
      if (n.nodeName === 'BR') text.push([]);
      else text[text.length - 1].push(...n.textContent.split(/\s+/).filter(Boolean));
    }
    text = text.filter((l) => l.length);
    const want = typeof options.lines === 'function' ? options.lines(room) : options.lines;
    if (want && text.length === 1) text = even(text[0], want, width);
    const w = text.map((l) => width(l.join(' ')));
    const px = Math.max(min, Math.min(max, room / (Math.max(...w) + gap)));
    const wide = full ? room - gap * px : Math.max(...w) * px;
    probe.remove();
    el.replaceChildren();
    el.style.fontSize = `${px}px`;
    const u = unit(el);
    text.forEach((l, i) => {
      const line = doc.createElement('span');
      const t = doc.createTextNode(l.join(' '));
      line.className = 'kashida-line';
      line.append(t);
      el.append(line, ...(i < text.length - 1 ? [' '] : [])); // a space, so that a copy does not glue two lines
      const free = wide - w[i] * px;
      if (free < 0.5) return;
      for (let n = l.length - 1; n >= 0; n--) {
        const at = joint(l[n]);
        if (at < 0) continue;
        stroke(t, l.slice(0, n).join(' ').length + (n ? 1 : 0) + at, free, u);
        return;
      }
    });
    return () => {
      el.replaceChildren(...kept);
      el.style.fontSize = size;
      if (v) el.removeAttribute('aria-label');
    };
  });
}

// ---------------------------------------------------------------- keeping it true
/** Runs `set` for each element now, when its width changes, and when a font arrives. */
function watch(target, set) {
  const list = typeof target === 'string' ? [...document.querySelectorAll(target)] : target instanceof Element ? [target] : [...target];
  const state = new Map();
  const undo = (el) => {
    state.get(el)?.undo?.();
    state.delete(el);
  };
  const run = (el) => {
    undo(el);
    if (!el.isConnected || !el.getBoundingClientRect().width) return;
    style(el.ownerDocument);
    const back = set(el);
    state.set(el, { undo: back, w: el.getBoundingClientRect().width });
  };
  const all = () => list.forEach(run);
  let due = 0;
  const seen = new ResizeObserver((entries) => {
    const again = entries.map((e) => e.target).filter((el) => Math.abs(el.getBoundingClientRect().width - (state.get(el)?.w ?? -1)) > 0.5);
    if (!again.length) return;
    cancelAnimationFrame(due);
    due = requestAnimationFrame(() => again.forEach(run));
  });
  const fonts = document.fonts;
  all();
  list.forEach((el) => seen.observe(el));
  fonts?.ready.then(all);
  fonts?.addEventListener?.('loadingdone', all);
  return {
    update: all,
    undo() {
      seen.disconnect();
      fonts?.removeEventListener?.('loadingdone', all);
      list.forEach(undo);
    },
  };
}

/** Everything on the page that asks for it: data-kashida (paragraphs) and data-kashida="fit" (headlines). */
export function auto(root = document) {
  const px = (v) => (v ? Number(v) : undefined);
  for (const el of root.querySelectorAll('[data-kashida]')) {
    if (el.dataset.kashida === 'fit') fit(el, { max: px(el.dataset.max) ?? Infinity, lines: px(el.dataset.lines) });
    else justify(el);
  }
}
