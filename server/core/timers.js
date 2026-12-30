'use strict';
// Cada sala tem um único temporizador de partida: agendar outro cancela o anterior.
function setTimer(room, ms, fn) {
  clearTimeout(room.timer);
  room.timer = setTimeout(fn, ms);
}

// Temporizadores adicionais, com nome, para jogos com mais de um relógio ao mesmo tempo.
function setNamedTimer(room, name, ms, fn) {
  room.named ??= new Map();
  clearTimeout(room.named.get(name));
  room.named.set(name, setTimeout(fn, ms));
}

function clearNamedTimer(room, name) {
  clearTimeout(room.named?.get(name));
  room.named?.delete(name);
}

/** Cancela todos os temporizadores da sala. */
function clearTimer(room) {
  clearTimeout(room.timer);
  room.timer = null;
  for (const t of room.named?.values() ?? []) clearTimeout(t);
  room.named?.clear();
}

module.exports = { setTimer, clearTimer, setNamedTimer, clearNamedTimer };
