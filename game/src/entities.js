// Emberfall Pact — the duel itself: deck, hands, card effects, the rival AI,
// burn and weaken, and the three-rival campaign. No drawing here; render.js
// paints whatever this state holds. Everything random comes from the seeded RNG,
// so one seed always deals the same game.
import { CARDS, ENERGY_PER_TURN, HAND_SIZE, PLAYER_MAX_HP, RIVALS, STARTER_DECK } from './config.js';
import { createRandom, shuffle } from './random.js';

export const EVENT_PLAY = 1;
export const EVENT_HIT = 2;
export const EVENT_BLOCK = 4;
export const EVENT_DRAW = 8;
export const EVENT_WIN = 16;
export const EVENT_LOSS = 32;
export const EVENT_TURN = 64;
export const EVENT_COIN = 128;

function freshSide(hp) {
  return { hp, maxHp: hp, block: 0, burn: 0 };
}

export function createGame(seed) {
  const rng = createRandom(seed);
  const state = {
    seed,
    rng,
    turn: 0,
    rivalIndex: 0,
    rival: RIVALS[0],
    player: freshSide(PLAYER_MAX_HP),
    enemy: freshSide(RIVALS[0].hp),
    enemyWeaken: 0,
    energy: ENERGY_PER_TURN,
    gold: 0,
    deck: [],
    drawPile: [],
    discardPile: [],
    hand: [],
    enemyHand: [],
    enemyDeck: [],
    played: [], // { cardId, by, label } — the last few cards, shown centre-table
    log: [],
    floats: [], // { x, y, text, color, age } — floating combat text
    stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, turns: 0, rivalsBeaten: 0 },
    over: null, // null | 'win' | 'loss'
    intent: '',
    shake: 0,
  };
  startPact(state);
  return state;
}

function log(state, msg) {
  state.log.unshift(msg);
  if (state.log.length > 5) state.log.pop();
}

function floatText(state, x, y, text, color) {
  // Stack simultaneous floats at the same anchor so they never print over each other.
  const recent = state.floats.filter((f) => f.bx === x && f.by === y && f.age < 0.8).length;
  state.floats.push({ x, y: y - recent * 30, bx: x, by: y, text, color, age: 0 });
  if (state.floats.length > 14) state.floats.shift();
}

export function startPact(state) {
  state.turn = 0;
  state.gold = 0;
  state.rivalIndex = 0;
  state.stats = { cardsPlayed: 0, damageDealt: 0, damageTaken: 0, turns: 0, rivalsBeaten: 0 };
  state.over = null;
  state.player = freshSide(PLAYER_MAX_HP);
  state.deck = shuffle(state.rng, [...STARTER_DECK]);
  state.discardPile = [];
  state.played = [];
  state.log = ['The Pact begins. Three rivals stand between you and the Ember Crown.'];
  startDuel(state, 0);
}

function startDuel(state, index) {
  state.rivalIndex = index;
  state.rival = RIVALS[index];
  state.enemy = freshSide(state.rival.hp);
  state.enemyWeaken = 0;
  state.player.block = 0;
  state.enemy.block = 0;
  state.enemyDeck = shuffle(state.rng, [...state.rival.deck, ...state.rival.deck]);
  state.enemyHand = state.enemyDeck.splice(0, 3);
  state.drawPile = [...state.deck];
  state.hand = [];
  state.energy = ENERGY_PER_TURN;
  log(state, `${state.rival.name} steps to the table — ${state.rival.line}`);
  startPlayerTurn(state);
}

/** Burn ticks at the start of your turn; it pierces block, then halves. */
function burnTick(state, side) {
  const s = side === 'player' ? state.player : state.enemy;
  if (s.burn <= 0) return 0;
  const dmg = s.burn;
  s.hp = Math.max(0, s.hp - dmg);
  floatText(state, side === 'player' ? 300 : 980, side === 'player' ? 470 : 230, `-${dmg} burn`, '#ff9a3c');
  s.burn = Math.floor(s.burn / 2);
  return dmg;
}

function drawCards(state, n) {
  let drawn = 0;
  for (let i = 0; i < n; i += 1) {
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = shuffle(state.rng, [...state.discardPile]);
      state.discardPile = [];
      log(state, 'Your discard pile is shuffled back into your deck.');
    }
    state.hand.push(state.drawPile.pop());
    drawn += 1;
  }
  return drawn;
}

function computeIntent(state) {
  const pick = pickEnemyCard(state, state.enemyHand, true);
  if (!pick) { state.intent = 'The rival holds its cards close.'; return; }
  const card = CARDS[pick];
  const eff = card.effect;
  if (eff.dmg) state.intent = `Rival plots: ${card.name} (${eff.dmg * (eff.hits ?? 1)} damage)`;
  else if (eff.block) state.intent = `Rival plots: ${card.name} (guard)`;
  else state.intent = `Rival plots: ${card.name}`;
}

/** Start of the player's turn: block resets, burn ticks, draw to five, energy refills. */
function startPlayerTurn(state) {
  state.turn += 1;
  state.stats.turns += 1;
  state.player.block = 0;
  state.energy = ENERGY_PER_TURN;
  const burned = burnTick(state, 'player');
  if (state.player.hp <= 0) { endPact(state, 'loss'); return; }
  if (burned) log(state, `Burn sears you for ${burned}.`);
  drawCards(state, HAND_SIZE - state.hand.length);
  computeIntent(state);
}

/** Block absorbs damage first; the rest hits life. Returns life damage dealt. */
function dealDamage(state, side, amount) {
  const s = side === 'player' ? state.player : state.enemy;
  let rest = amount;
  if (s.block > 0) {
    const absorbed = Math.min(s.block, rest);
    s.block -= absorbed;
    rest -= absorbed;
  }
  if (rest > 0) {
    s.hp = Math.max(0, s.hp - rest);
    if (side === 'player') state.stats.damageTaken += rest;
    else state.stats.damageDealt += rest;
  }
  return rest;
}

function applyEffect(state, by, cardId) {
  const card = CARDS[cardId];
  const eff = card.effect;
  const foe = by === 'player' ? 'enemy' : 'player';
  const foeSide = by === 'player' ? state.enemy : state.player;
  const ownSide = by === 'player' ? state.player : state.enemy;
  let events = 0;
  const hits = eff.hits ?? 1;
  for (let h = 0; h < hits; h += 1) {
    if (eff.dmg) {
      let dmg = eff.dmg;
      if (by === 'enemy' && state.enemyWeaken > 0) {
        dmg = Math.max(0, dmg - state.enemyWeaken);
        state.enemyWeaken = 0;
      }
      const dealt = dealDamage(state, foe, dmg);
      const fx = foe === 'enemy' ? 980 : 300;
      const fy = foe === 'enemy' ? 230 : 470;
      floatText(state, fx, fy, dealt > 0 ? `-${dealt}` : 'Blocked', dealt > 0 ? '#ff5d5d' : '#9fc3ff');
      if (dealt > 0) state.shake = Math.max(state.shake, dmg >= 7 ? 7 : 4);
      events |= EVENT_HIT;
    }
  }
  if (eff.block) {
    ownSide.block += eff.block;
    floatText(state, by === 'player' ? 300 : 980, by === 'player' ? 470 : 230, `+${eff.block} block`, '#9fc3ff');
    events |= EVENT_BLOCK;
  }
  if (eff.draw && by === 'player') {
    drawCards(state, eff.draw);
    events |= EVENT_DRAW;
  }
  if (eff.heal && by === 'player') {
    ownSide.hp = Math.min(ownSide.maxHp, ownSide.hp + eff.heal);
    floatText(state, 300, 470, `+${eff.heal} HP`, '#7be495');
  }
  if (eff.burn) {
    foeSide.burn += eff.burn;
    floatText(state, foe === 'enemy' ? 980 : 300, foe === 'enemy' ? 230 : 470, `burn ${foeSide.burn}`, '#ff9a3c');
  }
  if (eff.weaken && by === 'player') state.enemyWeaken = Math.max(state.enemyWeaken, eff.weaken);
  if (eff.energy && by === 'player') state.energy += eff.energy;
  return events;
}

/** Play the card at `handIndex` from the player's hand. Returns event bits. */
export function playCard(state, handIndex) {
  if (state.over) return 0;
  if (handIndex < 0 || handIndex >= state.hand.length) return 0;
  const cardId = state.hand[handIndex];
  const card = CARDS[cardId];
  if (state.energy < card.cost) return 0;
  state.energy -= card.cost;
  state.hand.splice(handIndex, 1);
  state.discardPile.push(cardId);
  state.stats.cardsPlayed += 1;
  state.played.unshift({ cardId, by: 'player', label: card.name });
  if (state.played.length > 4) state.played.pop();
  log(state, `You play ${card.name}.`);
  let events = EVENT_PLAY | applyEffect(state, 'player', cardId);
  events |= checkDuelEnd(state);
  if (!state.over) computeIntent(state);
  return events;
}

function endPact(state, result) {
  state.over = result;
}

/** After any damage: a rival at 0 HP pays gold and the next rival steps up; the Queen's fall wins the Pact. */
function checkDuelEnd(state) {
  if (state.enemy.hp <= 0) {
    const gold = state.rival.gold;
    state.gold += gold;
    state.stats.rivalsBeaten += 1;
    state.played.unshift({ cardId: null, by: 'player', label: `${state.rival.name} falls! +${gold} gold` });
    log(state, `${state.rival.name} falls! You take ${gold} gold.`);
    if (state.rivalIndex + 1 >= RIVALS.length) {
      endPact(state, 'win');
      return EVENT_WIN | EVENT_COIN;
    }
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 10);
    log(state, 'You catch your breath and recover 10 HP.');
    startDuel(state, state.rivalIndex + 1);
    return EVENT_WIN | EVENT_COIN;
  }
  if (state.player.hp <= 0) {
    endPact(state, 'loss');
    return EVENT_LOSS;
  }
  return 0;
}

/** The rival's pick: most damage first, guard when hurt, burn when it can. `peek` does not remove the card. */
function pickEnemyCard(state, hand, peek = false) {
  if (hand.length === 0) return null;
  const scored = hand.map((id) => {
    const eff = CARDS[id].effect;
    let score = (eff.dmg ?? 0) * (eff.hits ?? 1) + (eff.burn ?? 0) * 2;
    if (eff.block && state.enemy.hp < state.enemy.maxHp * 0.5) score += 6;
    if (eff.dmg && state.player.block > 0) score -= 1;
    return { id, score };
  });
  scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return scored[0].id;
}

/** End the player's turn: the rival acts, then a new turn begins. */
export function endTurn(state) {
  if (state.over) return 0;
  let events = EVENT_TURN;
  // The rival's turn: burn ticks, then it plays up to `plays` cards.
  state.enemy.block = 0;
  const burned = burnTick(state, 'enemy');
  if (burned) log(state, `Burn sears ${state.rival.name} for ${burned}.`);
  events |= checkDuelEnd(state);
  if (state.over) return events;
  for (let n = 0; n < state.rival.plays; n += 1) {
    if (state.enemyHand.length === 0) break;
    const cardId = pickEnemyCard(state, state.enemyHand);
    const idx = state.enemyHand.indexOf(cardId);
    state.enemyHand.splice(idx, 1);
    state.played.unshift({ cardId, by: 'enemy', label: CARDS[cardId].name });
    if (state.played.length > 4) state.played.pop();
    log(state, `${state.rival.name} plays ${CARDS[cardId].name}.`);
    events |= applyEffect(state, 'enemy', cardId);
    events |= checkDuelEnd(state);
    if (state.over) return events;
  }
  // The rival draws back up to three cards.
  while (state.enemyHand.length < 3 && state.enemyDeck.length > 0) {
    state.enemyHand.push(state.enemyDeck.pop());
  }
  if (state.enemyDeck.length === 0) {
    state.enemyDeck = shuffle(state.rng, [...state.rival.deck, ...state.rival.deck]);
  }
  startPlayerTurn(state);
  return events;
}

/** Final score: gold plus twice your remaining life. */
export function finalScore(state) {
  return state.gold + state.player.hp * 2 + state.stats.rivalsBeaten * 25;
}

/**
 * A simple autopilot that plays the real rules: guard when hurt, otherwise the
 * biggest damage it can afford, draw when the hand is thin, then end the turn.
 * Used by the screenshot scenes and by headless playtests.
 */
export function autopilotTurn(state) {
  let guard = 0;
  while (guard < 40 && !state.over) {
    guard += 1;
    let best = -1;
    let bestScore = -1;
    for (let i = 0; i < state.hand.length; i += 1) {
      const card = CARDS[state.hand[i]];
      if (card.cost > state.energy) continue;
      const eff = card.effect;
      let score = (eff.dmg ?? 0) * (eff.hits ?? 1) + (eff.burn ?? 0) * 3 + (eff.block ?? 0) * 0.8;
      if (eff.draw) score += state.hand.length <= 2 ? 6 : 1;
      if (eff.heal && state.player.hp > state.player.maxHp - 4) score -= 3;
      if (eff.block && state.player.hp < 12) score += 5;
      if (eff.dmg && eff.dmg >= state.enemy.hp) score += 100; // lethal first
      if (score > bestScore) { bestScore = score; best = i; }
    }
    if (best < 0) break;
    playCard(state, best);
  }
  if (!state.over) endTurn(state);
}
