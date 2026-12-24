# Mena Meso — Project Knowledge

## Product rules

Mena Meso is a multi-player water-pouring game. A match has five 30-second rounds. Each player starts every round with a one-litre bottle and pours water into a cup. The player with more water in their cup wins the round. The player with the most round wins after five rounds wins the match. the water in the bottle does not refill. if some quantity is used in one round that amount is gone for the entire game and resets in new game

Mena Meso is a multiplayer water-pouring game for multiple players in one room. The room supports a server-configured maximum number of players. A match has five 30-second rounds. Each player starts the match with a one-litre bottle, and the remaining bottle amount carries across rounds. Water does not refill during a match; discarded water is returned to that player's bottle, while water confirmed into the cup is committed and is no longer available. A new match resets every player's bottle to one litre.

The local player manages only their own bottle and cup while pouring. They can use **Discard** to return the water currently in their cup to their bottle before confirming. On **Confirm**, the player waits until every active player in the room confirms or the round is resolved. Once all players confirm, show every player's cup and the round ranking/result. After round five, sort all players by round wins to determine the match ranking/winner.

The player with the most water in their cup wins the round. Round ties should be supported and ranked consistently. The match winner is the player with the most round wins after five rounds; ties require a documented tie-breaker (for example, equal round wins share the result or use a configured final tie-break rule).

The backend should track the room, active players, and each player's match and round state. It should not rely on a player's browser to calculate bottle remaining, cup amount, round winner, or match ranking.

## Current technical state

- React + TypeScript + Vite.
- Tailwind v4 utilities are used inline for active homepage styles.
- Three.js provides the homepage bottle/cup/ocean scene.
- `src/pages/Game.tsx` is the target for the match UI.
- `src/pages/Home.tsx` routes Play Now to `/play`.
- The repository currently has no realtime backend, WebSocket server, or third-party realtime provider.

## Multiplayer constraint

Creating a room code in the browser alone cannot make players on separate devices join a shared game. Real multiplayer requires an authoritative backend/realtime provider to store rooms and synchronize every game event. The frontend can provide the room modal and state-machine UI now, but actions must later be sent to and validated by the backend.

## Expected realtime event model

`room:create`, `room:join`, `room:player-ready`, `round:water-changed`, `round:discard`, `round:confirm`, `round:resolved`, `match:resolved`, `room:disconnect`.

The server should own room capacity, time, bottle/cup state, confirmations, round result calculation, round wins, and final match ranking.
