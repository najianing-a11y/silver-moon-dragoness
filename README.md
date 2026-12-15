# Silver Moon Dragoness AI

An open-source, mobile-first AI companion project featuring **Yinyue (Silver Moon Dragoness)** — a customizable dragoness character with a consistent personality, conversational memory, emotional state, and optional voice interaction.

> Status: early development. The repository currently contains the project foundation and design documents; runtime features are planned and will be implemented incrementally.

## Goals

- Provide a warm, character-driven AI conversation experience.
- Keep the character definition, model provider, memory, and UI as separate components.
- Support hosted OpenAI-compatible APIs and optional local models through provider adapters.
- Make the experience work well on mobile browsers as well as desktop.
- Keep user data and provider credentials private and under the operator's control.

## Planned features

- Streaming AI chat with configurable model providers.
- Character profile and system-prompt management.
- Short-term conversation context and user-controlled long-term memory.
- Relationship and mood state with transparent, adjustable rules.
- Character expressions, outfits, scenes, and daily interactions.
- Optional speech-to-text and text-to-speech integrations.
- Responsive interface, export/import, and self-hosted deployment.

Features above are a roadmap, not a claim that they are already implemented.

## Planned architecture

| Area | Initial direction |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, Pydantic |
| Persistence | SQLite for development; PostgreSQL when needed |
| Memory retrieval | Pluggable retrieval layer; evaluate a vector store only when justified |
| Model access | Provider-neutral adapter interface |
| Deployment | Docker and Docker Compose |

The architecture is intentionally modular. Specific libraries and providers may change as the project is implemented and tested.

## Repository layout

```text
frontend/       Web client
backend/        API and AI application
assets/         Character artwork and other media
docs/           Architecture, character, and development documents
scripts/        Developer utilities
docker/         Container-related configuration
.github/        CI workflows and repository templates
```

Some directories will be added when their first working implementation is introduced.

## Getting started

This repository is in its documentation and foundation stage. There is not yet a runnable application.

Planned local prerequisites:

- Node.js LTS and npm
- Python 3.11+
- Git
- Docker (optional, for containerized development)

Implementation-specific setup instructions will be added alongside the frontend and backend applications.

## Configuration and security

1. Never commit API keys, access tokens, passwords, private conversation exports, or personal data.
2. Copy `.env.example` to a local `.env` when runtime configuration is introduced.
3. Keep provider credentials on the backend. Do not expose secret keys in browser code or `VITE_*` variables.
4. Use least-privilege credentials and rotate any key that may have been exposed.
5. Review third-party model and voice provider retention policies before sending private content.

## Development roadmap

See [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md) for milestones and acceptance criteria.

## Project documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Character design](docs/CHARACTER_DESIGN.md)
- [Development plan](docs/DEVELOPMENT_PLAN.md)
- [Contributing](CONTRIBUTING.md)
- [License](LICENSE)

## Contributing

Contributions, bug reports, and thoughtful feature proposals are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

---

**Silver Moon Dragoness AI** is an independent open-source project and is not affiliated with or endorsed by any model provider.
