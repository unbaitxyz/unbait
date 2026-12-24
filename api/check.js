/*
 * /api/check: is this message a scam? Free, no key, nothing stored or logged.
 *
 *   POST { "message": "Send me your seed phrase" }
 *   -> { "verdict": "scam", "reasons": [{ "id", "label", "text" }] }
 *
 * Same rules as the website (scam.js).
 */
'use strict';

const scam = require('../scam.js');
const { cors, send, fail, readJson } = require('./_lib/http.js');
const MAX = 4000;

module.exports = async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method === 'GET') {
    return send(res, 200, { name: 'Unbait scam check', usage: 'POST { "message": "..." }', verdicts: ['scam', 'unsure', 'spam', 'ok'], docs: 'https://www.unbait.xyz/docs' });
  }
  if (req.method !== 'POST') return fail(res, 405, 'method_not_allowed', 'Use POST');
  let body;
  try { body = await readJson(req); } catch (e) { return fail(res, 400, e.code || 'bad_json', 'Send a JSON body'); }
  const message = body && body.message;
  if (typeof message !== 'string' || !message.trim()) return fail(res, 422, 'invalid_message', 'message must be a non-empty string');
  if (message.length > MAX) return fail(res, 422, 'too_long', `message is longer than ${MAX} characters`);
  const { verdict, reasons } = scam.check(message);
  return send(res, 200, { verdict, reasons });
};
