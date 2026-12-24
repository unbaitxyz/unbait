// Read messages from CSV, decide all of them, write CSV back.
//   node examples/batch-csv.js
'use strict';

const { PRESETS, fromCSV, decideBatch, toCSV } = require('../pg-core.js');

const input = `id,message
1,"I was charged twice, please refund one."
2,I do not want a refund
3,The app crashes on login and I need a fix today`;

const { messages } = fromCSV(input);
const fields = PRESETS.support.fields;
const batch = decideBatch(messages, fields, 0.8);

console.log(`${batch.fullyAuto} automatic, ${batch.needReview} to review`);
console.log(toCSV(batch, fields, 0.8));
