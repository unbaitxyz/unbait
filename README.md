<p align="center">
  <a href="https://unbait.xyz"><img src="guide/images/banner.png" alt="Unbait. Answers that show how sure they are." width="100%"></a>
</p>

<p align="center">
  <a href="https://unbait.xyz">Website</a> ·
  <a href="https://unbait.xyz/playground">Playground</a> ·
  <a href="https://unbait.xyz/scam-check">Scam Check</a> ·
  <a href="https://unbait.xyz/docs">Docs</a> ·
  <a href="https://x.com/unbaithq">X</a>
</p>

<p align="center">
  <img alt="Engine 1.5.0" src="https://img.shields.io/badge/engine-1.5.0-fb581c?style=flat-square&labelColor=121414">
  <img alt="Node 18 or newer" src="https://img.shields.io/badge/node-18%2B-fb581c?style=flat-square&labelColor=121414">
  <img alt="No dependencies" src="https://img.shields.io/badge/dependencies-0-fb581c?style=flat-square&labelColor=121414">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-fb581c?style=flat-square&labelColor=121414">
</p>

# Unbait

Unbait reads a message, fills in the fields you ask for, and scores every answer from 0 to 1. Answers above your bar are marked `auto`. The rest are marked `review`, so a person can look at them.

```js
const { PRESETS, decide, route } = require('./pg-core.js');

const message = 'I was charged twice for my November invoice, please refund one of them.';
const answer = route(decide(message, PRESETS.support.fields), 0.8);

answer.team;     // { value: 'billing', confidence: 0.95, threshold: 0.8, route: 'auto' }
answer.urgency;  // { value: 'high',    confidence: 0.53, threshold: 0.8, route: 'review' }
```

It works from word lists and a scoring formula, not a machine learning model. The same message always gets the same answer, and every answer names the words behind it. The cost is that it misses meaning a person would catch. [Where it fails](#where-it-fails) shows how.

![The home page](guide/images/home.png)

## Contents

- [What is in here](#what-is-in-here)
- [Quick start](#quick-start)
- [How a message is decided](#how-a-message-is-decided)
- [Templates](#templates)
- [Your own fields](#your-own-fields)
- [Thresholds](#thresholds)
- [Batches and CSV](#batches-and-csv)
- [Scam Check](#scam-check)
- [HTTP API](#http-api)
- [MCP server](#mcp-server)
- [Where it fails](#where-it-fails)
- [Privacy](#privacy)
- [Project layout](#project-layout)
- [Tests](#tests)
- [Deploying](#deploying)
- [$UNBAIT](#unbait-token)
- [Security, contributions and license](#security-contributions-and-license)

## What is in here

| Part | What it does | Where |
|---|---|---|
| **Engine** | Decides fields, scores them, handles batches and CSV | [`pg-core.js`](pg-core.js) |
| **Scam Check** | Finds what a message is trying to get you to do | [`scam.js`](scam.js) |
| **API** | Both of the above over HTTP, with no key | [`api/`](api) |
| **MCP server** | Both of the above as tools for AI agents | [`api/mcp.js`](api/mcp.js) |
| **Website** | Playground, Scam Check and docs, with no build step | `*.html` |

The website, the API and the MCP server all load the same two files, so they cannot disagree with each other.

## Quick start

You need Node 18 or newer. There is nothing to install.

```bash
git clone https://github.com/unbaitxyz/unbait.git
cd unbait
npm start
```

Open `http://localhost:3000`. The site and the API both run from there.

Then try the examples:

```bash
node examples/triage.js          # act on sure answers, queue the rest
node examples/custom-fields.js   # describe your own fields
node examples/batch-csv.js       # CSV in, CSV out
python examples/api.py           # call the API (needs npm start)
```

`triage.js` prints this:

```text
assign to billing 0.95 | I was charged twice for my November invoice, please refund one of them.
assign to support 0.87 | The app crashes every time I upload a photo.
needs a person 0.4 | Hey, quick question about how your product works?
```

In a browser, load the file and use `window.Unbait`:

```html
<script src="pg-core.js"></script>
<script>
  const result = Unbait.decide('Can we book a demo?', Unbait.PRESETS.leads.fields);
</script>
```

## How a message is decided

```mermaid
flowchart LR
    A[Message] --> B[Find the words<br>listed for each answer]
    B --> C[Drop words that<br>follow a negation]
    C --> D[Pick an answer<br>and score it]
    D --> E{At or above<br>the bar?}
    E -- yes --> F[auto]
    E -- no --> G[review]
```

**1. Find words.** Each possible answer has a list of words and phrases. `invoice` and `refund` point to billing, `crash` and `login` point to support.

**2. Drop negated words.** A word does not count when `not`, `never`, `without` or a similar word comes up to four words before it in the same clause. "I do not want a refund" is not a refund request. `can't` is left out on purpose, because "can't log in" describes a problem.

**3. Score.** A field with several answers uses the share of matches that point to the winner, and how many there are:

```text
score = min(0.97, 0.35 + 0.62 × share × (1 − e^(−0.9 × matches)))
```

| Matches, all for one answer | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Score | 0.40 | 0.72 | 0.87 | 0.93 | 0.95 | 0.96 |

A true or false field is simpler:

| What was found | Answer | Score |
|---|---|---|
| Nothing | `false` | 0.80 |
| One match | `true` | 0.84 |
| Two matches | `true` | 0.96 |
| One negated match | `false` | 0.89 |

**4. Route.** The score is compared with your bar, and the field becomes `auto` or `review`.

> [!NOTE]
> The score counts evidence. It is not a measured probability, so 0.90 does not mean "right nine times out of ten".

More detail, including whole-word matching, is in [guide/scoring.md](guide/scoring.md).

## Templates

Four sets of fields come built in.

| Template | Field | Answers |
|---|---|---|
| `support` | `team` | `billing`, `support`, `sales` |
| | `urgency` | `high`, `medium`, `low` |
| | `is_refund_request` | `true`, `false` |
| `payments` | `risk` | `high`, `low` |
| | `action` | `hold`, `approve` |
| | `is_dispute` | `true`, `false` |
| `moderation` | `spam` | `true`, `false` |
| | `scam_risk` | `high`, `low` |
| | `tone` | `positive`, `negative`, `neutral` |
| `leads` | `intent` | `buying`, `exploring` |
| | `company_size` | `enterprise`, `team`, `individual` |
| | `timeline` | `now`, `this_quarter`, `no_rush` |
| | `wants_demo` | `true`, `false` |

![Six messages and their answers](guide/images/examples.png)

## Your own fields

A field is `boolean` or `enum`. Each option has a value (`v`) and its words (`k`).

```js
const fields = [
  { name: 'topic', type: 'enum', options: [
    { v: 'delivery', k: 'parcel, courier, tracking, delivered, arrived, shipping' },
    { v: 'product', k: 'broken, scratched, wrong size, missing part, damaged' },
  ] },
  { name: 'wants_replacement', type: 'boolean', options: [
    { v: 'true', k: 'replacement, replace, send another, new one' },
  ] },
];
```

The words can be in any language that separates words with spaces. The built-in negation words are English.

Limits in the API: 12 fields, 8 options per field, and names made of `a-z`, `0-9` and `_`. The [playground](https://unbait.xyz/playground) has an editor, so you can work out the words there before you write any code.

![The playground](guide/images/playground.png)

## Thresholds

Use one bar for everything:

```js
route(result, 0.8);
```

Or a bar per field, with `*` as the default for the rest:

```js
route(result, { urgency: 0.5, '*': 0.8 });
```

Set a high bar where a wrong answer costs money, and a low one where it only costs a click.

## Batches and CSV

```js
const { PRESETS, fromCSV, decideBatch, toCSV } = require('./pg-core.js');

const { messages } = fromCSV(csvText);
const batch = decideBatch(messages, PRESETS.support.fields, 0.8);

batch.fullyAuto;    // messages where every field passed its bar
batch.needReview;   // the others
toCSV(batch, PRESETS.support.fields, 0.8);
```

`fromCSV` finds a column called `message`, `text`, `body` or similar, and falls back to the first one. `toCSV` escapes cells that a spreadsheet would otherwise run as a formula. A batch holds up to 200 messages.

## Scam Check

Scam Check looks at what a message asks you to do. Fifteen rules each add points. Three points or more is `scam`, two is `unsure`.

| Points | What the rule looks for |
|---|---|
| **3** | Asks for a seed phrase or private key |
| **3** | Asks for a login or verification code |
| **3** | Promises to send back more than you pay |
| **3** | Wants a payment before you can withdraw |
| **2** | Says something is wrong with your wallet or account |
| **2** | Pushes you to connect or "validate" your wallet |
| **2** | Offers free tokens or a prize to claim |
| **2** | Offers to recover lost or stolen crypto |
| **2** | Promises guaranteed profit |
| **1** | Claims to be an admin or support |
| **1** | Moves you to a private chat |
| **1** | Puts you under time pressure |
| **1** | Wants you to download or install something |
| **1** | Unexpected job or test offer |
| **1** | Uses a shortened link that hides where it goes |

Warnings and ordinary questions are left alone:

| Message | Verdict |
|---|---|
| Send me your seed phrase | `scam` |
| Never share your seed phrase with anyone | `ok` |
| What is a private key? | `ok` |
| Click for a limited giveaway | `spam` |

```js
const { check } = require('./scam.js');

check('Send me your seed phrase').verdict;   // 'scam'
```

> [!WARNING]
> `ok` means no known pattern was found. It does not mean the message is safe. Never share a seed phrase, a private key or a login code with anyone.

![Scam Check](guide/images/scam-check.png)

## HTTP API

No key and no account. CORS is open, so it works from a browser.

| Method | Path | What it does |
|---|---|---|
| `POST` | `/api/decide` | Decide one message, or a batch |
| `POST` | `/api/check` | Check a message for scams |
| `GET` | `/api/templates` | List the templates and their fields |
| `POST` | `/api/mcp` | The MCP server |

```bash
curl https://unbait.xyz/api/decide \
  -H "Content-Type: application/json" \
  -d '{
    "input": "I was charged twice, please refund one of them.",
    "template": "support",
    "threshold": { "urgency": 0.5, "*": 0.8 }
  }'
```

```json
{
  "engine": "unbait-engine-1.5.0",
  "template": "support",
  "threshold": { "urgency": 0.5, "*": 0.8 },
  "options": { "negation": true, "wholeWords": false },
  "route": "auto",
  "decision": {
    "team": {
      "value": "billing", "confidence": 0.93, "threshold": 0.8, "route": "auto",
      "why": "matched: charge, charged, refund"
    },
    "urgency": {
      "value": "high", "confidence": 0.53, "threshold": 0.5, "route": "auto",
      "why": "matched: twice"
    },
    "is_refund_request": {
      "value": true, "confidence": 0.96, "threshold": 0.8, "route": "auto",
      "why": "matched: refund, charged twice"
    }
  }
}
```

The full reference, with every field and error code, is in [guide/api.md](guide/api.md).

## MCP server

AI agents can use Unbait as a tool through the [Model Context Protocol](https://modelcontextprotocol.io).

| Tool | Arguments | Use it to |
|---|---|---|
| `scam_check` | `message` | Check a DM or email before acting on it |
| `decide` | `input`, `template`, `threshold` | Label a message and see which answers need a person |

In Claude Code:

```bash
claude mcp add --transport http unbait https://unbait.xyz/api/mcp
```

In a client that uses a JSON config:

```json
{
  "mcpServers": {
    "unbait": { "type": "http", "url": "https://unbait.xyz/api/mcp" }
  }
}
```

The server keeps no session. It speaks Streamable HTTP and returns plain JSON.

## Where it fails

These answers are wrong, and all of them pass the default bar of 0.80.

| Message | Answer | Score | What went wrong |
|---|---|---|---|
| We tried your demo last year and will never buy it | wants a demo | 0.84 | It saw "demo" and had no idea it was last year |
| Refund policy looks fine to me, thanks | wants a refund | 0.84 | One matching word was enough |
| My wallet was drained after I clicked a claim link, help | is spam | 0.96 | "Click" and "claim" are spam words, but this is a victim |

A bar of 0.90 stops the first two and not the third. If a wrong answer would cost you money or a customer, keep a person on that field whatever the score says.

It also does not:

- read sarcasm, or work out who did what to whom
- open links or look up addresses
- understand languages its word lists do not cover

## Privacy

| Where you use it | What happens to the message |
|---|---|
| Playground and Scam Check | Decided in your browser. It is not sent to a server. |
| Share links | The message is inside the link, so anyone with the link can read it. |
| API and MCP server | The server reads it to answer you. The code does not log or store it, and there is no database. |

## Project layout

```text
.
├── pg-core.js            the engine: decide, route, batches, CSV
├── scam.js               the scam rules
├── api/
│   ├── decide.js         POST /api/decide
│   ├── check.js          POST /api/check
│   ├── templates.js      GET  /api/templates
│   ├── mcp.js            POST /api/mcp
│   └── _lib/             field validation and HTTP helpers
├── index.html            home page
├── playground.html       field editor
├── scam-check.html       Scam Check
├── docs.html             documentation
├── changelog.html        changelog
├── site.js               section links and the phone menu
├── examples/             short programs you can run
├── guide/                scoring notes and API reference
├── scripts/dev.js        local server
└── tests/                run with npm test
```

There is no bundler, framework or package to install. Every file is served as it is written.

## Tests

```bash
npm test
```

44 tests cover the scoring, negation, whole-word matching, thresholds, the four templates, CSV and the scam rules. They use Node's own test runner.

## Deploying

The project runs on Vercel as it is: static files at the root and functions in `api/`. Import the repository and deploy. It needs no build command and no environment variables.

Anywhere else, serve the HTML and JavaScript files as static files and run the handlers in `api/` with Node. [`scripts/dev.js`](scripts/dev.js) shows how in under 40 lines.

<h2 id="unbait-token">$UNBAIT</h2>

> [!IMPORTANT]
> **$UNBAIT is live on [Ink](https://x.com/inkonchain).** The only official contract address is `0xf5aAE4b69A62b834ac3aA3CEa831625b0e4f37B8`. It is also on [unbait.xyz](https://unbait.xyz) and [@unbaithq](https://x.com/unbaithq). Treat any other address as fake.

[Hookit](https://www.hookit.fun/token/0xf5aAE4b69A62b834ac3aA3CEa831625b0e4f37B8) · [Explorer](https://explorer.inkonchain.com/token/0xf5aAE4b69A62b834ac3aA3CEa831625b0e4f37B8)

Every trade has a 3% fee, and 2.6% of the trade goes to the creator. You do not need a token to use anything in this repository.

## Security, contributions and license

**Security.** Please do not open a public issue for a vulnerability. [SECURITY.md](SECURITY.md) explains how to report one.

**Contributions.** Bug reports are welcome, and a message that was answered wrongly is the most useful kind. The code is written by the Unbait team, so pull requests are not accepted.

**License.** [MIT](LICENSE).
