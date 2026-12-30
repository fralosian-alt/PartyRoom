import { $, store, urlCode } from './util.js';
import { app } from './state.js';
import { send, onPong } from './net.js';
import { toast } from './ui.js';
import { onState, route, resetGame } from './router.js';

export function onMsg(m) {
  switch (m.type) {
    case 'pong': return onPong(m);
    case 'joined':
      app.me = { id: m.playerId, token: m.token, code: m.code }; app.pending = null;
      store.set('npl:s:' + m.code, { id: m.playerId, token: m.token });
      store.set('npl:last', m.code);
      if (urlCode() !== m.code) history.replaceState(null, '', '/sala/' + m.code);
      return;
    case 'state': return onState(m.state);
    case 'kicked':
      toast('Você foi removido da sala.'); return leaveLocal();
    case 'error':
      toast(m.msg || 'Algo deu errado.');
      app.pending = null;
      if (m.code === 'no_room') { store.del('npl:s:' + (app.me.code || urlCode())); leaveLocal(true); }
      if (m.code === 'bad_token') { store.del('npl:s:' + app.me.code); app.me = { code: app.me.code }; app.S = null; route(); }
      return;
  }
}
export function leaveLocal(keepUrl) {
  if (app.me.code) store.del('npl:s:' + app.me.code);
  app.me = {}; app.S = null; app.prevS = null; app.pending = null; app.pendingGameId = null; app.tab = 'home'; app.browse = null; resetGame();
  if (!keepUrl || urlCode()) history.replaceState(null, '', '/');
  route();
}
export function leave(confirmMsg) {
  if (confirmMsg && !confirm(confirmMsg)) return;
  send({ type: 'leave' }); leaveLocal();
}
