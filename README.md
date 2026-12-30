# mashq

**Arabic lines that fill their measure with the long stroke, where a scribe would put it.**

[العربية](README.ar.md)

*Mashq* (مَشْق), the old dictionaries say, is to stretch the letters when you write. For a thousand years that is how an Arabic line reached its edge: one letter grew, the words stayed close. Browsers spread white gaps between the words instead. This small file puts the stroke back, for headlines and for paragraphs, with any Arabic web font.

Under five kilobytes over the wire. No dependencies. Nothing to configure before it looks right.

## Try it

```
npm run demo        →  http://127.0.0.1:8311/examples/
```

Pull the light at the edge of the first word. Turn on *the gaps*. Type a word and see where it may be stretched, and why. Drop your own font on the page.

## Use it

Without a build step:

```html
<script src="mashq.auto.js" defer></script>

<h1 data-kashida="fit">ضوّك مبيّن<br>من هون</h1>
<p data-kashida>…</p>
```

As a module:

```js
import { fit, justify } from 'mashq';

justify('article p');                                         // quiet: up to three short strokes and a little space
justify('.poem', { share: 1, longest: 9, most: 1 });          // one long stroke to a line
fit('h1');                                                    // as large as the column allows, both edges reached
fit('h1', { lines: (width) => (width < 600 ? 3 : 2) });       // breaks the lines itself, as even as they can be
```

Every call returns `{ update(), undo() }`. Lines are set again when the width changes and when a font arrives. `undo()` leaves the page exactly as it was.

Without a page (a canvas, a terminal, a label printer, a server):

```js
import { fill, joint, joints, clean } from 'mashq';

joint('العقبة');              // 5: the stroke goes before the ة
joints('العقبة');             // every possible place, the best one first, each with its reason
fill('ضوّك مبيّن', 16);        // 'ضوّك مبيّــــــــن'
fill(line, 320, (t) => ctx.measureText(t).width);
clean(line);                  // the plain text again
```

## Where the stroke goes

| Order | Place | |
|---|---|---|
| 1 | after س ش ص ض | يوســـف |
| 2 | before a final ة ه د ذ | العقبـــة |
| 3 | before a final ا ط ك ل | الجبـــل |
| 4 | before ر ز و | العـــربي |
| 5 | before any other last letter | مبيّـــن |
| 6 | any other join, the later in the word the better | |

And never: between ل and ا, between letters that do not join, inside the name of God (in عبدالله the stroke belongs to عبد), after the ل of the article while anything else is left, in a two-letter word while a longer one stands in the line. Strokes in two lines do not stand above one another when that can be helped. Vowel signs stay with their letter. Persian, Urdu and Kurdish letters are known too.

The order follows what calligraphers teach and what Arabic typesetting has long done. If you know a better place for a word, open an issue with the word in it: the rules are twenty lines long.

## What copying, searching and listening get

- **Copy** gives the plain text. The strokes are generated content, no tatweel is ever written into your page. At each seam stand two invisible joiners, because Safari does not join letters over the edge of an element; they are left out of every copy.
- **Screen readers** get whole words, once: headings through their label, paragraphs through a plain copy that only they see. A paragraph with links in it is set as it stands.
- **Find in page** finds words in paragraphs. It misses a stretched word in a headline.
- Works under a strict Content-Security-Policy: no inline style tags, no `eval`.

## What it does not do

- It does not choose where a paragraph breaks its lines; the browser does. If you want that too, [kashida-justify](https://github.com/mustakshif/kashida-justify) plans whole paragraphs and is very good at it.
- The stroke is the font's own tatweel, drawn longer. It is straight where the font draws it straight.
- It does not swap letters for their wider forms.

## Tests

Seen in Chrome and in WebKit. Not yet seen by us on a real iPhone, nor in Firefox: tell us if a seam opens.

```
npm test                                   the rules, without a browser
npx playwright install chromium webkit
ENGINES=chromium,webkit npm run test:pages  the same page in real browsers: edges, seams, copies, screen readers, undo
```

## Licence

MIT. The fonts in `examples/fonts` (Noto Naskh Arabic, Amiri, Reem Kufi, IBM Plex Sans Arabic) are under the SIL Open Font License, their notices lie beside them.

Made in Aqaba by [STEADYWRK](https://steadywrk.app).
