export const $ = (s) => document.querySelector(s);
export const $$ = (s) => [...document.querySelectorAll(s)];
export const PCOL = ['#ff5a5f','#ffb400','#2ecc71','#00b8d9','#7c5cff','#ff6bd6','#ff8a3d','#12c2a5','#a0d911','#5b8cff'];
export const TCOL = ['#ff5a5f','#ff9f1c','#e6ad00','#2ec4b6','#3a86ff','#8338ec','#ff4fa3','#06d6a0'];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k){ try { localStorage.removeItem(k); } catch {} },
};
export const urlCode = () => ((location.pathname.match(/^\/sala\/([A-Za-z0-9]{3,8})/) || [])[1] || '').toUpperCase() || null;
export const avatar = (p) => `<span class="av" style="background:${PCOL[p.color % 10]}">${esc(Array.from(p.name)[0] || '?')}</span>`;
