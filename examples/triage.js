// Sort support messages: act on the sure answers, queue the rest.
//   node examples/triage.js
'use strict';

const { PRESETS, decide, route } = require('../pg-core.js');

const inbox = [
  'I was charged twice for my November invoice, please refund one of them.',
  'The app crashes every time I upload a photo.',
  'Hey, quick question about how your product works?',
];

for (const message of inbox) {
  const answer = route(decide(message, PRESETS.support.fields), 0.8);
  const { value, confidence } = answer.team;
  console.log(answer.team.route === 'auto' ? `assign to ${value}` : 'needs a person', confidence, '|', message);
}
