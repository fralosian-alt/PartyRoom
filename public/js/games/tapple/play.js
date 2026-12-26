import { $, $$, esc, avatar, PCOL, TCOL } from '../../core/util.js';
import { app } from '../../core/state.js';
import { send, act, srvNow } from '../../core/net.js';
import { beep, vib, isMuted } from '../../core/audio.js';
import { toast } from '../../core/ui.js';

let lastRoundShown = -1, lastBoardKey = '', lastUsedCount = 0, lastTickSec = -1;
export function reset() { lastRoundShown = -1; lastBoardKey = ''; }

function livesStr(p) {
  if (app.S.settings.mode === 'rounds') return p.penalties ? '💥'.repeat(Math.min(p.penalties, 6)) + (p.penalties > 6 ? '+' : '') : '— sem penalidades';
  return '❤️'.repeat(p.lives) + '🖤'.repeat(Math.max(0, app.S.settings.lives - p.lives));
}

export function renderGame() {
  const s = app.S, st = s.settings;
  $('#gCode').textContent = s.code;
  $('#gRound').textContent = s.totalRounds ? `Rodada ${s.round}/${s.totalRounds}` : `Rodada ${s.round}`;
  $('#deckCount').textContent = s.deck.remaining;
  $('#btnSound').textContent = isMuted() ? '🔇' : '🔊';

  // placar / jogador da vez
  const strip = $('#strip');
  strip.innerHTML = s.players.map((p) => {
    const cur = s.phase === 'playing' && p.id === s.turnPlayerId;
    return `<div class="chip ${cur ? 'cur' : ''} ${p.eliminated ? 'out' : ''} ${p.connected ? '' : 'off'}" style="--pc:${PCOL[p.color % 10]}">${avatar(p)}<div class="ci"><b>${esc(p.name)}${p.id === app.me.id ? ' •' : ''}</b><span>${p.eliminated ? '☠ eliminado' : livesStr(p)}</span></div></div>`;
  }).join('');
  const cur = strip.querySelector('.cur');
  if (cur) strip.scrollTo({ left: cur.offsetLeft - strip.clientWidth / 2 + cur.clientWidth / 2, behavior: 'smooth' });

  // carta do tema
  const card = $('#card');
  if (s.round !== lastRoundShown) {
    if (s.phase === 'reveal') {
      card.classList.remove('flipped'); card.classList.add('noanim');
      void card.offsetWidth; card.classList.remove('noanim');
      $('#cardEmoji').textContent = s.theme ? s.theme.e : ''; $('#cardTheme').textContent = s.theme ? s.theme.t : '';
      setTimeout(() => { if (app.S && app.S.round === s.round) { card.classList.add('flipped'); beep(420, .08, 'triangle', .08); beep(620, .1, 'triangle', .08, .1); } }, 650);
    } else {
      card.classList.add('noanim'); $('#cardEmoji').textContent = s.theme ? s.theme.e : ''; $('#cardTheme').textContent = s.theme ? s.theme.t : '';
      card.classList.add('flipped'); void card.offsetWidth; card.classList.remove('noanim');
    }
    lastRoundShown = s.round;
  }

  // letras
  const key = s.letters.join('');
  const board = $('#board');
  if (key !== lastBoardKey) {
    board.innerHTML = s.letters.map((l, i) => `<button class="tile" data-l="${l}" style="--c:${TCOL[i % TCOL.length]};animation-delay:${i * 18}ms">${l}</button>`).join('');
    lastBoardKey = key; lastUsedCount = 0; fitBoard();
  }
  const usedMap = new Map(s.usedLetters.map((u) => [u.l, u.by]));
  if (s.usedLetters.length === 0 && lastUsedCount > 0) {
    // nova rodada: re-anima as letras
    $$('.tile').forEach((t, i) => { t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; t.style.animationDelay = i * 18 + 'ms'; });
  }
  $$('.tile').forEach((t) => {
    const by = usedMap.get(t.dataset.l);
    const was = t.classList.contains('used');
    t.classList.toggle('used', by !== undefined);
    if (by !== undefined) {
      const pl = s.players.find((p) => p.id === by); if (pl) t.style.setProperty('--by', PCOL[pl.color % 10]);
      if (!was && s.usedLetters.length > lastUsedCount) { t.classList.add('just'); setTimeout(() => t.classList.remove('just'), 600); }
    }
  });
  lastUsedCount = s.usedLetters.length;

  renderBanner();
  tick();
  if (s.phase === 'roundResult') { renderResult(); $('#resultModal').classList.add('open'); }
  else $('#resultModal').classList.remove('open');
  if ($('#deckModal').classList.contains('open')) renderDeck();
}
function renderBanner() {
  const s = app.S, b = $('#banner'); b.classList.remove('mine');
  const turn = s.players.find((p) => p.id === s.turnPlayerId);
  const meP = s.players.find((p) => p.id === app.me.id);
  let t = '';
  if (s.phase === 'reveal') t = turn ? (turn.id === app.me.id ? 'Prepare-se, você começa! 🎬' : `${esc(turn.name)} começa a rodada`) : '';
  else if (s.phase === 'playing' && turn) {
    if (turn.id === app.me.id) { b.classList.add('mine'); t = '🎯 SUA VEZ! Diga uma palavra e toque na inicial'; }
    else t = `Vez de <b>${esc(turn.name)}</b>${turn.connected ? '' : ' (desconectado)'}`;
    if (meP && meP.eliminated) t += ' · você está assistindo';
  } else if (s.phase === 'roundResult') t = 'Fim da rodada!';
  b.innerHTML = t;
}
function tick() {
  if (!app.S) return;
  const timer = $('#timer'), ring = $('#ring'), num = $('#tnum');
  let rem, total;
  if (app.S.phase === 'playing') { rem = (app.S.turnEndsAt - srvNow()) / 1000; total = app.S.settings.turnTime; }
  else if (app.S.phase === 'reveal') { rem = (app.S.revealEndsAt - srvNow()) / 1000; total = 3; }
  else {
    if (app.S.phase === 'roundResult') updateCountdown();
    timer.className = 'timer idle'; ring.style.strokeDashoffset = 0; num.textContent = '⏸'; return;
  }
  rem = Math.max(0, Math.min(total, rem));
  const frac = rem / total;
  ring.style.strokeDashoffset = 276.46 * (1 - frac);
  const sec = Math.ceil(rem);
  num.textContent = app.S.phase === 'reveal' ? '🃏' : sec;
  let cls = 'timer';
  if (app.S.phase === 'playing') {
    if (rem <= 3 || frac < .3) cls += ' danger'; else if (frac < .55) cls += ' warn';
    if (rem <= 3 && rem > 0 && sec !== lastTickSec) { lastTickSec = sec; beep(sec === 1 ? 740 : 620, .09, 'square', .05); }
    if (rem > 3) lastTickSec = -1;
  } else cls += ' idle';
  timer.className = cls;
}
function updateCountdown() {
  if (!app.S.result) return;
  const sec = Math.max(0, Math.ceil((app.S.nextAt - srvNow()) / 1000));
  $('#resCount').textContent = (app.S.result.final ? 'Resultado final em ' : 'Próxima rodada em ') + sec + 's';
}
function fitBoard() {
  const b = $('#board'), n = b.children.length; if (!n) return;
  const w = b.clientWidth - 8, h = b.clientHeight - 8, gap = 8; let best = 36;
  for (let s = 96; s >= 36; s -= 2) {
    const cols = Math.max(1, Math.floor((w + gap) / (s + gap)));
    const rows = Math.ceil(n / cols);
    if (rows * (s + gap) - gap <= h) { best = s; break; }
  }
  b.style.setProperty('--tile', best + 'px');
}
/* ---------- resultado da rodada ---------- */
function renderResult() {
  const r = app.S.result, st = app.S.settings; if (!r) return;
  const loser = app.S.players.find((p) => p.id === r.loserId);
  $('#resEmoji').textContent = !loser ? '🤝' : r.eliminated ? '☠️' : '💥';
  const you = loser && loser.id === app.me.id;
  if (!loser) { $('#resTitle').textContent = 'Todas as letras foram usadas!'; $('#resSub').textContent = 'Ninguém perde nesta rodada — que memória!'; }
  else {
    $('#resTitle').textContent = you ? 'Você perdeu a rodada!' : `${loser.name} perdeu a rodada!`;
    $('#resSub').textContent = (r.reason === 'timeout' ? 'O tempo acabou. ' : '') + (r.eliminated ? (you ? 'Você foi eliminado(a).' : 'Foi eliminado(a) do jogo.') : st.mode === 'elimination' ? 'Perdeu uma vida.' : 'Recebeu uma penalidade.');
  }
  $('#resHearts').innerHTML = loser && st.mode === 'elimination'
    ? '❤️'.repeat(loser.lives) + `<span class="lost">💔</span>`.repeat(Math.min(1, st.lives - loser.lives)) + '🖤'.repeat(Math.max(0, st.lives - loser.lives - 1))
    : loser ? `💥 ${loser.penalties} ${loser.penalties === 1 ? 'penalidade' : 'penalidades'}` : '';
  $('#resScore').innerHTML = app.S.players.map((p) => `<div class="r ${p.id === app.me.id ? 'me' : ''} ${loser && p.id === loser.id ? 'loser' : ''}">${avatar(p)}<span class="nm">${esc(p.name)}</span><span>${p.eliminated ? '☠' : livesStr(p)}</span></div>`).join('');
  const host = app.S.hostId === app.me.id, nb = $('#btnNext');
  nb.hidden = !host; nb.textContent = r.final ? 'Ver resultado final' : 'Próxima rodada ▶';
  updateCountdown();
}
/* ---------- baralho ---------- */
function renderDeck() {
  const d = app.S.deck;
  $('#deckSub').textContent = `${d.remaining} de ${d.total} cartas ainda no baralho`;
  $('#deckGrid').innerHTML = d.used.map((u) => `<div class="mini used"><i>${u.e}</i><span>${esc(u.t)}</span></div>`).join('') + '<div class="mini back">?</div>'.repeat(d.remaining);
  $('#btnReshuffle').hidden = !(app.S.hostId === app.me.id && (app.S.phase === 'roundResult' || app.S.phase === 'lobby'));
}

export function initPlay() {
  setInterval(tick, 100);
  $('#board').addEventListener('click', (e) => {
    const t = e.target.closest('.tile'); if (!t || !app.S) return;
    if (t.classList.contains('used')) return;
    if (app.S.phase !== 'playing') return;
    if (app.S.turnPlayerId !== app.me.id) {
      toast('Ainda não é a sua vez!');
      const b = $('#banner'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); vib(30);
      return;
    }
    send({ type: 'pick', letter: t.dataset.l });
  });
  new ResizeObserver(fitBoard).observe($('#board'));
  window.addEventListener('orientationchange', () => setTimeout(fitBoard, 200));

  $('#btnNext').onclick = () => act({ type: 'next' });

  $('#btnDeck').onclick = () => { renderDeck(); $('#deckModal').classList.add('open'); };
  $('#btnCloseDeck').onclick = () => $('#deckModal').classList.remove('open');
  $('#deckModal').addEventListener('click', (e) => { if (e.target.id === 'deckModal') e.currentTarget.classList.remove('open'); });
  $('#btnReshuffle').onclick = () => act({ type: 'reshuffle' });
}
