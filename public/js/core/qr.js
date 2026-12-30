// QR Code gerado no próprio navegador (biblioteca em ../vendor), sem serviço externo.
import qrcode from '../vendor/qrcode-generator.js';

/** SVG do QR Code para o texto dado, com margem branca de 4 módulos. */
export function qrSvg(text) {
  const qr = qrcode(0, 'M'); // tamanho automático, correção de erro média
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  }
  return `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="QR Code do convite" shape-rendering="crispEdges">` +
    `<rect x="-4" y="-4" width="${n + 8}" height="${n + 8}" fill="#f5efe6"/><path d="${d}" fill="#100c18"/></svg>`;
}
