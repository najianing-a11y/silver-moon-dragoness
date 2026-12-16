# Development Plan

The project will be delivered in small, testable milestones. Each milestone should leave the main branch in a coherent state.

## Phase 0 — Foundation

**Scope**
- Establish repository conventions and documentation.
- Add frontend and backend skeletons.
- Add environment configuration examples and secret-safe ignore rules.
- Add formatting, linting, and basic CI.

**Acceptance criteria**
- A new contributor can follow documented setup steps.
- Frontend and backend health checks run locally.
- CI validates formatting and basic tests.
- No credentials or private user data are committed.

## Phase 1 — Basic application shell

**Scope**
- Responsive chat layout with mobile-first navigation.
- Character profile configuration and a browsable character archive.
- Backend health and configuration endpoints.
- Mock model adapter for deterministic development.

**Acceptance criteria**
- The UI works at common mobile and desktop widths.
- The app can send a message to the mock adapter and display a response.
- Errors and loading states are understandable.

## Phase 2 — Real AI conversation

**Scope**
- Provider-neutral chat interface.
- One configurable OpenAI-compatible provider adapter.
- Server-side credential handling.
- Streaming responses, cancellation, timeout, and provider error handling.

**Acceptance criteria**
- No secret key appears in browser bundles or network responses.
- Provider can be changed through server configuration.
- Mock adapter remains available for tests.
- Provider setup clearly explains that free tiers and limits can change.

## Phase 3 — Character and memory (local-first milestone implemented)\n\nImplemented: local chat persistence, explicit user-managed memories with edit/delete, mood selector, JSON export and validated restore, bounded memory context in backend requests, and a shared character profile module. Remaining: authenticated server-side persistence, semantic memory retrieval, and streaming.

**Scope**
- Versioned character profile and prompt builder.
- Conversation persistence.
- Bounded session context.
- User-visible long-term memory with edit/export/delete controls.

**Acceptance criteria**
- Character identity is consistent across sessions.
- Users can inspect and remove saved memories.
- Memory retrieval can be disabled.
- Sensitive data is not automatically promoted to long-term memory.

## Phase 4 — Relationship and daily interactions

**Scope**
- Transparent mood and relationship state.
- Daily greetings and optional lightweight activities.
- Character expressions, scenes, and outfit selection.

**Acceptance criteria**
- State changes follow documented rules and can be reset.
- UI features degrade gracefully when artwork is unavailable.
- No manipulative or coercive engagement mechanics.

## Phase 5 — Voice and immersion

**Scope**
- Optional speech-to-text and text-to-speech adapters.
- Voice settings and playback controls.
- Asset loading and caching strategy.

**Acceptance criteria**
- Voice is opt-in and can be disabled.
- Users are informed when external services process audio.
- Text chat remains fully usable without voice.

## Phase 6 — Release readiness

**Scope**
- Security and privacy review.
- Automated test coverage for critical paths.
- Docker-based deployment guide.
- Backup, export, and recovery documentation.

**Acceptance criteria**
- Clean installation works from documented instructions.
- Secrets are not present in the repository or logs.
- Known limitations and provider costs are documented.
- Release artifacts can be reproduced.

## Working order

Prioritize a reliable text-chat vertical slice before adding complex memory, visual customization, or voice. Keep each feature behind a clear interface so optional services can be omitted without breaking core chat.


## Phase 4 — Character archive and companion interactions (implemented in 0.4.0)

- Read-only character archive with appearance, personality, preferences, and fictional background.
- Optional daily check-in, limited to once per local calendar day.
- A transparent local interaction score: +1 after a successful assistant reply and +2 for a daily check-in, capped at 100.
- Four quick conversation starters and local chat-history search.
- Relationship score and check-in date are included in JSON backup/restore.

The score is a lightweight, user-visible progress indicator, not a measure of affection or obligation. It has no streak penalties, countdowns, or loss mechanics. All values stay in the current browser profile.


## Phase 2 follow-up — Honest model readiness status

- The backend health endpoint now reports whether the configured OpenAI-compatible provider has all required server-side settings.
- The frontend distinguishes a local demo, a connected mock backend, a configured real-model backend, and an unavailable backend. A healthy mock API is never labelled as a real AI connection.
- Chat requests have a 60-second browser-side timeout; provider credentials remain backend-only.


## Version 0.5.0 — Quality and transparency

- Character profile extracted into a reusable TypeScript data module.
- Saved memories can be edited as well as deleted.
- Interaction progress and daily check-in can be reset independently from chat and memories.
- Frontend chat requests time out after 60 seconds.
- Connection status differentiates demo, mock backend, configured real AI, unconfigured backend, and unreachable backend.
- Frontend, backend metadata, and preview UI version labels aligned to 0.5.0.


## Phase 7 — Conversation personalization and deployable API (0.6.0)

Implemented in 0.6.0:
- Five user-controlled conversation tones, persisted locally and included in JSON backup/restore.
- The backend validates tone values and adds corresponding guidance to the system prompt for a configured real model.
- Configurable exact CORS origins through `CORS_ORIGINS`.
- Docker image and deployment guide for hosting the API separately from the static GitHub Pages frontend.

Still required before public real-model launch: select a provider, configure its secret key in the hosting dashboard, set usage limits, and add authentication plus server-side rate limiting. The public static preview remains demo-only until a backend URL is configured.


## Phase 8 — Memory retrieval and provider onboarding (0.7.0)

Implemented:
- Chinese-aware local memory ranking using character bigrams, with recent-memory fallback when no query terms match.
- Search, edit, individual deletion, and confirmed clear-all controls for the local memory list.
- Consistent 240-character memory validation and case-insensitive duplicate prevention.
- Provider setup notes for OpenAI-compatible free-model services.

The ranking is lightweight lexical matching, not embeddings or semantic search. Memories remain on the device until a real backend request explicitly sends selected items as context.
