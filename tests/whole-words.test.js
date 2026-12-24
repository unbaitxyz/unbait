const test = require('node:test');
const assert = require('node:assert/strict');
const { PRESETS, decide, decideBatch } = require('../pg-core.js');

const support = PRESETS.support.fields;
const tone = [{ name: 'asks_how', type: 'boolean', options: [{ v: 'true', k: 'how' }] }];

test('by default a keyword matches inside longer words', () => {
  assert.equal(decide('Can you show me the invoice?', tone).asks_how.value, true);
});

test('wholeWords stops matches inside longer words', () => {
  const r = decide('Can you show me the invoice?', tone, { wholeWords: true });
  assert.equal(r.asks_how.value, false);
  assert.equal(decide('How do I export?', tone, { wholeWords: true }).asks_how.value, true);
});

test('an = prefix makes one keyword whole-word only', () => {
  const fields = [{ name: 'asks_how', type: 'boolean', options: [{ v: 'true', k: '=how, tutorial' }] }];
  assert.equal(decide('Can you show me the invoice?', fields).asks_how.value, false);
  const r = decide('How does this work?', fields);
  assert.equal(r.asks_how.value, true);
  assert.match(r.asks_how.why, /matched: how/);
});

test('punctuation and the start or end of a message count as boundaries', () => {
  for (const m of ['how?', '(how)', 'so, how', 'how-to guide']) {
    assert.equal(decide(m, tone, { wholeWords: true }).asks_how.value, true, m);
  }
});

test('multi-word keywords work as whole words', () => {
  const r = decide('I was charged twice', support, { wholeWords: true });
  assert.equal(r.is_refund_request.value, true);
  assert.match(r.is_refund_request.why, /charged twice/);
});

test('whole words and negation work together', () => {
  const r = decide('I do not want a refund', support, { wholeWords: true });
  assert.equal(r.is_refund_request.value, false);
});

test('batch passes the option through', () => {
  const b = decideBatch(['Can you show me the invoice?'], tone, 0.8, 200, { wholeWords: true });
  assert.equal(b.items[0].result.asks_how.value, false);
});

test('built-in examples give the same answers either way', () => {
  for (const preset of Object.values(PRESETS)) {
    for (const ex of preset.examples) {
      const a = decide(ex, preset.fields);
      const w = decide(ex, preset.fields, { wholeWords: true });
      for (const f of Object.keys(a)) assert.equal(w[f].value, a[f].value, `${ex} / ${f}`);
    }
  }
});
