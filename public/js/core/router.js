import { $$ } from './util.js';
import { app } from './state.js';
import { act, seedClock } from './net.js';
import { beep, fanfare } from './audio.js';
import { confetti } from './ui.js';
import { renderHome } from '../screens/home.js';
import { renderLobby } from '../screens/lobby.js';
import { renderFinal } from '../screens/final.js';
import { refreshDeck } from '../screens/catalog.js';
import { games, currentGame } from '../games/registry.js';
import { playBrandTransition, cancelBrandTransition } from '../brand/transition.js';

export const resetGame = () => games.forEach((g) => g.reset());

export function onState(ns) {
  app.prevS = app.S; app.S = ns;
  // Revanche: volta do jogo para a sala. Se uma partida começar, a transição sai na hora.
  if (app.prevS?.phase === 'final' && ns.phase === 'lobby') playBrandTransition();
  else if (ns.phase !== 'lobby') cancelBrandTransition();
  seedClock(ns.now);
  // Ao chegar à sala de espera (entrada, reconexão do zero ou revanche), abre a aba Sala.
  if (ns.phase === 'lobby' && app.prevS?.phase !== 'lobby') { app.tab = 'lobby'; app.browse = null; }
  if (app.pendingGameId && ns.phase === 'lobby') {
    if (ns.hostId === app.me.id && ns.gameId !== app.pendingGameId) {
      act({ type: 'selectGame', gameId: app.pendingGameId });
    } else if (ns.gameId === app.pendingGameId || ns.hostId !== app.me.id) {
      app.pendingGameId = null;
    }
  } else if (app.pendingGameId && ns.phase !== 'lobby') app.pendingGameId = null;
  events();
  route();
}
function events() {
  const p = app.prevS, s = app.S;
  if (!p) return;
  currentGame().onStateChange(p, s);
  if (s.phase === 'final' && p.phase !== 'final') { fanfare(); confetti(); }
  if (s.phase === 'lobby' && p.phase === 'lobby' && s.players.length > p.players.length) beep(700, .1, 'sine', .07);
}
const PORTAL = ['home', 'games', 'lobby'];
export function show(id) {
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === id));
  document.body.classList.toggle('portal-on', PORTAL.includes(id));
  document.body.dataset.tab = app.tab;
  $$('#appnav button').forEach((b) => b.classList.toggle('on', b.dataset.go === app.tab));
}
/** Telas do portal: a aba escolhida manda, sem ser puxada pelas atualizações da sala. */
function showPortal() {
  document.querySelector('#lobby').classList.toggle('noroom', !app.S);
  renderHome();
  show(app.tab === 'lobby' ? 'lobby' : app.tab === 'games' ? 'games' : 'home');
}
export function goTab(tab) {
  if (app.tab === 'home' && tab === 'games') playBrandTransition();
  if (!['home', 'games', 'lobby'].includes(tab)) return;
  if (app.tab !== tab) {
    const url = `${location.pathname}${location.search}#${tab}`;
    history.pushState({ portalTab: tab }, '', url);
  }
  app.tab = tab;
  route();
  document.querySelectorAll('.portal.view').forEach((view) => { view.scrollTop = 0; });
  if (tab === 'games') refreshDeck();
}
export function route() {
  if (!app.S) { showPortal(); closeModals(); return; }
  const game = currentGame();
  if (app.S.phase === 'lobby') { showPortal(); closeModals(); renderLobby(); }
  else if (app.S.phase === 'final') { show('final'); closeModals(); renderFinal(); }
  else if (game.phases.includes(app.S.phase)) { document.querySelector('#shareDlg').close(); show(game.viewId || 'game'); game.render(); }
}
export function closeModals() {
  $$('.modal').forEach((m) => m.classList.remove('open'));
  if (!app.S || app.S.phase !== 'lobby') document.querySelector('#shareDlg').close();
}
window.addEventListener('popstate', () => {
  const tab = location.hash.slice(1);
  app.tab = ['home', 'games', 'lobby'].includes(tab) ? tab : 'home';
  route();
});
