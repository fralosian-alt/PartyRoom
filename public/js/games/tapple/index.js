import { $ } from '../../core/util.js';
import { beep, buzz, vib } from '../../core/audio.js';
import { toast } from '../../core/ui.js';
import { app } from '../../core/state.js';
import { gameView, lobbyExtras, modals } from './markup.js';
import { initPlay, renderGame, reset } from './play.js';
import { initTappleLobby, renderSettings, startBlocker } from './lobby.js';

/** Troca o <template data-slot> pelo HTML do jogo, sem criar elementos extras na página. */
function fill(slot, html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  document.querySelector(`template[data-slot="${slot}"]`).replaceWith(t.content);
}

export default {
  id: 'tapple',
  phases: ['reveal', 'playing', 'roundResult'],
  mount() {
    fill('game-view', gameView);
    fill('lobby-extras', lobbyExtras);
    fill('game-modals', modals);
    initTappleLobby();
    initPlay();
  },
  reset,
  render: renderGame,
  onStateChange(p, s) {
      if (s.phase === 'playing' && s.round === p.round && s.usedLetters.length > p.usedLetters.length) beep(560, .1, 'triangle', .1);
      if (s.phase === 'playing' && s.turnPlayerId === app.me.id && (p.turnPlayerId !== app.me.id || p.phase !== 'playing')) { beep(880, .15, 'square', .06); beep(1175, .2, 'square', .06, .15); vib(120); }
      if (s.phase === 'roundResult' && p.phase !== 'roundResult') { buzz(); vib([80, 40, 80]); }
      if (s.phase === 'reveal' && p.phase !== 'reveal' && s.notice) toast(s.notice);
  },
  lobby: { render: renderSettings, startBlocker },
  final: {
    subtitle: (iWon) => (iWon ? '🎉 Parabéns, você é a pessoa mais rápida da língua!' : 'Boa partida! Quem sabe na próxima…'),
    detail: (r, S) => `${r.eliminated ? '☠ eliminado' : ''}${S.settings.mode === 'rounds' || !r.eliminated ? ` ${r.penalties} 💥` : ''}`,
  },
  share: {
    whatsapp: 'Bora jogar Tapple no FraloGames? 🗣️ Entra na minha sala: ',
    title: 'FraloGames: Tapple',
    text: 'Bora jogar? Entra na minha sala:',
  },
};
