# Mena Meso — Game TODOs

## Current implementation

- [x] Create a persistent game-development checklist.
- [x] Create project handoff notes in `GAME_KNOWLEDGE.md`.
- [x] Replace the placeholder game screen with the complete five-round experience.
- [x] Add create/join room modal and persistent room-code display.
- [x] Add bottle, cup, pour, discard, confirm, waiting, round-result, and final-result states.
- [x] Add lightweight celebratory and loss feedback.

## Multiplayer integration (requires backend/realtime authority)

- [ ] Add server-side room creation and validation.
- [ ] Sync both players' connection, water amount, confirmation, round scores, and match result.
- [ ] Implement disconnect, reconnect, expiry, and one-player room states.
- [ ] Add server-side validation so clients cannot alter results.

## Quality checks

- [ ] Test two-player round flow end-to-end with a realtime backend.
- [ ] Test narrow mobile layouts and touch press/hold pouring.
- [ ] Add sound effects and mute preference if desired.
