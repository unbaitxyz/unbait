const test = require('node:test');
const assert = require('node:assert/strict');
const { PRESETS, decide, route, decideBatch, toCSV } = require('../pg-core.js');

const support = PRESETS.support.fields;

test('routes a double charge to billing and flags a refund', () => {
  const r = decide('I was charged twice for my November invoice, please refund one of them.', support);
  assert.equal(r.team.value, 'billing');
  assert.equal(r.is_refund_request.value, true);
  assert.ok(r.team.p >= 0.9);
  assert.match(r.team.why, /refund/);
});

test('every confidence is between 0 and 1', () => {
  for (const preset of Object.values(PRESETS)) {
    for (const ex of preset.examples) {
      for (const x of Object.values(decide(ex, preset.fields))) {
        assert.ok(x.p >= 0 && x.p <= 1, `${ex} -> ${x.p}`);
      }
    }
  }
});

test('no signal means low confidence, not a confident guess', () => {
  const r = decide('hello there', support);
  assert.equal(r.team.p, 0.4);
  assert.equal(r.is_refund_request.value, false);
});

test('the threshold decides auto or review', () => {
  const r = decide('I was charged twice for my November invoice, please refund one of them.', support);
  assert.equal(route(r, 0.5).urgency.route, 'auto');
  assert.equal(route(r, 0.9).urgency.route, 'review');
});

test('payment risk: new card in another country is held', () => {
  const r = decide(PRESETS.payments.examples[0], PRESETS.payments.fields);
  assert.equal(r.risk.value, 'high');
  assert.equal(r.action.value, 'hold');
});

test('moderation: seed phrase request is a high scam risk', () => {
  const r = decide(PRESETS.moderation.examples[1], PRESETS.moderation.fields);
  assert.equal(r.scam_risk.value, 'high');
});

test('batch skips blank lines, caps the size and counts routes', () => {
  const msgs = ['refund please', '', '  ', ...Array.from({ length: 250 }, (_, i) => 'message ' + i)];
  const b = decideBatch(msgs, support, 0.8, 200);
  assert.equal(b.items.length, 200);
  assert.equal(b.items[0].message, 'refund please');
  assert.equal(b.fullyAuto + b.needReview, 200);
});

test('CSV never starts a cell with a formula character', () => {
  const b = decideBatch(['=HYPERLINK("http://example.com","refund")', '+1 refund', '@sum refund', '-2 refund'], support);
  const rows = toCSV(b, support).split('\r\n').slice(1);
  assert.equal(rows.length, 4);
  for (const r of rows) assert.match(r, /^"?'/);
});

test('CSV escapes commas and quotes', () => {
  const b = decideBatch(['Your export, "CSV", has a bug'], support);
  const csv = toCSV(b, support).split('\r\n');
  assert.equal(csv.length, 2);
  assert.ok(csv[1].startsWith('"Your export, ""CSV"", has a bug",'));
  assert.ok(csv[0].startsWith('message,team,team_confidence,team_route'));
});
