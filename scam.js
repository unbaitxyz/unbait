/*
 * Unbait scam rules.
 *
 * Looks for what a scam message asks you to do, not for single words. Each rule
 * adds points; 3 or more is "scam", 2 is "unsure". Rules are skipped when the
 * sentence warns people ("never share your seed phrase") or is an ordinary
 * question ("what is a private key?").
 *
 * Runs in the browser (window.UnbaitScam) and in Node. No network, no storage.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.UnbaitScam = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const COIN = '(?:eth|btc|bitcoin|ethereum|sol|bnb|usdt|usdc|xrp|crypto|coins?|tokens?|nfts?)';
  const SECRET = '(?:(?:seed|recovery|secret|mnemonic|backup)[ -]?(?:phrases?|words?|keys?)|private keys?|(?:12|24)[ -]words?(?: phrase)?)';
  const R = (s) => new RegExp(s, 'i');

  const RULES = [
    { id: 'keys', points: 3, label: 'Asks for your seed phrase or private key',
      re: R(`\\b(?:send|share|give|enter|provide|type|submit|confirm|dm|tell|import|paste|input|upload|verify|validate|need|what(?:'s| is))\\b[^.!?]{0,45}?\\b(?:your |the |ur )?(?<!\\bmy )${SECRET}`) },
    { id: 'code', points: 3, label: 'Asks for a login or verification code',
      re: R('\\b(?:send|share|give|tell|forward|read)\\b[^.!?]{0,30}\\b(?:verification|login|otp|2fa|one[- ]time|security|sms|confirmation)\\s?(?:code|password|pin)?\\b') },
    { id: 'double', points: 3, label: 'Promises to send back more than you pay',
      re: R(`\\b(?:send|deposit|transfer)\\b[^.!?]{0,30}?(?:\\d[\\d.,]*\\s?)?${COIN}\\b[^!?]{0,45}\\b(?:get|receive|send you|return)\\b[^!?]{0,30}\\b(?:back|doubled?|twice|2x|x2)\\b|\\b(?:double|triple|10x) your (?:${COIN}|money|investment|deposit)`) },
    { id: 'fee', points: 3, label: 'Wants a payment before you can withdraw',
      re: R('\\b(?:pay|send|deposit)\\b[^.!?]{0,30}\\b(?:gas|fee|tax|deposit)\\b[^.!?]{0,40}\\b(?:withdraw|release|unlock|claim|receive)|\\b(?:withdraw|release|unlock)\\b[^.!?]{0,40}\\bpay\\b[^.!?]{0,20}\\b(?:gas|fee|tax)') },
    { id: 'threat', points: 2, label: 'Says something is wrong with your wallet or account',
      re: R('\\b(?:your|ur) (?:\\w+ )?(?:wallet|account|funds?|assets?|tokens?)\\b[^.!?]{0,25}\\b(?:locked|suspended|compromised|flagged|frozen|restricted|blocked|at risk|deactivated|limited|hacked)\\b') },
    { id: 'wallet', points: 2, label: 'Pushes you to connect or "validate" your wallet',
      re: R('\\b(?:connect|validate|sync|synchroni[sz]e|verify|rectify|restore|unlock|migrate) (?:your |ur )?wallets?\\b') },
    { id: 'claim', points: 2, label: 'Offers free tokens or a prize to claim',
      re: R(`\\b(?:claim|won|winner|selected|eligible|congrat\\w*)\\b(?! my)[^.!?]{0,50}\\b(?:airdrop|rewards?|prize|bonus|giveaway|${COIN.slice(3, -1)})\\b|\\b(?:airdrop|rewards?|giveaway)\\b[^.!?]{0,40}\\b(?:claim|click)\\b(?! my)|\\bfree (?:airdrop|${COIN.slice(3, -1)})\\b|\\bgiving away\\b[^.!?]{0,30}\\b${COIN}\\b`) },
    { id: 'recovery', points: 2, label: 'Offers to recover lost or stolen crypto',
      re: R('\\brecover\\w*\\b[^.!?]{0,20}\\byour (?:lost|stolen|scammed)|\\brecovery (?:expert|agent|specialist|service|team)\\b|\\b(?:helped me|he|she|they) (?:recover|get back)\\w*\\b[^.!?]{0,30}\\b(?:lost|stolen|scammed)') },
    { id: 'profit', points: 2, label: 'Promises guaranteed profit',
      re: R('\\bguarantee\\w*\\b[^.!?]{0,25}\\b(?:profits?|returns?|roi|income|gains?)\\b|\\b\\d{2,}% (?:daily |weekly |guaranteed )?(?:profits?|returns?|roi)\\b|\\b(?:profits?|returns?|earn)\\b[^.!?]{0,30}\\b(?:daily|per day|every day|in 24 hours)\\b|\\brisk[- ]free\\b[^.!?]{0,20}\\b(?:profits?|trading|returns?)') },
    { id: 'staff', points: 1, label: 'Claims to be an admin or support',
      re: R("\\b(?:i'?m|i am|this is|we are|we're|hello|hi|hey)\\b[^.!?]{0,30}\\b(?:admin|support|moderator|customer service|help ?desk)\\b|\\b(?:official|live) support\\b") },
    { id: 'dm', points: 1, label: 'Moves you to a private chat',
      re: R('\\b(?:dm|pm|message|text|contact|inbox|write)\\b (?:to )?(?:me|us|my|our|him|her|@\\w+)\\b|\\bon whats ?app\\b') },
    { id: 'rush', points: 1, label: 'Puts you under time pressure',
      re: R("\\b(?:within|in the next) \\d+ (?:hours?|minutes?|hrs?|mins?)\\b|\\b(?:immediately|urgent|act now|act fast|last chance|hurry|expires?)\\b|\\blimited (?:spots?|time|slots?)\\b|\\bor (?:you will )?lose your\\b") },
    { id: 'download', points: 1, label: 'Wants you to download or install something',
      re: R('\\b(?:download|install)\\b[^.!?]{0,30}\\b(?:app|file|software|client|game|update|tool)\\b') },
    { id: 'offer', points: 1, label: 'Unexpected job or test offer',
      re: R("\\b(?:we are|we're|now) hiring\\b|\\bjob offer\\b|\\b(?:test|try|play) our (?:new )?(?:game|app|beta)\\b") },
    { id: 'link', points: 1, label: 'Uses a shortened link that hides where it goes',
      re: /\b(?:bit\.ly|tinyurl\.com|cutt\.ly|is\.gd|rb\.gy|shorturl\.at|t\.ly)\/\S+/i },
  ];

  // "never share ...", "do not connect ...", "admins will not DM you", "that is a scam"
  const WARNS = /\b(?:never|don'?t|do not|won'?t|will not|no one should|nobody|avoid|beware|careful|warning)\b/i;
  const REPORTS = /\b(?:is|was|it'?s|are|looks like|probably) (?:a |an |all )?(?:scam|scams|scammers?|fake|phishing)\b/i;
  const QUESTION = /^\s*(?:how|what|is|are|can i|can you explain|where|why|when|did|does|has|should i|who)\b.*\?\s*$/i;

  const PROMO = /\b(?:dm me|free|airdrop|limited|giveaway|click|reward|claim|promo|bonus)\b/gi;

  // "I will never scam you, just send me your key": the second half is judged on its own
  function sentences(t) {
    const parts = t.match(/[^.!?\n]+(?:\.(?=\S)[^.!?\n]+)*[.!?]*/g) || [t];
    return parts.flatMap((p) => p.split(/, (?=(?:just|but|so|now|please|simply)\b)/i));
  }

  function clean(text) {
    return String(text).slice(0, 4000).replace(/[\u200b-\u200f\u2060\ufeff]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[ \t]+/g, ' ');
  }

  /* Text with warnings and ordinary questions taken out. */
  function claims(text) {
    return sentences(text).filter((s) => {
      if (REPORTS.test(s)) return false;
      if (QUESTION.test(s) && !/\byour\b/i.test(s)) return false;
      const w = WARNS.exec(s);
      // a warning word only counts when it comes before the thing it warns about
      return !(w && !RULES.some((r) => { const m = r.re.exec(s); return m && m.index < w.index; }));
    }).join(' ');
  }

  function check(text) {
    const t = claims(clean(text));
    const hits = [];
    for (const r of RULES) {
      const m = r.re.exec(t);
      if (m) hits.push({ id: r.id, label: r.label, points: r.points, text: m[0].trim().slice(0, 80) });
    }
    hits.sort((a, b) => b.points - a.points);
    const points = hits.reduce((n, h) => n + h.points, 0);
    const out = (verdict, list) => ({ verdict, points, reasons: list.map(({ id, label, text }) => ({ id, label, text })), words: list.map((h) => h.text) });
    if (points >= 3) return out('scam', hits);
    if (points === 2) return out('unsure', hits);
    const words = [...new Set((t.match(PROMO) || []).map((w) => w.toLowerCase()))];
    if (words.length > 1) return { verdict: 'spam', points, reasons: [{ id: 'spam', label: 'Uses promo wording typical of spam', text: words.join(', ') }], words };
    return { verdict: 'ok', points, reasons: [], words: [] };
  }

  return { check, RULES };
});
