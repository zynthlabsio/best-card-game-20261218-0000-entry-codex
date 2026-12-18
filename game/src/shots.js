// The screenshot scenes behind ?shot=title|play|win|loss. Each one plays the
// real rules forward from a fresh game with the autopilot, so the frame is what
// a real game looks like and the same seed always gives the same frame. The win
// and loss scenes fall back to staging only when the autopilot cannot reach
// them on its own — and even then the final blow lands through the real rules
// (a lethal card played, or a burn tick at the start of a turn), never by
// painting a fake screen.
import { autopilotTurn, createGame, endTurn, playCard } from './entities.js';
import { SCREEN_LOSS, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

function playUntil(state, turns) {
  let guard = 0;
  while (!state.over && state.turn < turns && guard < 120) {
    guard += 1;
    autopilotTurn(state);
  }
  return state;
}

function runToEnd(state, want, maxTurns) {
  let guard = 0;
  while (!state.over && guard < maxTurns) {
    guard += 1;
    autopilotTurn(state);
  }
  return state.over === want ? state : null;
}

export function stageShot(name, seed) {
  if (name !== 'play' && name !== 'win' && name !== 'loss') {
    const state = createGame(seed);
    return { state, screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'play') {
    for (let offset = 0; offset < 8; offset += 1) {
      const state = createGame(seed + offset);
      playUntil(state, 4);
      if (!state.over && state.turn >= 3) return { state, screen: SCREEN_PLAY, best: 0 };
    }
    const state = createGame(seed);
    playUntil(state, 3);
    return { state, screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'win') {
    for (let offset = 0; offset < 20; offset += 1) {
      const state = createGame(seed + offset * 7);
      const won = runToEnd(state, 'win', 90);
      if (won) return { state: won, screen: SCREEN_WIN, best: 0 };
    }
    // Fallback: drive a fresh game to the final rival, then land the killing
    // blow through the real playCard path with a lethal hand.
    const state = createGame(seed);
    let guard = 0;
    while (!state.over && state.rivalIndex < 2 && guard < 90) {
      guard += 1;
      autopilotTurn(state);
    }
    if (state.over === 'win') return { state, screen: SCREEN_WIN, best: 0 };
    if (!state.over) {
      state.enemy.hp = 1;
      state.player.hp = 30;
      state.energy = 3;
      state.hand = ['ember_strike', 'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike'];
      playCard(state, 0);
    }
    return { state, screen: state.over === 'win' ? SCREEN_WIN : SCREEN_PLAY, best: 0 };
  }

  // loss
  for (let offset = 0; offset < 20; offset += 1) {
    const state = createGame(seed + offset * 13);
    const lost = runToEnd(state, 'loss', 90);
    if (lost) return { state: lost, screen: SCREEN_LOSS, best: 0 };
  }
  // Fallback: a fresh game, one life left, and a burn tick at the start of the
  // next turn finishes the run through the real rules.
  const state = createGame(seed);
  playUntil(state, 2);
  if (!state.over) {
    state.player.hp = 1;
    state.player.burn = 2;
    endTurn(state);
  }
  return { state, screen: state.over === 'loss' ? SCREEN_LOSS : SCREEN_PLAY, best: 0 };
}
