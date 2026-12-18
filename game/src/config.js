// Emberfall Pact — constants: table size, houses, the 12 cards, the 3 rivals.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const STEP = 1 / 60;
export const BEST_KEY = 'emberfall-pact-best';
export const PLAYER_MAX_HP = 30;
export const HAND_SIZE = 5;
export const ENERGY_PER_TURN = 3;

// The four houses: colour, glyph drawn on the card, and a short line.
export const HOUSES = {
  ember: { name: 'Ember', color: '#e8542f', dark: '#8f2f16', light: '#ffb199', glyph: 'flame' },
  frost: { name: 'Frost', color: '#3fa7d6', dark: '#1d5a7a', light: '#bfe6f7', glyph: 'flake' },
  thorn: { name: 'Thorn', color: '#5da24a', dark: '#2f5a26', light: '#c4e8b4', glyph: 'thorn' },
  gale: { name: 'Gale', color: '#d9a441', dark: '#7a5a17', light: '#f7e3ac', glyph: 'gale' },
};

// One card: id, house, cost, and its effect in plain numbers.
// effect: { dmg, block, draw, heal, burn, energy, hits } — hits repeats dmg.
export const CARDS = {
  ember_strike:  { name: 'Ember Strike',  house: 'ember', cost: 1, effect: { dmg: 5 }, text: 'Deal 5 damage.' },
  cinder_guard:  { name: 'Cinder Guard',  house: 'ember', cost: 1, effect: { block: 7 }, text: 'Gain 7 block.' },
  frostbind:     { name: 'Frostbind',     house: 'frost', cost: 2, effect: { dmg: 3, weaken: 3 }, text: 'Deal 3. Weaken: the rival\'s next hit deals 3 less.' },
  thorn_volley:  { name: 'Thorn Volley',  house: 'thorn', cost: 2, effect: { dmg: 2, hits: 3 }, text: 'Deal 2 damage, three times.' },
  gale_draw:     { name: 'Gale Draw',     house: 'gale',  cost: 1, effect: { draw: 2 }, text: 'Draw 2 cards.' },
  ember_surge:   { name: 'Ember Surge',   house: 'ember', cost: 2, effect: { dmg: 4, burn: 2 }, text: 'Deal 4. Apply 2 burn.' },
  frost_wall:    { name: 'Frost Wall',    house: 'frost', cost: 1, effect: { block: 5, draw: 1 }, text: 'Gain 5 block. Draw 1 card.' },
  thorn_trap:    { name: 'Thorn Trap',    house: 'thorn', cost: 1, effect: { dmg: 3, block: 2 }, text: 'Deal 3. Gain 2 block.' },
  gale_slash:    { name: 'Gale Slash',    house: 'gale',  cost: 2, effect: { dmg: 7 }, text: 'Deal 7 damage.' },
  kindling:      { name: 'Kindling',      house: 'ember', cost: 0, effect: { energy: 1, burn: 1 }, text: 'Gain 1 energy. Apply 1 burn.' },
  frost_nova:    { name: 'Frost Nova',    house: 'frost', cost: 3, effect: { dmg: 8, block: 4 }, text: 'Deal 8. Gain 4 block.' },
  thornbloom:    { name: 'Thornbloom',    house: 'thorn', cost: 3, effect: { dmg: 6, heal: 4 }, text: 'Deal 6. Heal 4.' },
};

// The starting deck: two copies of each card (24 cards).
export const STARTER_DECK = Object.keys(CARDS).flatMap((id) => [id, id]);

// The three rivals of the Pact, in order. aiCards: the rival's own little deck.
export const RIVALS = [
  { name: 'Ashen Squire', title: 'First Rival of the Pact', hp: 20, gold: 20, plays: 1,
    deck: ['ember_strike', 'ember_strike', 'cinder_guard', 'thorn_trap', 'gale_slash'],
    line: 'A squire of cinders, all swagger and no shield.' },
  { name: 'Cinder Knight', title: 'Second Rival of the Pact', hp: 26, gold: 30, plays: 2,
    deck: ['ember_strike', 'gale_slash', 'cinder_guard', 'ember_surge', 'thorn_volley', 'frostbind'],
    line: 'A knight in soot-black plate. It hits twice a turn.' },
  { name: 'The Ashen Queen', title: 'Final Rival of the Pact', hp: 34, gold: 50, plays: 2,
    deck: ['ember_surge', 'frost_nova', 'gale_slash', 'thorn_volley', 'cinder_guard', 'ember_strike', 'frostbind'],
    line: 'The Queen of the burnt court. Burn her before she burns you.' },
];

// Card geometry on the table.
export const CARD_W = 148;
export const CARD_H = 208;
export const HAND_Y = 556;
export const ENEMY_HAND_Y = 92;
