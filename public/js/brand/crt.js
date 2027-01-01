// Canais da TV: o símbolo animado abre o ciclo; depois, a arte de cada jogo disponível.
import { createSymbol } from './symbol.js';

const SYMBOL_MS = 6500; // entrada, F → play → F
const GAME_MS = 3000;

export function initCrt(root) {
  const frames = [...root.querySelectorAll('.crt-card')];
  const host = root.querySelector('.crt-symbol');
  if (!host) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    createSymbol(host, { still: true });
    return;
  }
  let index = 0;
  let symbol = null;
  const visible = () => !document.hidden && root.getClientRects().length > 0;
  const tune = () => {
    frames.forEach((f, i) => f.classList.toggle('active', i === index));
    if (index === 0) {
      symbol?.destroy();
      symbol = createSymbol(host);
    }
    setTimeout(next, index === 0 ? SYMBOL_MS : GAME_MS);
  };
  // Fora da tela (outra aba do portal ou partida), espera sem trocar de canal.
  const next = () => {
    if (!visible()) return setTimeout(next, 1000);
    index = (index + 1) % frames.length;
    tune();
  };
  tune();
}
