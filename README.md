# Silver Moon Dragoness AI

An open-source, mobile-first AI companion featuring **Yinyue (Silver Moon Dragoness)** — a silver dragoness character with a consistent personality and an extensible conversation system.

> **Current status: 0.7.0. The app includes local memories, mood and conversation-style controls, searchable and editable memories, backup/restore, chat search, and cancellable requests.** The app now includes a server-side OpenAI-compatible model adapter. It remains in Mock mode until an operator configures provider credentials on the backend.

## Current features

- Responsive React + TypeScript chat interface.
- FastAPI backend with health and chat endpoints.
- Local Mock provider — no API key or paid service required.
- Optional OpenAI-compatible chat-completions provider, configured server-side.
- Consistent Silver Moon Dragoness system persona.
- Conversation history and explicitly saved memories can be sent to the model as context.\n- User-managed memories (add, save from a message, search, edit, remove individually or clear all; up to 30 locally).\n- Character mood and conversation-style selectors; style preference is sent to a configured model backend.\n- JSON backup/restore, local chat search, cancellable requests, and relationship progress.
- Backend API tests and GitHub Actions CI workflow.

## Memory and backup\n\nThe browser preview stores chat history, selected mood, and memories locally on the current device. You can add memories manually, save a message as a memory, remove memories, clear the chat, and export a JSON backup. Local browser storage is not encrypted or synced. If a real backend is configured, the explicitly saved memories and recent chat context are sent to that backend and selected model provider. See [docs/MEMORY_AND_PRIVACY.md](docs/MEMORY_AND_PRIVACY.md).\n\n## One-click backend deployment (free-tier prototype)

The repository includes a Render Blueprint (`render.yaml`) preconfigured for the OpenRouter free-model router. Follow [the backend deployment guide](docs/DEPLOY_BACKEND.md) to create the service, add the API key as a Render secret, and set the public backend URL as the GitHub Actions variable `VITE_API_BASE_URL`. The API key must never be placed in this repository or in a frontend environment variable.

## Configure a real model (optional)

The mobile GitHub Pages preview intentionally remains in demo mode. A static website must never contain a private model API key.

For a real AI connection, run the backend on a trusted server and configure these environment variables there:

- `AI_PROVIDER=openai-compatible`
- `AI_BASE_URL=https://your-provider.example/v1` (the API root, not the chat-completions endpoint)
- `AI_API_KEY=your-secret-key`
- `AI_MODEL=the-model-id`

The adapter calls `{AI_BASE_URL}/chat/completions`. Keep the key in the backend environment or secret manager; never put it in `frontend/.env`, a `VITE_*` variable, or a public GitHub repository. Set `AI_PROVIDER=mock` to use the no-key demo. Provider pricing, free quotas, model IDs, data handling, and regional availability vary; check the provider's current terms before use.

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
python -m pytest -q
```

## Project structure

```text
frontend/
  src/                 React application and styles
backend/
  app/                 FastAPI application and model adapter
  tests/               API tests
docs/                  Architecture, character, and roadmap
.github/workflows/     Continuous integration
```

## Roadmap

1. **Foundation:** responsive UI, API, Mock provider, CI.
2. **Real AI chat (in progress):** provider-neutral server adapter and server-side credentials; streaming remains future work.
3. **Personality and memory:** configurable character profile and user-controlled persistent memory.
4. **Interaction:** moods, relationship state, expressions, outfits, and scenes.
5. **Voice:** optional speech-to-text and text-to-speech.
6. **Release:** security review, backup, and documentation.

See [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and [docs/DEPLOY_BACKEND.md](docs/DEPLOY_BACKEND.md).

## Security and privacy

- Never commit API keys, tokens, passwords, private conversation exports, or personal data.
- Keep all model-provider credentials on the backend.
- The public GitHub Pages preview uses simulated replies and does not call a private model API.
- Long-term memory must be inspectable, editable, exportable, and deletable by the user.
- Review third-party provider pricing, limits, and data-retention policies before use.

## License

MIT. See [LICENSE](LICENSE).

This is an independent open-source project and is not affiliated with any model provider.


### Backup restore

The preview supports restoring exported JSON backups. It validates file size, structure, message roles and content lengths, and memory limits before asking for confirmation. Invalid files do not replace current local data.


## Companion features

The preview includes a character archive, optional once-per-day check-in, a simple interaction progress score, quick conversation starters, and local chat search. The progress score is transparent and capped; it does not decay or penalize missed days. Character details and progress are local UI features and do not make demo replies more intelligent.

The JSON backup includes chat, memories, mood, progress score, and the latest check-in date. Restore validates the backup and asks before replacing local data.


### Connection status

The status indicator distinguishes the local simulated preview, a connected mock backend, a configured OpenAI-compatible model backend, and an unavailable backend. A healthy /health response alone does not mean a real model is configured: the API reports ai_ready separately. The browser also applies a 60-second timeout to chat requests.

Character details are maintained in frontend/src/data/character.ts so the profile can be reused consistently by future UI and prompt-building work.


## Version 0.7.0

This iteration improves Chinese-aware memory relevance ranking, adds local memory search and clear-all controls, validates the 240-character memory limit consistently, and documents free OpenAI-compatible provider options.
