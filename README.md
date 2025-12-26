# CleanSummary (Cloudflare Worker)

A tiny API that turns messy or simple text into a clean, 1–2 sentence summary.

## API

- Method: POST
- Path: /summarize
- Request JSON:
  {
  "text": "Hello"
  }
- Response JSON:
  {
  "summary": "\"Hello\" is a word commonly used to start a conversation."
  }

## Run locally

```bash
npm install
npm run dev
```

Then call it:

```bash
curl -s -X POST "http://localhost:8787/summarize" \
  -H "Content-Type: application/json" \
  -d '{"text":"Hello"}' | jq
```

## Tests

```bash
npm test
```

## Deploy

```bash
npm run deploy
```

## Notes

- AI: Uses Sodeom API when enabled via env var `SODEOM_USE="true"`. If unavailable, falls back to Cloudflare Workers AI (binding `AI`), then to a simple rule-based summarizer.
- Input should be short (1–3 paragraphs). The worker validates empty and overly long inputs.

### Enable Sodeom AI

Edit `wrangler.jsonc`:

```jsonc
{
	"vars": { "SODEOM_USE": "true" }
}
```

No API key required for the demo endpoint:

```bash
curl "https://sodeom.com/ai?query=hi"
```
