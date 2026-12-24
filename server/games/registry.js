'use strict';
// Jogos disponíveis. O contrato de um módulo de jogo está descrito em tapple/index.js.
const tapple = require('./tapple');

const games = new Map([[tapple.id, tapple]]);

module.exports = { games, defaultGame: tapple };
