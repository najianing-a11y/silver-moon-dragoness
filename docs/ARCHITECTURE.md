# Architecture

## Status

This document describes the intended initial architecture. It is a design baseline, not a claim that the application has been implemented.

## High-level components

```text
Browser / Mobile Web
        |
        v
React + TypeScript UI
        |
        v
FastAPI application
  |       |        |
  |       |        +--> Character / relationship services
  |       +-----------> Memory service
  +-------------------> Model provider adapter
        |
        v
Persistence (SQLite initially; PostgreSQL later)
```

## Frontend

The frontend owns presentation and interaction:

- Chat interface, streaming display, conversation navigation.
- Character settings and visual state.
- User-facing memory controls and data export/import.
- Relationship indicators and optional daily interaction surfaces.
- Responsive layouts and accessibility.

The browser must not receive provider secrets. Public frontend configuration may contain only non-secret values such as the API base URL.

## Backend

The backend is the trust boundary and owns:

- Authentication/session strategy when introduced.
- Conversation orchestration and prompt assembly.
- Provider selection, request validation, timeout and error handling.
- Memory extraction, retrieval, editing, and deletion.
- Character state transitions and persistence.
- Rate limits, logging hygiene, and API validation.

Suggested package boundaries:

- `api/`: HTTP routes and schemas.
- `ai/`: provider interface, adapters, orchestration.
- `personality/`: character profile and prompt construction.
- `memory/`: memory lifecycle and retrieval.
- `relationship/`: mood and relationship state.
- `database/`: models, migrations, repositories.
- `voice/`: optional speech integrations.

## Model provider interface

Define a small interface around capabilities such as chat completion and streaming. Provider-specific request formats, model names, and errors stay inside adapters. The application should support a mock provider for tests and local UI development.

No provider is assumed to be permanently free or unlimited. Provider availability, pricing, rate limits, and terms must be checked before recommending a deployment configuration.

## Memory and privacy

Use separate concepts for:

- Conversation history: messages needed to display and continue a chat.
- Session context: a bounded recent-message window sent to a model.
- Long-term memory: user-approved or user-visible facts/preferences selected for future recall.

Long-term memory must have controls to inspect, correct, export, and delete entries. Avoid storing sensitive information by default. Define retention and deletion behavior before enabling cloud persistence.

## Persistence

Start with SQLite for a simple single-user development setup. Keep database access behind repositories and migrations so PostgreSQL can be introduced without rewriting application logic.

## Operational safeguards

- Keep credentials in server-side environment variables or a secrets manager.
- Redact secrets and private prompt content from logs.
- Set request timeouts and payload limits.
- Apply rate limits before public deployment.
- Pin and review dependencies.
- Do not expose debug endpoints in production.
