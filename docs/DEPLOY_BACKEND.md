# Deploy the backend

The GitHub Pages site is static. It cannot host the FastAPI process; deploy the `backend/` folder as a separate web service. The included Dockerfile is intended to be used with `backend` as the build context.

## Container smoke test

From the repository root:

```bash
docker build -t silver-moon-dragoness-api ./backend
docker run --rm -p 8000:8000 silver-moon-dragoness-api
```

Open `http://localhost:8000/health`. With no provider variables, the API intentionally reports `provider=mock` and `ai_ready=false`.

## Deploy on a container host

Create a web service from this repository and set the Docker build context / root directory to `backend` (Dockerfile: `Dockerfile`). The host must provide a public HTTPS URL and pass its assigned port in `PORT` (default 8000).

Set these environment variables in the host's private dashboard, not in Git:

- `AI_PROVIDER=mock` initially, or `openai-compatible` after choosing a provider.
- `AI_BASE_URL`, `AI_API_KEY`, and `AI_MODEL` only after you have credentials.
- `CORS_ORIGINS=https://najianing-a11y.github.io` plus any additional exact trusted origins, comma-separated. Avoid `*` for a public API.

The API's CORS default allows local Vite development only. Add the exact deployed frontend origin in `CORS_ORIGINS` for production. CORS is a browser policy, not authentication or abuse protection; a public model-backed endpoint should also have rate limiting, usage caps, and preferably user authentication before broad release.

## Guided free setup: Render + DeepSeek

This repository includes a Render Blueprint at `render.yaml` so the backend can be created without writing deployment commands.

1. Create a DeepSeek platform account and generate an API key: https://platform.deepseek.com/
2. Open the Render dashboard and choose **New → Blueprint**. Connect the GitHub account that owns this repository, then select `najianing-a11y/silver-moon-dragoness`.
3. Render reads `render.yaml`. When prompted for `AI_API_KEY`, paste the DeepSeek key into Render's secret field. Do not put it in GitHub, this chat, or any `VITE_*` variable.
4. Create the service and wait for its deploy to finish. Copy the service's HTTPS origin, for example `https://silver-moon-dragoness-api.onrender.com`.
5. In the GitHub repository, open **Settings → Secrets and variables → Actions → Variables** and create a repository variable named `VITE_API_BASE_URL` with that HTTPS origin (no trailing slash). This URL is public; it is not a secret.
6. Open **Actions → Deploy mobile preview → Run workflow** on the `main` branch. After the Pages deployment succeeds, refresh the website. The status should change to **真实 AI 已连接** if the backend health endpoint confirms the provider is configured.

The blueprint uses DeepSeek's OpenAI-compatible API with `deepseek-flash`. Important: DeepSeek API access is pay-as-you-go; creating an API key is free, but API calls are not permanently free and generally require a funded account balance. Check the official pricing page before use: https://api-docs.deepseek.com/quick_start/pricing/.

Render's Free web services sleep after 15 minutes without inbound traffic and can take about a minute to wake. Render also describes Free instances as suitable for hobby projects and testing, not production. This is expected; the first chat after inactivity may be slow.

The backend includes a basic in-memory per-client limit of 20 chat requests/minute. It is a guardrail for a single hobby instance, not strong authentication or distributed abuse prevention; it resets on restart and must be replaced with a shared limiter plus user authentication before public sharing. Keep the DeepSeek key private and monitor its usage dashboard.

## Connect the frontend

Set the frontend build variable `VITE_API_BASE_URL` to the backend's public HTTPS origin (no trailing slash), then rebuild and redeploy the static site. This variable is public and must never contain a provider key. The health indicator should say “真实 AI 已连接” only when the backend reports `ai_ready=true`.

## Provider configuration

The adapter expects an OpenAI-compatible `/chat/completions` endpoint. Keep the provider key in the backend secret manager. Verify the provider's current model ID, regional access, free quota, retention policy, and terms before use. The app does not include provider credentials and this deployment guide does not imply that a real model has been configured.

## Operational checklist

- Use HTTPS for the backend and frontend.
- Keep `AI_API_KEY` in host secrets; rotate it if it is exposed.
- Set only trusted exact origins in `CORS_ORIGINS`.
- Monitor provider spend and set a hard usage limit where possible.
- Review logs before enabling verbose request logging; never log API keys or full private conversations by default.
- Add authentication and server-side rate limiting before sharing a model-backed endpoint publicly.

## OpenAI-compatible provider examples

The existing adapter can connect to services that expose the standard `/chat/completions` route. DeepSeek is the preselected provider. The following alternative is optional; check your account dashboard for current model availability and limits before configuring anything.

### OpenRouter free models

- `AI_BASE_URL=https://openrouter.ai/api/v1`
- `AI_MODEL=openrouter/free` (dynamic free-model routing) or a currently listed model ID ending in `:free`
- `AI_API_KEY` is the key created in your OpenRouter account.

OpenRouter currently documents 50 free-model requests per day and 20 per minute; failed attempts count toward the daily cap. Its free model list and availability can change. Do not add credits or enable paid fallback if the goal is a strict zero-cost setup.

### DeepSeek API

- `AI_BASE_URL=https://api.deepseek.com`
- `AI_MODEL=deepseek-flash`
- `AI_API_KEY` is the secret generated in the DeepSeek platform.

DeepSeek's API is billed per token; it is not the same as the free DeepSeek chat website/app. Check the official rate card and balance before sending requests: https://api-docs.deepseek.com/quick_start/pricing/.

### Privacy note

Do not send highly sensitive personal information to any free-tier model provider. Review its data-use and retention terms first. For example, Google's Gemini API pricing page states that free-tier content may be used to improve Google products, while paid-tier content is not. This project does not automatically choose a provider or enable paid billing.
