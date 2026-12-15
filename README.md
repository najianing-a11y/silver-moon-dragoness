# Silver Moon Dragoness AI

An open-source, mobile-first AI companion featuring **Yinyue (Silver Moon Dragoness)** — a silver dragoness character with a consistent personality and an extensible conversation system.

> **Current status: 0.1.0 foundation.** The first runnable frontend and backend are in place. Conversation replies currently come from a local Mock provider; real model integration, persistent memory, and voice are future milestones.

## Current features

- Responsive React + TypeScript chat interface.
- FastAPI backend with health and chat endpoints.
- Local Mock AI replies — no API key or paid service required.
- Basic character introduction and mood-aware sample responses.
- Backend API tests and GitHub Actions CI workflow.

## Quick start

Requirements: Node.js 22+ (or a recent LTS), npm, Python 3.11+.

### 1. Start the backend

```bash
cd backend
python -m venv .venv
```

Activate the environment:

- Windows PowerShell: `.venv\\Scripts\\Activate.ps1`
- macOS/Linux: `source .venv/bin/activate`

Then install and run:

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The API health endpoint is available at http://127.0.0.1:8000/health and interactive API docs at http://127.0.0.1:8000/docs.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

The frontend expects the API at `http://127.0.0.1:8000` by default. To change it, create `frontend/.env.local` and set `VITE_API_BASE_URL`. Only public configuration belongs in frontend environment variables; never put provider secrets there.

### 3. Run backend tests

From the `backend` directory with the virtual environment active:

```bash
pytest -q
```

## Project structure

```text
frontend/
  src/                 React application and styles
backend/
  app/                 FastAPI application
  tests/               API tests
docs/                  Architecture, character, and roadmap
.github/workflows/     Continuous integration
```

## Roadmap

1. **Foundation (current):** runnable UI, API, Mock provider, CI.
2. **Real AI chat:** provider-neutral adapter, server-side credentials, streaming.
3. **Personality and memory:** configurable character profile and user-controlled memory.
4. **Interaction:** moods, relationship state, expressions, outfits, and scenes.
5. **Voice:** optional speech-to-text and text-to-speech.
6. **Release:** security review, deployment, backup, and documentation.

See [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Security and privacy

- Never commit API keys, tokens, passwords, private conversation exports, or personal data.
- Keep all model-provider credentials on the backend.
- Long-term memory must be inspectable, editable, exportable, and deletable by the user.
- Review third-party provider pricing, limits, and data-retention policies before use.

## License

MIT. See [LICENSE](LICENSE).

This is an independent open-source project and is not affiliated with any model provider.
