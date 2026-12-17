# Mena Meso — Project Knowledge

## Product rules

Mena Meso is a two-player water-pouring game. A match has five 30-second rounds. Each player starts every round with a one-litre bottle and pours water into a cup. The player with more water in their cup wins the round. The player with the most round wins after five rounds wins the match.

The local player sees only their own bottle and cup while pouring. They can use **Discard** to return water to the bottle. On **Confirm**, they wait for the other player. Once both confirm, show the opponent cup and a win/loss result. After round five, show the overall winner/loser state.

## Current technical state

- React + TypeScript + Vite.
- Tailwind v4 utilities are used inline for active homepage styles.
- Three.js provides the homepage bottle/cup/ocean scene.
- `src/pages/Game.tsx` is the target for the match UI.
- `src/pages/Home.tsx` routes Play Now to `/play`.
- The repository currently has no API, database, WebSocket server, or third-party realtime provider.

## Multiplayer constraint

Creating a room code in the browser alone cannot make players on separate devices join a shared game. Real multiplayer requires an authoritative backend/realtime provider to store rooms and synchronize every game event. The frontend can safely provide the room modal and state-machine UI now; wire actions to a service later.

## Expected realtime event model

`room:create`, `room:join`, `room:player-ready`, `round:water-changed`, `round:confirm`, `round:resolved`, `match:resolved`, `room:disconnect`.

The server should own time, round result calculation, and final match calculation.
