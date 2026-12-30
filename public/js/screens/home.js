import { $, store, urlCode } from '../core/util.js';
import { app } from '../core/state.js';
import { ws, connect, send } from '../core/net.js';
import { toast } from '../core/ui.js';

export function renderHome() {
  const code = urlCode();
  // Dentro de uma sala não se cria nem se entra em outra: evita participante "fantasma".
  const inRoom = !!app.S;
  $('#homeInRoom').hidden = !inRoom; $('#homeName').hidden = inRoom;
  $('#homeInvite').hidden = inRoom || !code; $('#homeCreate').hidden = inRoom || !!code;
  if (inRoom) $('#inRoomCode').textContent = app.S.code;
  if (code) $('#inviteCode').textContent = code;
  const nm = $('#nameInput'); if (!nm.value) nm.value = store.get('npl:name') || '';
  $('#btnCreate').textContent = app.pendingGameId ? 'Criar sala e jogar' : 'Criar sala';
  $('#btnJoin').textContent = app.pendingGameId ? 'Entrar e jogar' : 'Entrar na sala';
  const last = store.get('npl:last');
  const back = $('#btnBack');
  if (!code && last && store.get('npl:s:' + last)) { back.hidden = false; back.textContent = `↩ Voltar para a sala ${last}`; back.dataset.code = last; }
  else back.hidden = true;
}
function nameOrToast() {
  const n = $('#nameInput').value.trim();
  if (!n || n.length > 16) { toast('Digite um nome válido (até 16 caracteres) 🙂'); $('#nameInput').focus(); return null; }
  store.set('npl:name', n); return n;
}
function doJoin(code) {
  if (app.pending) return;
  const name = nameOrToast(); if (!name) return;
  app.me = {}; app.pending = { type: 'join', code, name };
  if (!send(app.pending)) { toast('Conectando…'); if (!ws || ws.readyState > 1) connect(); }
}

export function initHome() {
  $('#btnCreate').onclick = () => {
    if (app.pending) return;
    const name = nameOrToast(); if (!name) return;
    app.me = {}; app.pending = { type: 'create', name };
    if (!send(app.pending)) { toast('Conectando…'); if (!ws || ws.readyState > 1) connect(); }
  };
  $('#btnJoinCode').onclick = () => {
    const c = $('#codeInput').value.trim().toUpperCase();
    if (c.length < 3) return toast('Digite o código da sala.');
    doJoin(c);
  };
  $('#btnJoin').onclick = () => doJoin(urlCode());
  $('#btnBack').onclick = (e) => { const c = e.currentTarget.dataset.code; const s = store.get('npl:s:' + c); if (!s) return; app.me = { id: s.id, token: s.token, code: c }; history.pushState(null, '', '/sala/' + c); if (ws && ws.readyState === 1) send({ type: 'rejoin', code: c, token: s.token }); else connect(); };
  $('#nameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') (urlCode() ? $('#btnJoin') : $('#btnCreate')).click(); });
  $('#codeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btnJoinCode').click(); });
}
