// node --test test/words.test.js : the rules, without a browser
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clean, fill, joint, joints } from '../src/mashq.js';

/** A word with a mark where the stroke goes. */
const shown = (w) => (joint(w) < 0 ? w : `${w.slice(0, joint(w))}|${w.slice(joint(w))}`);

test('the stroke stands where a scribe would put it', () => {
  for (const [word, want] of [
    ['يوسف', 'يوس|ف'], // after seen
    ['ضوّك', 'ض|وّك'], // after dad
    ['العقبة', 'العقب|ة'], // before a final teh marbuta
    ['محمد', 'محم|د'], // before a final dal
    ['باسمك', 'باس|مك'],
    ['مكتوب', 'مكت|وب'], // before waw
    ['سلام', 'س|لام'],
    ['الخير', 'الخي|ر'],
  ])
    assert.equal(shown(word), want);
});

test('letters that do not join are never torn apart, and lam with alef is one letter', () => {
  for (const w of ['دار', 'دور', 'رزان', 'آه', 'لا', 'ورد', 'لأ']) assert.equal(joint(w), -1, w);
  assert.ok(!joints('سلام').some(({ at }) => at === 2), 'not between lam and alef');
});

test('marks stay with their letter', () => {
  assert.equal(shown('الرَّحْمَن'), 'الرَّحْمَ|ن');
  assert.equal(shown('مُحَمَّد'), 'مُحَمَّ|د');
});

test('the article keeps close to its word', () => {
  assert.equal(shown('الرحمن'), 'الرحم|ن');
  assert.equal(shown('عبدالرحمن'), 'عبدالرحم|ن');
});

test('the name of God is never stretched, also inside a name', () => {
  for (const w of ['الله', 'والله', 'بالله', 'لله', 'اللهم', 'اللَّه']) assert.equal(joint(w), -1, w);
  assert.equal(shown('عبدالله'), 'عب|دالله');
  assert.equal(shown('نصرالله'), 'نص|رالله');
});

test('Persian, Urdu and Kurdish letters join too', () => {
  for (const w of ['پدر', 'گفتگو', 'چشم', 'ہمیشہ', 'کوردی']) assert.ok(joint(w) > 0, w);
});

test('a line for a terminal or a canvas', () => {
  const line = fill('ضوّك مبيّن', 14);
  assert.equal([...line].filter((c) => !/[\u064b-\u0652]/.test(c)).length, 14);
  assert.equal(clean(line), 'ضوّك مبيّن');
  assert.equal(fill('no Arabic here', 40), 'no Arabic here');
  assert.equal(fill('دار', 9), 'دار');
});
