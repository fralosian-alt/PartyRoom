import { $ } from '../core/util.js';
import { games } from '../games/registry.js';
import { ART, svg } from './art.js';

// Só jogos com módulo registrado podem ser iniciados. Limites só onde o documento já define.
export const CATALOG = [
  ['tapple', 'Tapple', '#ff8a3d', 'Fale uma palavra do tema antes que o tempo acabe.', 2, 12],
  ['persona', 'Persona', '#b7a6ff', 'Todos sabem quem você é, menos você.', 2, 8],
  ['verdadeiro-ou-falso', 'Verdadeiro ou Falso', '#35d6c8', 'Decida se a afirmação é verdade.'],
  ['xadrez-da-memoria', 'Xadrez da Memória', '#8fb4ff', 'Ache o pino da cor sorteada.'],
  ['quanto-custa', 'Quanto Custa?', '#8ee08a', 'Chegue o mais perto do preço.'],
  ['mimica', 'Mímica', '#ff8fc7', 'Um faz gestos, os outros adivinham.'],
  ['votacao-secreta', 'Votação Secreta', '#ff9a8f', 'Vote sem ninguém saber em quem.'],
  ['sequencia', 'Sequência', '#ffd84d', 'Repita uma sequência que não para de crescer.'],
  ['roda-a-roda', 'Roda a Roda', '#6fd3ff', 'Descubra as palavras letra por letra.'],
  ['stop', 'Stop', '#cdbbff', 'Uma letra, várias categorias, muita pressa.'],
].map(([id, name, color, desc, min, max], i) => ({ id, name, color, desc, min, max, art: () => svg(ART[i]()) }));

export const gameById = (id) => CATALOG.find((g) => g.id === id);
export const isAvailable = (g) => games.has(g.id);
export const playersText = (g) => (g.min ? `${g.min} a ${g.max} jogadores` : 'Jogadores a definir');
export const tag = (g) => (isAvailable(g) ? '<span class="tag ok">Disponível</span>' : '<span class="tag">Em breve</span>');

let filter = 'Todos';

function updateDeck() {
  const grid = $('#grid');
  const cards = [...grid.querySelectorAll('.game')];
  if (!cards.length || !grid.clientWidth) return;
  const center = grid.scrollLeft + grid.clientWidth / 2;
  const dist = cards.map((c) => Math.abs(center - (c.offsetLeft + c.offsetWidth / 2)));
  const best = dist.indexOf(Math.min(...dist));
  cards.forEach((c, i) => c.classList.toggle('active', i === best));
  [...$('#dots').children].forEach((d, i) => d.classList.toggle('on', i === best));
}
export const refreshDeck = () => setTimeout(updateDeck, 40);

function renderCatalog() {
  $('#filters').innerHTML = ['Todos', 'Disponível', 'Em breve']
    .map((f) => `<button data-f="${f}" class="${f === filter ? 'on' : ''}" aria-pressed="${f === filter}">${f}</button>`).join('');
  const list = CATALOG.filter((g) => filter === 'Todos' || (filter === 'Disponível') === isAvailable(g));
  $('#grid').innerHTML = list.map((g, i) => `<button class="game${i ? '' : ' active'}" data-game="${g.id}" style="--c:${g.color}"><span class="pic" aria-hidden="true">${g.art()}</span><span class="info"><b>${g.name}</b><span class="d">${g.desc}</span><span class="meta">${tag(g)}${playersText(g)}</span></span></button>`).join('');
  $('#dots').innerHTML = list.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('');
  $('#grid').scrollLeft = 0;
  refreshDeck();
}

export function initCatalog(onPick) {
  $('#filters').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { filter = b.dataset.f; renderCatalog(); } });
  $('#grid').addEventListener('click', (e) => { const b = e.target.closest('.game'); if (b) onPick(gameById(b.dataset.game)); });
  $('#grid').addEventListener('scroll', () => requestAnimationFrame(updateDeck), { passive: true });
  renderCatalog();
}
