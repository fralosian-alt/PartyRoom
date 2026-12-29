import { app } from './state.js';
import { toast, setConn } from './ui.js';

export let ws;
let retry = 0, rt = null;
let offset = 0, haveClock = false;
let handler = () => {};
export const onMessage = (fn) => { handler = fn; };
/** Antes do primeiro pong, usa o relógio que veio no estado. */
export function seedClock(serverNow) { if (!haveClock) offset = serverNow - Date.now(); }
export function connect() {
  clearTimeout(rt);
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  ws = new WebSocket(`${proto}://${location.host}`);
  ws.onopen = () => {
    retry = 0; setConn(true); syncClock();
    if (app.me.token && app.me.code) send({ type: 'rejoin', code: app.me.code, token: app.me.token });
    else if (app.pending) send(app.pending);
  };
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } handler(m); };
  ws.onclose = (e) => {
    clearTimeout(rt);
    // 4000: outra aba assumiu esta sessão. Reconectar aqui derrubaria a outra, em ciclo (D4).
    // Esta aba só volta a conectar quando for reexibida ou recarregada.
    if (e.code === 4000) return setConn(false, 'Aberto em outra aba');
    setConn(false); rt = setTimeout(connect, Math.min(4000, 400 * 2 ** retry++));
  };
  ws.onerror = () => { try { ws.close(); } catch {} };
}
export function send(m) { if (ws && ws.readyState === 1) { ws.send(JSON.stringify(m)); return true; } return false; }
export function act(m) { if (!send(m)) toast('Sem conexão — tentando reconectar…'); }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (!ws || ws.readyState > 1) connect(); else syncClock();
});

/* relógio sincronizado com o servidor (menor RTT vence) */
export let samples = [];
export function syncClock() {
  samples = [];
  for (let i = 0; i < 5; i++) setTimeout(() => send({ type: 'ping', t: Date.now() }), i * 200);
}
export function onPong(m) {
  const rtt = Date.now() - m.t;
  samples.push({ rtt, off: m.now + rtt / 2 - Date.now() });
  const best = samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
  offset = best.off; haveClock = true;
}
setInterval(() => { if (ws && ws.readyState === 1) syncClock(); }, 30000);
export const srvNow = () => Date.now() + offset;
