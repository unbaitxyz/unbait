// Describe your own fields. Each answer lists the words that point to it.
//   node examples/custom-fields.js
'use strict';

const { decide, route } = require('../pg-core.js');

const fields = [
  { name: 'topic', type: 'enum', options: [
    { v: 'delivery', k: 'parcel, courier, tracking, delivered, arrived, shipping' },
    { v: 'product', k: 'broken, scratched, wrong size, missing part, damaged' },
  ] },
  { name: 'wants_replacement', type: 'boolean', options: [
    { v: 'true', k: 'replacement, replace, send another, new one' },
  ] },
];

const result = decide('The parcel arrived but the lamp is damaged and scratched. Can you send another?', fields);

// topic may pass at 0.6, but a replacement costs money, so ask for more there
console.log(route(result, { topic: 0.6, wants_replacement: 0.9 }));
console.log(result.topic.why);
