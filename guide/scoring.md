# How scoring works

The whole engine is in [`pg-core.js`](../pg-core.js). This page explains the choices in it.

## Matching

The message is lowercased and curly apostrophes become straight ones. A word from a list matches anywhere in the text, so `charge` also matches inside `charged`. That is useful for word endings and harmful for short words: `how` matches inside `show`.

There are two ways to ask for whole words:

```js
decide(message, fields, { wholeWords: true });   // every word in every list
{ v: 'low', k: '=how, no rush' }                 // only "how"
```

## Negation

A match is ignored when one of these comes up to four words before it, in the same clause:

`not` `no` `never` `without` `nor` `neither` `don't` `didn't` `doesn't` `isn't` `wasn't` `aren't` `haven't`

A clause ends at `.` `!` `?` `;` `,` `:` or the word `but`.

| Message | Refund request? | Why |
|---|---|---|
| I do not want a refund | `false`, 0.89 | `refund` follows `not` |
| This is not urgent, but I want a refund | `true`, 0.84 | The clause changed before `refund` |

`can't` and `cannot` are not in the list. "I can't log in" describes a problem, it does not deny one.

Turn it off with `{ negation: false }`.

## Fields with several answers

```text
share    = matches for the winner / all matches
strength = 1 − e^(−0.9 × matches for the winner)
score    = min(0.97, 0.35 + 0.62 × share × strength)
```

- **More matches** raise the score, but each one adds less than the last.
- **Mixed matches** lower it. "Invoice crash" has one match for billing and one for support, and scores 0.53.
- **No matches** gives the first answer in the list with a score of 0.40. That is meant to be sent to review, not used.

The score never reaches 1. Matching words is not proof.

## True or false fields

| Found | Answer | Score |
|---|---|---|
| `n` matches | `true` | `min(0.97, 0.72 + 0.12 × n)` |
| Only `n` negated matches | `false` | `min(0.95, 0.84 + 0.05 × n)` |
| Nothing | `false` | 0.80 |

With the default bar of 0.80, "nothing found" is marked `auto`. If missing a `true` would be expensive, set the bar for that field above 0.80 so those messages go to a person.

## Choosing a bar

1. Collect a few dozen real messages and write down the right answers.
2. Run them as a batch and export the CSV.
3. For each field, find the lowest score where the answers are still good enough for you.
4. Use that as the bar for that field.
