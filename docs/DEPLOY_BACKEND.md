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
