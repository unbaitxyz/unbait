# API reference

Base URL: `https://www.unbait.xyz`. Locally, `npm start` serves the same API at `http://localhost:3000`.

No key is needed. Send and receive JSON. A `GET` to `/api/decide` or `/api/check` returns a short usage note.

## POST /api/decide

| Field | Type | Meaning |
|---|---|---|
| `input` | string | One message, up to 4,000 characters |
| `inputs` | string[] | Or a batch of up to 200 messages |
| `template` | string | `support` (default), `payments`, `moderation` or `leads` |
| `fields` | object[] | Your own fields instead of a template |
| `threshold` | number or object | `0.8` by default, or per field: `{"urgency": 0.5, "*": 0.8}` |
| `options` | object | `{"negation": true, "wholeWords": false}` |

For one message, `decision` holds a `value`, `confidence`, `threshold`, `route` and `why` for each field. The top-level `route` is `auto` only when every field is.

For a batch, the reply has `count`, `fully_auto`, `need_review` and a `results` list in the same order.

With your own fields:

```bash
curl https://www.unbait.xyz/api/decide \
  -H "Content-Type: application/json" \
  -d '{
    "input": "The parcel arrived but the lamp is damaged.",
    "fields": [
      { "name": "topic", "type": "enum", "options": [
        { "v": "delivery", "k": "parcel, courier, tracking" },
        { "v": "product", "k": "broken, damaged, scratched" }
      ] }
    ]
  }'
```

### Rules for fields

- 1 to 12 fields, each `boolean` or `enum`
- Names start with a letter and use `a-z`, `0-9` and `_`, up to 40 characters
- A `boolean` has one option, the words for true
- An `enum` has 2 to 8 options
- Every option needs a value and at least one word

If something is wrong, `details` lists every problem at once.

## POST /api/check

```bash
curl https://www.unbait.xyz/api/check \
  -H "Content-Type: application/json" \
  -d '{"message": "Send me your seed phrase"}'
```

```json
{
  "verdict": "scam",
  "reasons": [
    { "id": "keys", "label": "Asks for your seed phrase or private key", "text": "Send me your seed phrase" }
  ]
}
```

`verdict` is `scam`, `unsure`, `spam` or `ok`. `text` is the part of the message that matched.

## GET /api/templates

Returns every template with its name, fields and example messages.

## Errors

```json
{ "error": { "code": "unknown_template", "message": "template must be one of: support, payments, moderation, leads." } }
```

| Status | Code | When |
|---|---|---|
| 400 | `bad_json`, `bad_body` | The body is not a JSON object |
| 400 | `missing_input` | Neither `input` nor `inputs` was sent |
| 400 | `bad_inputs`, `too_many_inputs`, `input_too_long` | The batch or a message breaks a limit |
| 400 | `unknown_template`, `bad_fields`, `invalid_fields` | The template or your fields are not valid |
| 400 | `bad_threshold`, `bad_options` | A setting has the wrong type or range |
| 405 | `method_not_allowed` | Use `POST` |
| 413 | `too_large` | The body is over 512 KB |
| 422 | `invalid_message`, `too_long` | `/api/check` got no message, or one over 4,000 characters |
