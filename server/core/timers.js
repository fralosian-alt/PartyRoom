'use strict';
// Cada sala tem um único temporizador de partida: agendar outro cancela o anterior.
function setTimer(room, ms, fn) {
  clearTimeout(room.timer);
  room.timer = setTimeout(fn, ms);
}

function clearTimer(room) {
  clearTimeout(room.timer);
  room.timer = null;
}

module.exports = { setTimer, clearTimer };
