const test = require('node:test');
const assert = require('node:assert/strict');
const { PRESETS, decide, route, decideBatch, toCSV, thresholdFor } = require('../pg-core.js');

const support = PRESETS.support.fields;
const msg = 'I was charged twice for my November invoice, please refund one of them.';

test('thresholdFor reads numbers, objects and defaults', () => {
  assert.equal(thresholdFor(0.7, 'team'), 0.7);
  assert.equal(thresholdFor({ team: 0.6 }, 'team'), 0.6);
  assert.equal(thresholdFor({ team: 0.6, '*': 0.9 }, 'urgency'), 0.9);
  assert.equal(thresholdFor({ team: 0.6 }, 'urgency'), 0.8);
  assert.equal(thresholdFor(undefined, 'team'), 0.8);
});

test('each field is routed against its own bar', () => {
  const r = route(decide(msg, support), { urgency: 0.5, '*': 0.9 });
  assert.equal(r.urgency.route, 'auto');
  assert.equal(r.urgency.threshold, 0.5);
  assert.equal(r.team.route, 'auto');
  assert.equal(r.team.threshold, 0.9);
});

test('one number still works for every field', () => {
  const r = route(decide(msg, support), 0.8);
  assert.equal(r.urgency.route, 'review');
  assert.equal(r.team.threshold, 0.8);
});

test('batch and CSV use per-field thresholds', () => {
  const th = { urgency: 0.5 };
  const b = decideBatch([msg], support, th);
  assert.equal(b.fullyAuto, 1);
  const row = toCSV(b, support, th).split('\r\n')[1];
  assert.ok(row.endsWith(',auto'));
  assert.equal(decideBatch([msg], support, 0.8).fullyAuto, 0);
});

