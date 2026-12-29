import { $, TCOL } from './util.js';

export let toastT;
export function toast(msg) {
  const t = $('#toast'), dlg = document.querySelector('dialog[open]');
  (dlg || document.body).append(t);
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
}
export function setConn(ok, texto) {
  const c = $('#conn'); c.classList.toggle('bad', !ok);
  c.querySelector('span').textContent = ok ? 'Conectado' : texto || 'Reconectando…';
}
export function confetti() {
  const c = $('#confetti'); c.innerHTML = '';
  for (let i = 0; i < 70; i++) {
    const e = document.createElement('i');
    e.style.left = Math.random() * 100 + '%'; e.style.background = TCOL[i % TCOL.length];
    e.style.animationDuration = 2.5 + Math.random() * 3 + 's'; e.style.animationDelay = Math.random() * 1.2 + 's';
    c.appendChild(e);
  }
  setTimeout(() => (c.innerHTML = ''), 7000);
}

/* ---------- fundo decorativo ---------- */
export function buildBackground() {
  const bg = $('#bg'), L = 'ABCDEFGHIJLMNOPQRSTUV';
  for (let i = 0; i < 16; i++) {
    const b = document.createElement('b');
    b.textContent = L[(i * 7) % L.length];
    b.style.left = (i * 37) % 100 + '%'; b.style.top = (i * 53) % 100 + '%';
    b.style.fontSize = 40 + (i * 13) % 80 + 'px'; b.style.animationDelay = -(i * 1.7) + 's';
    bg.appendChild(b);
  }
}
