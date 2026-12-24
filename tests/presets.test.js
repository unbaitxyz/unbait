const test = require('node:test');
const assert = require('node:assert/strict');
const { PRESETS, decide } = require('../pg-core.js');

// What each built-in example is expected to produce. If a keyword change
// breaks one of these, the playground on useunbait.xyz would change too.
const expected = {
  support: [
    { team: 'billing', is_refund_request: true },
    { team: 'support', urgency: 'high' },
    { team: 'sales' },
    { urgency: 'low' },
  ],
  payments: [
    { risk: 'high', action: 'hold' },
    { risk: 'low', action: 'approve' },
    { is_dispute: true },
  ],
  moderation: [
    { spam: true },
    { scam_risk: 'high' },
    { tone: 'positive', scam_risk: 'low' },
  ],
  leads: [
    { intent: 'buying', company_size: 'enterprise', timeline: 'now', wants_demo: true },
    { intent: 'exploring', company_size: 'individual', timeline: 'no_rush', wants_demo: false },
    { intent: 'buying', company_size: 'team', timeline: 'this_quarter', wants_demo: false },
  ],
};

for (const [key, cases] of Object.entries(expected)) {
  test(`${key}: built-in examples give the expected answers`, () => {
    const preset = PRESETS[key];
    assert.equal(preset.examples.length, cases.length);
    cases.forEach((want, i) => {
      const r = decide(preset.examples[i], preset.fields);
      for (const [field, value] of Object.entries(want)) {
        assert.equal(r[field].value, value, `${key} example ${i + 1}, ${field}`);
      }
    });
  });
}

test('every result explains itself', () => {
  for (const preset of Object.values(PRESETS)) {
    for (const ex of preset.examples) {
      for (const x of Object.values(decide(ex, preset.fields))) assert.ok(x.why.length > 0);
    }
  }
});
