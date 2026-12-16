# Cloudflare Workers backend deployment

The frontend stays on GitHub Pages. The API is a Cloudflare Worker that proxies requests to DeepSeek; the DeepSeek key is stored as a Worker secret and never shipped to the browser.

## Deploy without a bank card (Free plan)

1. Create/sign in to a Cloudflare account: https://dash.cloudflare.com/
2. Open **Workers & Pages** and choose **Create application → Create Worker**. Name it `silver-moon-dragoness-api`.
3. After it is created, open **Edit code** (or use the Git integration/CLI route) and deploy the contents of `cloudflare-worker/src/index.js`; set the Worker configuration to use `cloudflare-worker/wrangler.toml`. The repository includes both files.
4. In the Worker, open **Settings → Variables and Secrets → Add** and create a secret named `DEEPSEEK_API_KEY`; paste the DeepSeek key into the secret value. Never put it in Git, chat, or a frontend variable.
5. Confirm the non-secret variables: `CORS_ORIGINS=https://najianing-a11y.github.io` and `DEEPSEEK_MODEL=deepseek-chat`.
6. Copy the Worker URL, for example `https://silver-moon-dragoness-api.<your-subdomain>.workers.dev`.
7. In GitHub repository **Settings → Secrets and variables → Actions → Variables**, create/update `VITE_API_BASE_URL` with the Worker URL (no trailing slash). Then run **Actions → Deploy mobile preview → Run workflow** on `main`.

## Verify

Open `<worker-url>/health`. After the secret is saved, the JSON should include `"provider":"deepseek"` and `"ai_ready":true`. Then refresh the GitHub Pages app and send a test message.

## Free-tier notes and security

Cloudflare Workers Free currently includes 100,000 requests/day and a 10 ms CPU-time limit per invocation; network wait time for the DeepSeek fetch does not count as CPU time. Limits can change; check the official pricing and limits pages. DeepSeek API usage is billed separately by token; Cloudflare hosting being free does not make model inference free. Set provider spend/balance controls and monitor usage.

The Worker includes basic per-isolate in-memory throttling (20 requests/minute per IP), which is best-effort only and may reset or differ across isolates. Before public sharing, add stronger authentication and shared abuse controls. CORS only restricts browsers; it is not authentication.

Official references:
- Cloudflare Python Workers: https://developers.cloudflare.com/workers/languages/python/
- Cloudflare Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare secrets: https://developers.cloudflare.com/workers/configuration/secrets/
- DeepSeek pricing: https://api-docs.deepseek.com/quick_start/pricing/
