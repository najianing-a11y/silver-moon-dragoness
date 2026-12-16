# Memory, Mood and Privacy

## Current 0.3.0 behavior

- Chat history, saved memories and selected character mood are stored in the browser's localStorage on the current device.
- The user can explicitly save a message as a memory, add a memory manually, remove individual memories, clear chat history, and export a JSON backup.
- Up to 30 memories are stored locally. At most 12 memories are sent with a chat request to a configured backend.
- The selected character mood is a roleplay presentation setting. It is not a diagnosis or an inference about the user's emotional state.
- The static GitHub Pages demo uses scripted replies. It does not call a model provider.

## Privacy boundaries

Local browser storage is not encrypted and is not synchronized across devices. Anyone with access to the same browser profile may be able to inspect it. Do not save passwords, payment details, government identifiers, or other highly sensitive information as character memories.

When a real backend is configured, the explicitly saved memories and recent conversation context are sent to that backend and onward to the selected model provider. Review the provider's data handling terms before enabling it. The user should be able to remove local memories at any time.

## Backup

Use **导出备份** to download a JSON file containing the current conversation, saved memories, selected mood, and export timestamp. Keep the backup somewhere private. Import is intentionally not enabled yet to avoid silently overwriting existing data.
