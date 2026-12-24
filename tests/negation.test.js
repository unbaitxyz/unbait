const test = require('node:test');
const assert = require('node:assert/strict');
const { PRESETS, decide } = require('../pg-core.js');

const support = PRESETS.support.fields;

test('a negated keyword is not evidence', () => {
  const r = decide('I do not want a refund, just fixing the invoice address', support);
  assert.equal(r.is_refund_request.value, false);
  assert.match(r.is_refund_request.why, /negated: refund/);
  assert.equal(r.team.value, 'billing');
  assert.match(r.team.why, /ignored, negated: refund/);
});

test('explicit negation gives a confident false', () => {
  const r = decide('No refund needed, thanks', support);
  assert.equal(r.is_refund_request.value, false);
  assert.ok(r.is_refund_request.p > 0.8);
});

test('negation stays inside its clause', () => {
  const r = decide('No problem with the app. Please refund my last invoice.', support);
  assert.equal(r.is_refund_request.value, true);
});

test('"but" ends the negated part', () => {
  const r = decide("It's not the login, but I need a refund", support);
  assert.equal(r.is_refund_request.value, true);
});

test('curly apostrophes are handled', () => {
  const r = decide('I didn’t ask for a refund', support);
  assert.equal(r.is_refund_request.value, false);
});

test("can't still describes a problem", () => {
  const r = decide("I can't login since this morning", support);
  assert.equal(r.team.value, 'support');
  assert.equal(r.urgency.value, 'high');
});

test('"not urgent" reads as low urgency', () => {
  const r = decide('Not urgent, answer whenever you can', support);
  assert.equal(r.urgency.value, 'low');
});

test('negation can be switched off', () => {
  const r = decide('I do not want a refund', support, { negation: false });
  assert.equal(r.is_refund_request.value, true);
});

test('only negated matches leave an enum at low confidence', () => {
  const r = decide("I didn't get charged", support);
  assert.equal(r.team.p, 0.4);
  assert.match(r.team.why, /only negated matches/);
});
