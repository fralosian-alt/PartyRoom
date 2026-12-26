import { $, esc, avatar } from '../core/util.js';
import { app } from '../core/state.js';
import { act } from '../core/net.js';
import { currentGame } from '../games/registry.js';

export function renderFinal() {
  const game = currentGame();
  const winners = app.S.ranking.filter((r) => app.S.winnerIds.includes(r.id));
  const iWon = app.S.winnerIds.includes(app.me.id);
  $('#finalTitle').textContent = winners.length === 1 ? `${winners[0].name} venceu!` : winners.length ? `Empate: ${winners.map((w) => w.name).join(' e ')}` : 'Fim de jogo!';
  $('#finalSub').textContent = game.final.subtitle(iWon);
  const medal = (p) => (p === 1 ? '🥇' : p === 2 ? '🥈' : p === 3 ? '🥉' : p + 'º');
  $('#rankList').innerHTML = app.S.ranking.map((r) => `<li class="${app.S.winnerIds.includes(r.id) ? 'win' : ''}"><span class="pos">${medal(r.place)}</span>${avatar(r)}<span class="nm">${esc(r.name)}${r.id === app.me.id ? ' (você)' : ''}</span><span class="pn">${game.final.detail(r, app.S)}</span></li>`).join('');
  const host = app.S.hostId === app.me.id;
  $('#btnRematch').hidden = !host;
  $('#rematchHint').textContent = host ? '' : 'Aguardando o anfitrião iniciar uma nova partida…';
}

export function initFinal() {
  $('#btnRematch').onclick = () => act({ type: 'rematch' });
}
