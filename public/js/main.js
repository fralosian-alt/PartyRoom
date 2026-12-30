import { $, store, urlCode } from './core/util.js';
import { app } from './core/state.js';
import { connect, onMessage } from './core/net.js';
import { toggleSound } from './core/audio.js';
import { buildBackground } from './core/ui.js';
import { onMsg, leave } from './core/session.js';
import { renderHome, initHome } from './screens/home.js';
import { goTab, show } from './core/router.js';
import { initCatalog, isAvailable } from './screens/catalog.js';
import { pickGame } from './screens/lobby.js';
import { mark, scene } from './screens/art.js';
import { toast } from './core/ui.js';
import { initLobby } from './screens/lobby.js';
import { initFinal } from './screens/final.js';
import { games } from './games/registry.js';

games.forEach((g) => g.mount());
onMessage(onMsg);
initHome();
initLobby();
initFinal();
$('#btnSound').onclick = toggleSound;
$('#btnLeaveLobby').onclick = () => leave();
$('#btnLeaveGame').onclick = () => leave('Sair da partida? Você poderá voltar entrando de novo com o mesmo nome.');
$('#btnLeavePersona').onclick = () => leave('Sair da partida? Depois de sair você não poderá voltar a ela.');
$('#btnLeaveFinal').onclick = () => leave();
$('#btnLeaveRoom').onclick = () => leave();
$('#btnGoRoom').onclick = () => goTab('lobby');
$('#btnNoRoom').onclick = () => goTab('home');
document.querySelectorAll('#appnav button').forEach((b) => (b.onclick = () => goTab(b.dataset.go)));
initCatalog((g) => {
  if (app.S) { goTab('lobby'); pickGame(g); return; }
  if (!isAvailable(g)) return toast(`${g.name} ainda está em breve.`);
  goTab('home'); toast('Crie uma sala ou entre em uma para jogar.');
});
document.querySelectorAll('[data-mark]').forEach((e) => (e.innerHTML = mark()));
$('link[rel="icon"]').href = 'data:image/svg+xml,' + encodeURIComponent(mark().replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'));
$('#scene').innerHTML = scene();
buildBackground();

/* ---------- partida ---------- */
(() => {
  const code = urlCode();
  if (code) {
    const s = store.get('npl:s:' + code);
    if (s) app.me = { id: s.id, token: s.token, code };
  }
  show('home'); renderHome(); connect();
})();
