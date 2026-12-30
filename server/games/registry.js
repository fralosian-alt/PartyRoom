'use strict';
// Jogos disponíveis. O contrato de um módulo de jogo está descrito em tapple/index.js.
const tapple = require('./tapple');
const persona = require('./persona');

const games = new Map([[tapple.id, tapple], [persona.id, persona]]);

module.exports = { games, defaultGame: tapple };
