import { $, store, urlCode } from './core/util.js';
import { app } from './core/state.js';
import { connect, onMessage } from './core/net.js';
import { toggleSound } from './core/audio.js';
import { buildBackground } from './core/ui.js';
import { onMsg, leave } from './core/session.js';
import { renderHome, initHome } from './screens/home.js';
import { initLobby } from './screens/lobby.js';
import { initFinal } from './screens/final.js';
import { currentGame } from './games/registry.js';

currentGame().mount();
onMessage(onMsg);
initHome();
initLobby();
initFinal();
$('#btnSound').onclick = toggleSound;
$('#btnLeaveLobby').onclick = () => leave();
$('#btnLeaveGame').onclick = () => leave('Sair da partida? Você poderá voltar entrando de novo com o mesmo nome.');
$('#btnLeaveFinal').onclick = () => leave();
buildBackground();

/* ---------- partida ---------- */
(() => {
  const code = urlCode();
  if (code) {
    const s = store.get('npl:s:' + code);
    if (s) app.me = { id: s.id, token: s.token, code };
  }
  renderHome(); connect();
})();
