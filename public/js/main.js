import { $, store, urlCode } from './core/util.js';
import { app } from './core/state.js';
import { connect, onMessage } from './core/net.js';
import { toggleSound } from './core/audio.js';
import { onMsg, leave } from './core/session.js';
import { initHome } from './screens/home.js';
import { goTab } from './core/router.js';
import { CATALOG, initCatalog, isAvailable } from './screens/catalog.js';
import { pickGame } from './screens/lobby.js';
import { scene } from './screens/art.js';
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
  if (!isAvailable(g)) return toast(`${g.name} ainda está em breve.`);
  if (app.S) { goTab('lobby'); pickGame(g); return; }
  app.pendingGameId = g.id;
  goTab('home');
  if (app.pending || (app.me.token && app.me.code)) {
    toast('Conectando à sala…');
    return;
  }
  const savedName = store.get('npl:name');
  const currentName = $('#nameInput').value.trim() || savedName;
  if (currentName && currentName.trim() && currentName.trim().length <= 16) {
    $('#nameInput').value = currentName;
    const code = urlCode();
    if (code) $('#btnJoin').click();
    else $('#btnCreate').click();
  } else {
    toast('Informe seu nome para preparar a sala.');
    $('#nameInput').focus();
  }
});
const available = CATALOG.flatMap((g, index) => isAvailable(g) ? [{ name: g.name, index }] : []);
$('#scene').innerHTML = scene(available);
const crtFrames = $('#scene').querySelectorAll('.crt-card');
if (crtFrames.length > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let visibleFrame = 0;
  window.setInterval(() => {
    crtFrames[visibleFrame].classList.remove('active');
    visibleFrame = (visibleFrame + 1) % crtFrames.length;
    crtFrames[visibleFrame].classList.add('active');
  }, 3000);
}

/* ---------- partida ---------- */
(() => {
  const tab = location.hash.slice(1);
  if (['home', 'games', 'lobby'].includes(tab)) app.tab = tab;
  const code = urlCode();
  if (code) {
    const s = store.get('npl:s:' + code);
    if (s) app.me = { id: s.id, token: s.token, code };
  }
  goTab(app.tab); connect();
})();
