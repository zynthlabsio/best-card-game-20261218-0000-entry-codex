// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between
// four screens: title, play, win and loss (plus paused).
//
// ?seed=N fixes the deal. ?shot=title|play|win|loss (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot. window.__game exposes the live state for playtests.
import { BEST_KEY, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createGame, endTurn, finalScore, playCard, EVENT_BLOCK, EVENT_COIN, EVENT_DRAW, EVENT_HIT, EVENT_LOSS, EVENT_PLAY, EVENT_TURN, EVENT_WIN } from './entities.js';
import { ACTION_CONFIRM, ACTION_END_TURN, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, endTurnRect, handLayout, SCREEN_LOSS, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, seed);
  const state = scene.state;
  // A staged scene replays many turns at once, so keep only the freshest few
  // floating texts and stagger their ages — otherwise the whole simulation's
  // worth of hits piles up in one frozen frame.
  const kept = state.floats.slice(-3);
  kept.forEach((f, i) => { f.age = (kept.length - 1 - i) * 0.5; });
  state.floats = kept;
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best, { x: -1, y: -1 }, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let state = createGame(seed);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  window.__game = {
    get screen() { return screen; },
    get state() { return state; },
    snapshot() {
      return {
        screen,
        turn: state.turn,
        rival: state.rival.name,
        rivalIndex: state.rivalIndex,
        hp: state.player.hp,
        enemyHp: state.enemy.hp,
        energy: state.energy,
        gold: state.gold,
        hand: [...state.hand],
        handSize: state.hand.length,
        deck: state.drawPile.length,
        discard: state.discardPile.length,
        score: finalScore(state),
        over: state.over,
        log: [...state.log],
      };
    },
  };

  function announce(message) {
    status.textContent = message;
  }

  function soundFor(events) {
    if (events & EVENT_WIN) audio.win();
    else if (events & EVENT_LOSS) audio.lose();
    else if (events & EVENT_COIN) audio.coin();
    else if (events & EVENT_HIT) audio.hit();
    else if (events & EVENT_BLOCK) audio.block();
    else if (events & EVENT_DRAW) audio.draw();
    else if (events & EVENT_PLAY) audio.play();
    else if (events & EVENT_TURN) audio.turn();
  }

  function startGame() {
    audio.unlock();
    state = createGame(Math.floor(Math.random() * 4294967296));
    screen = SCREEN_PLAY;
    announce('Playing. Beat three rivals to win the Pact.');
  }

  function finish(result) {
    screen = result === 'win' ? SCREEN_WIN : SCREEN_LOSS;
    const score = finalScore(state);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(result === 'win' ? `You won the Pact! Final score ${score}.` : `You fell to ${state.rival.name}. Score ${score}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_WIN || screen === SCREEN_LOSS)) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & (ACTION_END_TURN | ACTION_CONFIRM) && screen === SCREEN_PLAY) {
      const events = endTurn(state);
      soundFor(events);
      if (state.over) finish(state.over);
    }
    if (screen === SCREEN_PLAY) {
      for (const index of input.takePlayed()) {
        const events = playCard(state, index);
        if (events) {
          soundFor(events);
          if (state.over) finish(state.over);
        }
      }
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE) { startGame(); return; }
    if (screen === SCREEN_WIN || screen === SCREEN_LOSS) { startGame(); return; }
    if (screen !== SCREEN_PLAY) return;
    const b = endTurnRect();
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      const events = endTurn(state);
      soundFor(events);
      if (state.over) finish(state.over);
      return;
    }
    const layout = handLayout(state.hand);
    for (const r of layout) {
      if (click.x >= r.x && click.x <= r.x + r.w && click.y >= r.y - 18 && click.y <= r.y + r.h) {
        const events = playCard(state, r.index);
        if (events) {
          soundFor(events);
          if (state.over) finish(state.over);
        }
        return;
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    // Age floating combat text and decay the screen shake.
    for (const f of state.floats) f.age += dt;
    state.floats = state.floats.filter((f) => f.age < 1.4);
    state.shake = Math.max(0, state.shake - dt * 26);
    renderer.draw(state, screen, best, input.mouse, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberfall Pact. Press Enter or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
