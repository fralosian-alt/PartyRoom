// Transição curta com o símbolo. Fica por cima, não captura toques e nunca atrasa a navegação.
import { createSymbol } from './symbol.js';

const DURATION = 1150;
let current = null;

export function cancelBrandTransition() {
  if (!current) return;
  clearTimeout(current.timer);
  current.symbol.destroy();
  current.el.remove();
  current = null;
}

export function playBrandTransition() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cancelBrandTransition();
  const el = document.createElement('div');
  el.className = 'fg-transition';
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
  current = { el, symbol: createSymbol(el, { mode: 'once' }), timer: setTimeout(cancelBrandTransition, DURATION) };
}
