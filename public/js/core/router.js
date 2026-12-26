import { $$ } from './util.js';
import { app } from './state.js';
import { seedClock } from './net.js';
import { beep, fanfare } from './audio.js';
import { confetti } from './ui.js';
import { renderHome } from '../screens/home.js';
import { renderLobby } from '../screens/lobby.js';
import { renderFinal } from '../screens/final.js';
import { currentGame } from '../games/registry.js';

export const resetGame = () => currentGame().reset();

export function onState(ns) {
  app.prevS = app.S; app.S = ns;
  seedClock(ns.now);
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
export function show(id) { $$('.view').forEach((v) => v.classList.toggle('active', v.id === id)); }
export function route() {
  if (!app.S) { renderHome(); show('home'); closeModals(); return; }
  const game = currentGame();
  if (app.S.phase === 'lobby') { show('lobby'); closeModals(); renderLobby(); }
  else if (app.S.phase === 'final') { show('final'); closeModals(); renderFinal(); }
  else if (game.phases.includes(app.S.phase)) { show('game'); game.render(); }
}
export function closeModals() { $$('.modal').forEach((m) => m.classList.remove('open')); }
