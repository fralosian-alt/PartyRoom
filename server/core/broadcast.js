'use strict';
// Envio de mensagens. O núcleo monta a parte comum do estado; o jogo da sala completa o resto.

/** Campos de um participante que são iguais em qualquer jogo. */
const corePlayer = (p) => ({ id: p.id, name: p.name, color: p.color, connected: p.connected });

function publicState(room, viewerId) {
  return {
    code: room.code,
    phase: room.phase,
    gameId: room.rules.id,
    hostId: room.hostId,
    now: Date.now(),
    settings: room.settings,
    ...room.rules.publicState(room, corePlayer, viewerId),
  };
}

function send(ws, obj) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
}

function broadcast(room) {
  const each = room.rules.perPlayer; // jogos com informação secreta
  const same = each ? null : JSON.stringify({ type: 'state', state: publicState(room) });
  for (const p of room.players) {
    if (p.ws && p.ws.readyState === 1) p.ws.send(same ?? JSON.stringify({ type: 'state', state: publicState(room, p.id) }));
  }
}

module.exports = { publicState, send, broadcast };
