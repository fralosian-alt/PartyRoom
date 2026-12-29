'use strict';
// Encaminha cada mensagem ao núcleo (sala e lobby) ou ao jogo da sala.
// Usa Map e Object.hasOwn para que tipos como "constructor" continuem sendo ignorados.
const lobby = require('./lobby');
const { send } = require('./broadcast');

const sessionless = new Map([
  ['ping', (ws, msg) => send(ws, { type: 'pong', t: msg.t, now: Date.now() })],
  ['create', lobby.create],
  ['join', lobby.join],
  ['rejoin', lobby.rejoin],
]);

const core = new Map(
  ['settings', 'selectGame', 'move', 'shuffleOrder', 'kick', 'start', 'rematch', 'leave'].map((t) => [t, lobby[t]])
);

function handle(ws, msg) {
  const open = sessionless.get(msg.type);
  if (open) return open(ws, msg);
  const ctx = ws.ctx;
  if (!ctx) return send(ws, { type: 'error', code: 'no_session', msg: 'Sessão não encontrada.' });
  const { room, player } = ctx;
  room.lastActive = Date.now();
  const { actions } = room.rules;
  const action = core.get(msg.type) || (Object.hasOwn(actions, msg.type) ? actions[msg.type] : null);
  if (action) action({ ws, room, player, isHost: room.hostId === player.id }, msg);
}

module.exports = { handle, disconnect: lobby.disconnect };
