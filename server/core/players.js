'use strict';
const { rid } = require('./util');

const getPlayer = (room, id) => room.players.find((p) => p.id === id);

function ensureHost(room) {
  const h = getPlayer(room, room.hostId);
  if (!h || !h.connected) {
    const n = room.players.find((p) => p.connected);
    if (n) room.hostId = n.id;
  }
}

function addPlayer(room, name) {
  const taken = new Set(room.players.map((p) => p.color));
  let color = 0;
  while (taken.has(color) && color < 10) color++;
  if (color >= 10) color = room.players.length % 10;
  const p = {
    id: rid(4),
    token: rid(16),
    name,
    color,
    connected: false,
    ws: null,
    game: room.rules.newPlayerState(), // dados do participante que pertencem ao jogo
    lastSeen: Date.now(),
  };
  room.players.push(p);
  return p;
}

function attach(ws, room, player) {
  if (player.ws && player.ws !== ws) {
    const old = player.ws;
    old.ctx = null;
    try {
      old.close(4000, 'replaced');
    } catch {}
  }
  player.ws = ws;
  player.connected = true;
  player.lastSeen = Date.now();
  ws.ctx = { room, player };
  room.lastActive = Date.now();
}

module.exports = { getPlayer, ensureHost, addPlayer, attach };
