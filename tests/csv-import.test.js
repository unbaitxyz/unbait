const test = require('node:test');
const assert = require('node:assert/strict');
const { PRESETS, decideBatch, toCSV, fromCSV, parseCSV } = require('../pg-core.js');

const support = PRESETS.support.fields;

test('parseCSV handles quotes, escaped quotes and line breaks', () => {
  const rows = parseCSV('a,b\r\n"one, two","say ""hi"""\n"multi\nline",x\n');
  assert.deepEqual(rows, [['a', 'b'], ['one, two', 'say "hi"'], ['multi\nline', 'x']]);
});

test('picks a column named message, text or body', () => {
  const r = fromCSV('id,text,customer\n1,Refund please,ana\n2,"App crashes, fix it",ben\n');
  assert.equal(r.column, 'text');
  assert.deepEqual(r.messages, ['Refund please', 'App crashes, fix it']);
});

test('falls back to the first column and skips a one-word header', () => {
  const r = fromCSV('msg\nRefund please\nHow do I change my email?\n');
  assert.equal(r.header, true);
  assert.deepEqual(r.messages, ['Refund please', 'How do I change my email?']);
});

test('keeps the first row when it is a real message', () => {
  const r = fromCSV('Refund please\nHow do I change my email?\n');
  assert.equal(r.header, false);
  assert.equal(r.messages.length, 2);
});

test('a column can be chosen by name or index', () => {
  const csv = 'id,note\n1,Refund please\n';
  assert.deepEqual(fromCSV(csv, 'note').messages, ['Refund please']);
  assert.deepEqual(fromCSV(csv, 1).messages, ['Refund please']);
});

test('line breaks inside a message become spaces, blank rows are dropped', () => {
  const r = fromCSV('message\n"first line\nsecond line"\n,\n\nlast\n');
  assert.deepEqual(r.messages, ['first line second line', 'last']);
});

test('a byte order mark is ignored', () => {
  assert.deepEqual(fromCSV('﻿message\nRefund please\n').messages, ['Refund please']);
});

test('CSV exported by toCSV reads straight back in', () => {
  const msgs = ['I was charged twice, please refund', '=SUM(A1) refund', 'Your export, "CSV", has a bug'];
  const csv = toCSV(decideBatch(msgs, support), support);
  assert.deepEqual(fromCSV(csv).messages, msgs);
});
