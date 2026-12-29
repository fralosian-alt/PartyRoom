import { $, esc, avatar } from '../core/util.js';
import { app } from '../core/state.js';
import { act } from '../core/net.js';
import { toast } from '../core/ui.js';
import { currentGame } from '../games/registry.js';
import { qrSvg } from '../core/qr.js';
import { CATALOG, gameById, isAvailable, playersText, tag } from './catalog.js';

export function renderLobby() {
  const game = currentGame();
  const host = app.S.hostId === app.me.id, st = app.S.settings;
  const link = location.origin + '/sala/' + app.S.code;
  $('#lobbyCode').textContent = app.S.code; $('#lobbyPill').textContent = app.S.code;
  $('#linkInput').value = link;
  $('#btnShare').hidden = !navigator.share;
  $('#pCount').textContent = app.S.players.length; $('#pMax').textContent = st.maxPlayers;
  $('#lobbyPlayers').innerHTML = app.S.players.map((p, i) => `
    <li class="pl ${p.connected ? '' : 'off'}">
      <span class="ord">${i + 1}</span>${avatar(p)}
      <span class="nm">${esc(p.name)}${p.id === app.me.id ? ' <em>(você)</em>' : ''}</span>
      ${p.id === app.S.hostId ? '<span title="Anfitrião">👑</span>' : ''}
      <span class="dot ${p.connected ? 'on' : ''}" title="${p.connected ? 'Conectado' : 'Desconectado'}"></span>
      ${host ? `<span class="ctl"><button data-mv="${p.id}" data-d="-1" ${i === 0 ? 'disabled' : ''}>↑</button><button data-mv="${p.id}" data-d="1" ${i === app.S.players.length - 1 ? 'disabled' : ''}>↓</button>${p.id !== app.me.id ? `<button data-kick="${p.id}">✕</button>` : ''}</span>` : ''}
    </li>`).join('');
  $('#btnShuffleOrder').hidden = !host;
  $('#orderHint').textContent = host ? 'Use as setas ↑↓ ou sorteie a ordem das jogadas.' : 'A ordem da lista é a ordem das jogadas.';

  const seg = (label, key, opts, cur, fmt = (v) => v) => `<div class="setrow"><label class="lb">${label}</label><div class="seg">${opts.map((o) => `<button data-k="${key}" data-v="${o}" class="${o === cur ? 'on' : ''}">${fmt(o)}</button>`).join('')}</div></div>`;
  $('#settings').className = host ? '' : 'ro';
  game.lobby.render(app.S, host, seg);
  const conn = app.S.players.filter((p) => p.connected).length;
  const b = $('#btnStart');
  const blocked = conn < 2 ? 'Chame pelo menos mais um amigo para começar.' : game.lobby.startBlocker(app.S);
  b.hidden = !host; b.disabled = !!blocked;
  $('#startHint').textContent = host ? blocked || 'Tudo pronto!' : 'Aguardando o anfitrião iniciar a partida…';
  renderChoice(host, b);
}

/** Jogo em destaque: o da sala, ou um "em breve" que o anfitrião está só olhando. */
function renderChoice(host, startButton) {
  const roomId = app.S.gameId || currentGame().id; // servidor antigo não informa gameId
  if (!host) app.browse = null;
  const g = gameById(app.browse || roomId);
  const ready = isAvailable(g);
  $('#stage').style.setProperty('--c', g.color);
  $('#stage').innerHTML = `<div>${tag(g)}<h2>${g.name}</h2><p>${g.desc}</p><p>${playersText(g)}</p></div><div class="art" aria-hidden="true">${g.art()}</div>`;
  const picker = $('#picker');
  const scroll = picker.scrollLeft;
  picker.innerHTML = CATALOG.map((x) => `<button data-pick="${x.id}" style="--c:${x.color}" class="${x.id === g.id ? 'on' : ''} ${isAvailable(x) ? '' : 'no'}" aria-pressed="${x.id === g.id}" ${host ? '' : 'disabled'}><span aria-hidden="true">${x.art()}</span>${x.name}</button>`).join('');
  picker.scrollLeft = scroll;
  $('#gameOptions').hidden = !ready;
  $('#soonOptions').hidden = ready;
  if (!ready) {
    startButton.disabled = true;
    $('#startHint').textContent = `${g.name} ainda está em breve. Escolha um jogo disponível para iniciar.`;
  }
  $('#roomCount').textContent = `Na sala: ${app.S.players.length}`;
}

export function pickGame(g) {
  if (!app.S || app.S.hostId !== app.me.id) return;
  app.browse = isAvailable(g) ? null : g.id;
  if (isAvailable(g)) act({ type: 'selectGame', gameId: g.id }); // o servidor ignora se já for o jogo da sala
  renderLobby();
}

export function initLobby() {
  $('#lobbyPlayers').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mv) act({ type: 'move', id: b.dataset.mv, dir: +b.dataset.d });
    if (b.dataset.kick) act({ type: 'kick', id: b.dataset.kick });
  });
  $('#settings').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !b.dataset.k) return;
    const v = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v;
    act({ type: 'settings', settings: { [b.dataset.k]: v } });
  });
  $('#btnShuffleOrder').onclick = () => act({ type: 'shuffleOrder' });
  $('#btnStart').onclick = () => act({ type: 'start' });
  $('#picker').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) pickGame(gameById(b.dataset.pick)); });
  $('#rosterToggle').onclick = (e) => {
    const open = e.currentTarget.getAttribute('aria-expanded') !== 'true';
    e.currentTarget.setAttribute('aria-expanded', String(open));
    $('#rosterPanel').classList.toggle('open', open);
  };
  $('#btnQr').onclick = () => {
    const link = $('#linkInput').value;
    $('#qr').innerHTML = qrSvg(link);
    $('#shareDlg').showModal();
  };
  $('#btnCloseShare').onclick = () => $('#shareDlg').close();
  $('#btnCopy2').onclick = () => $('#btnCopy').click();
  $('#btnCopy').onclick = async () => {
    const link = $('#linkInput').value;
    try { await navigator.clipboard.writeText(link); } catch { $('#linkInput').select(); document.execCommand('copy'); }
    toast('Link copiado! Cole no WhatsApp 📋');
    if ($('#shareDlg').open) { $('#btnCopy2').textContent = 'Copiado! ✓'; setTimeout(() => ($('#btnCopy2').textContent = '📋 Copiar link'), 2000); }
  };
  $('#btnWhats').onclick = () => {
    const link = $('#linkInput').value;
    window.open('https://wa.me/?text=' + encodeURIComponent(currentGame().share.whatsapp + link), '_blank');
  };
  $('#btnShare').onclick = () => navigator.share({ title: currentGame().share.title, text: currentGame().share.text, url: $('#linkInput').value }).catch(() => {});
  $('#linkInput').addEventListener('focus', (e) => e.target.select());
}
