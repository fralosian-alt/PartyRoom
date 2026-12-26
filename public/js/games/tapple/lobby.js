import { $, esc } from '../../core/util.js';
import { app } from '../../core/state.js';
import { act } from '../../core/net.js';

export function renderSettings(s, host, seg) {
  const st = s.settings;
  $('#settings').innerHTML =
    seg('⏱️ Tempo por turno', 'turnTime', [5, 10, 15, 20], st.turnTime, (v) => v + 's') +
    seg('🎯 Modo de jogo', 'mode', ['elimination', 'rounds'], st.mode, (v) => (v === 'elimination' ? 'Eliminatório' : 'Nº de rodadas')) +
    (st.mode === 'elimination' ? seg('❤️ Vidas', 'lives', [2, 3, 5], st.lives) : seg('🔁 Rodadas', 'rounds', [3, 5, 8, 10, 15], st.rounds)) +
    seg('👥 Máx. de jogadores', 'maxPlayers', [2, 4, 6, 8, 10, 12], st.maxPlayers) +
    seg('🔤 Letras', 'letterSet', ['easy', 'full'], st.letterSet, (v) => (v === 'easy' ? '21 (sem K W X Y Z)' : 'Alfabeto completo (26)')) +
    `<div class="setrow"><label class="lb">🃏 Categorias de temas <small style="opacity:.7">(${s.poolSize} cartas)</small></label><div class="chips">${s.categories.map((c) => `<button data-cat="${c.id}" class="${st.categories.includes(c.id) ? 'on' : ''}">${c.emoji} ${esc(c.name)}</button>`).join('')}</div></div>`;
  $('#customBox').hidden = !host;
  $('#customChips').innerHTML = s.custom.map((c) => `<span class="cu">✨ ${esc(c.t)}${host ? `<button data-rmt="${c.id}">✕</button>` : ''}</span>`).join('');
}

export const startBlocker = (s) => (s.poolSize < 1 ? 'Ative pelo menos uma categoria.' : null);

export function initTappleLobby() {
  $('#customChips').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.rmt) act({ type: 'removeTheme', id: b.dataset.rmt }); });
  $('#settings').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.dataset.k || !b.dataset.cat) return;
    const cur = new Set(app.S.settings.categories);
    cur.has(b.dataset.cat) ? cur.delete(b.dataset.cat) : cur.add(b.dataset.cat);
    act({ type: 'settings', settings: { categories: [...cur] } });
  });
  function addTheme() { const i = $('#themeInput'); const t = i.value.trim(); if (!t) return; act({ type: 'addTheme', text: t }); i.value = ''; }
  $('#btnAddTheme').onclick = addTheme;
  $('#themeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') addTheme(); });
}
