// Interface do Persona. O servidor nunca envia a identidade do próprio jogador durante a rodada.
import { $, esc, avatar } from '../../core/util.js';
import { app } from '../../core/state.js';
import { act, srvNow } from '../../core/net.js';
import { beep } from '../../core/audio.js';
import { toast } from '../../core/ui.js';

const RESPOSTA = { sim: 'Sim', nao: 'Não', talvez: 'Talvez' };
const nome = (s, id) => (id === app.me.id ? 'você' : esc(s.players.find((p) => p.id === id)?.name ?? '?'));
const btn = (acao, rotulo, classe = '', extra = '') => `<button class="pbtn ${classe}" data-act="${acao}" ${extra}>${rotulo}</button>`;
const relogio = (ms) => {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

let escolhendo = false; // escolhendo a quem pedir a dica
const TIPO = { identity: 'o seu personagem', category: 'a categoria do seu personagem' };

function cartao(s, p) {
  const eu = p.id === app.me.id;
  const vez = s.turnPlayerId === p.id;
  const fim = s.phase === 'roundResult';
  const status = p.status === 'solved' ? '✅ descobriu' : p.status === 'gaveup' ? '🏳️ desistiu'
    : s.phase === 'check' ? (p.ready ? '✔ pronto' : 'conferindo') : fim ? 'não descobriu' : vez ? '🎯 na vez' : '';
  const id = p.identity
    ? `<b>${esc(p.identity.name)}</b><small>${esc(p.identity.category)}</small>`
    : '<b class="segredo">?</b><small>sua identidade é secreta</small>';
  let troca = '';
  if (s.phase === 'check' && !eu && p.connected) {
    if (s.you.refused.includes(p.id)) troca = '<em>preferiu manter</em>';
    else if (s.you.asked.includes(p.id)) troca = '<em>pedido enviado…</em>';
    else {
      troca = btn('swapRequest', 'Trocar personagem', 'p-mini', `data-target="${p.id}" data-kind="identity"`);
      if (s.settings.categories.length > 1) troca += btn('swapRequest', 'Trocar categoria', 'p-mini', `data-target="${p.id}" data-kind="category"`);
    }
  }
  return `<li class="${vez ? 'vez' : ''} ${eu ? 'eu' : ''} ${p.connected ? '' : 'p-off'}">
    <header>${avatar(p)}<span>${esc(p.name)}${eu ? ' (você)' : ''}</span></header>
    <div class="ident">${id}</div>
    <footer><span>${status}${p.usedHint ? ' 💡' : ''}${p.connected ? '' : ' · desconectado'}</span><strong>${fim ? `+${p.roundScore} → ` : ''}${p.score} pts</strong></footer>
    ${troca}</li>`;
}

function painel(s) {
  const host = s.hostId === app.me.id;
  const eu = s.players.find((p) => p.id === app.me.id);
  if (s.phase === 'check') {
    const pedidos = s.you.incoming.map(({ from, kind }) => `<div class="aviso"><p><b>${nome(s, from)}</b> pediu para trocar ${TIPO[kind]}.</p>
      ${btn('swapAnswer', 'Alterar', 'sol', `data-from="${from}" data-change="1"`)}${btn('swapAnswer', 'Manter', '', `data-from="${from}"`)}</div>`).join('');
    return `${pedidos}<h3>Confira as identidades</h3><p>Se alguém recebeu uma difícil demais, peça a troca do personagem ou da categoria. O relógio começa quando todos estiverem prontos.</p>
      ${btn('ready', eu.ready ? 'Cancelar prontidão' : 'Pronto', eu.ready ? '' : 'sol grande', `data-value="${eu.ready ? '' : '1'}"`)}`;
  }
  if (s.phase === 'roundResult') {
    return `<h3>Fim da rodada ${s.round}</h3><p>Todas as identidades estão reveladas.</p>${host
      ? btn('nextRound', s.round < s.totalRounds ? 'Próxima rodada' : 'Ver ranking final', 'sol grande')
      : '<p>Aguardando o anfitrião continuar…</p>'}`;
  }
  const meu = s.turnPlayerId === app.me.id;
  const eraVez = meu && s.step === 'idle';
  if (!eraVez) escolhendo = false;
  const ajudar = s.you.helpFrom.map((id) => `<div class="aviso"><p><b>${nome(s, id)}</b> pediu uma dica. Ajude em voz alta, sem dizer o nome.</p>${btn('helpDone', 'Dica dada', 'sol', `data-from="${id}"`)}</div>`).join('');
  const ajudante = s.you.helper && s.players.find((p) => p.id === s.you.helper);
  const podePedir = !ajudante || (!s.you.helpDone && !ajudante.connected);
  const dica = !ajudante ? '' : `<p class="dica">💡 ${s.you.helpDone ? `${esc(ajudante.name)} já deu a sua dica.` : `Você pediu uma dica a ${esc(ajudante.name)}.`}</p>`;
  const conta = `<span class="passo" data-ate="${s.stepEndsAt}"></span>`;
  let corpo;
  if (!s.turnPlayerId) corpo = '<h3>Aguardando reconexão…</h3>';
  else if (s.step === 'vote') {
    if (meu) corpo = `<h3>Os outros estão votando ${conta}</h3>`;
    else corpo = s.you.voted ? `<h3>Voto registrado ${conta}</h3>`
      : `<h3>${nome(s, s.turnPlayerId)} acertou? ${conta}</h3><div class="linha">${btn('vote', 'Sim, acertou!', 'sim grande', 'data-approve="1"')}${btn('vote', 'Não, errou!', 'nao grande')}</div>`;
  } else if (s.step === 'guess') {
    corpo = `<h3>${meu ? 'Fale em voz alta quem você é!' : `Ouça o palpite de ${nome(s, s.turnPlayerId)}`} ${conta}</h3>`;
  } else if (meu) {
    const escolha = !escolhendo ? '' : `<div class="aviso"><p>A quem pedir a dica? (−25 pontos)</p>${s.players.filter((p) => p.id !== app.me.id && p.connected)
      .map((p) => btn('hint', esc(p.name), '', `data-target="${p.id}"`)).join('')}${btn('pickHint', 'Cancelar', 'p-mini')}</div>`;
    corpo = `<h3>Sua vez!</h3><p>Faça sua pergunta em voz alta e registre a resposta.</p>
      <div class="linha">${btn('answer', 'Sim', 'sim grande', 'data-value="sim"')}${btn('answer', 'Não', 'nao grande', 'data-value="nao"')}${btn('answer', 'Talvez', 'grande', 'data-value="talvez"')}</div>
      <div class="linha">${btn('guess', '🎤 Responder', 'violeta')}${btn('pickHint', podePedir ? '💡 Dica' : '💡 Dica usada', '', podePedir ? '' : 'disabled')}${btn('giveUp', 'Desistir')}</div>${escolha}
      <p class="pequeno">Toda resposta encerra sua vez.</p>`;
  } else {
    corpo = `<h3>Vez de ${nome(s, s.turnPlayerId)}</h3><p>Responda em voz alta: sim, não ou talvez.</p>`;
  }
  const ultima = s.lastAnswer ? `<p class="pequeno">Última resposta registrada: ${nome(s, s.lastAnswer.by)}, <b>${RESPOSTA[s.lastAnswer.value]}</b></p>` : '';
  const palpite = s.lastGuess ? `<p class="pequeno">Último palpite (${nome(s, s.lastGuess.by)}): <b>${s.lastGuess.ok === null ? 'sem votantes' : s.lastGuess.ok ? 'confirmado' : 'recusado'}</b></p>` : '';
  return ajudar + corpo + dica + ultima + palpite;
}

function render() {
  const s = app.S;
  if (!s.you) return;
  $('#prRound').textContent = `Rodada ${s.round}/${s.totalRounds}`;
  $('#prClock').dataset.ate = s.phase === 'turn' ? s.roundEndsAt : '';
  $('#prPanel').innerHTML = painel(s);
  $('#prCards').innerHTML = s.players.map((p) => cartao(s, p)).join('');
  tick();
}

function tick() {
  const s = app.S;
  if (!s || s.gameId !== 'persona') return;
  const clock = $('#prClock');
  const fim = +clock.dataset.ate;
  clock.textContent = !fim ? '--:--' : s.timeUp ? 'Tempo!' : relogio(fim - srvNow());
  clock.classList.toggle('fim', !!fim && fim - srvNow() < 60000);
  document.querySelectorAll('#persona .passo').forEach((e) => (e.textContent = `${Math.max(0, Math.ceil((+e.dataset.ate - srvNow()) / 1000))} s`));
}

function mount() {
  const view = document.createElement('section');
  view.id = 'persona';
  view.className = 'view';
  view.innerHTML = `<div class="pwrap"><div class="ptop"><button class="pbtn p-mini" id="btnLeavePersona">← Sair</button>
    <h2>Persona <small id="prRound"></small></h2><span id="prClock" role="timer">--:--</span></div>
    <div class="ppanel" id="prPanel" aria-live="polite"></div><ul class="pcards" id="prCards"></ul></div>`;
  $('#final').before(view);
  view.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const d = b.dataset;
    if (d.act === 'pickHint') { escolhendo = !escolhendo; return render(); }
    if (d.act === 'hint') escolhendo = false;
    if (d.act === 'giveUp' && !confirm('Desistir desta rodada? Sua pontuação nela será zero.')) return;
    const msg = { type: d.act };
    if (d.target) msg.target = d.target;
    if (d.kind) msg.kind = d.kind;
    if (d.from) { msg.from = d.from; msg.change = !!d.change; }
    if (d.act === 'ready') msg.value = !!d.value;
    if (d.act === 'answer') msg.value = d.value;
    if (d.act === 'vote') msg.approve = !!d.approve;
    act(msg);
  });
  // Categorias: mesmos chips do Tapple; o servidor só aceita do anfitrião e compartilha com todos.
  $('#settings').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-pcat]');
    if (!b) return;
    const cur = new Set(app.S.settings.categories);
    cur.has(b.dataset.pcat) ? cur.delete(b.dataset.pcat) : cur.add(b.dataset.pcat);
    act({ type: 'settings', settings: { categories: [...cur] } });
  });
  setInterval(tick, 200);
}

function renderSettings(s, host, seg) {
  $('#customBox').hidden = true;
  $('#settings').innerHTML = `<div class="setrow"><p>Rodadas</p><div class="seg">${[1, 3, 5].map((n) => `<button data-k="rounds" data-v="${n}" class="${s.settings.rounds === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="setrow"><label class="lb">🃏 Categorias</label><div class="chips">${s.categories.map((c) => `<button data-pcat="${esc(c)}" class="${s.settings.categories.includes(c) ? 'on' : ''}" aria-pressed="${s.settings.categories.includes(c)}">${esc(c)}</button>`).join('')}</div></div>
    <p class="hint">Tempo de cada rodada: ${Math.max(1, Math.min(s.players.length, 8) - 1) * 5} min. De 2 a 8 jogadores.</p>`;
}

export default {
  id: 'persona',
  viewId: 'persona',
  phases: ['check', 'turn', 'roundResult'],
  mount,
  reset() { escolhendo = false; },
  render,
  onStateChange(p, s) {
    if (s.gameId !== 'persona' || !s.you || !p.you) return;
    if (s.turnPlayerId === app.me.id && p.turnPlayerId !== app.me.id) { beep(880, .15); toast('Sua vez!'); }
    if (s.step === 'vote' && p.step !== 'vote' && s.turnPlayerId !== app.me.id) beep(520, .2);
    if (s.you.incoming.length > p.you.incoming.length) { beep(600, .12); toast('Chegou um pedido de troca'); }
    if (s.you.helpFrom.length > p.you.helpFrom.length) { beep(600, .12); toast('Pediram uma dica para você'); }
  },
  lobby: {
    render: renderSettings,
    startBlocker: (s) => (s.players.length > 8 ? 'O Persona aceita no máximo 8 jogadores.'
      : s.settings.categories.length ? null : 'Selecione pelo menos uma categoria.'),
  },
  final: {
    subtitle: (iWon) => (iWon ? '🎉 Parabéns, grande dedução!' : 'Boa partida! Quem sabe na próxima…'),
    detail: (r) => `${r.score} pts`,
  },
  share: {
    whatsapp: 'Bora jogar Persona no FraloGames? 🎭 Entra na minha sala: ',
    title: 'FraloGames: Persona',
    text: 'Bora jogar? Entra na minha sala:',
  },
};
