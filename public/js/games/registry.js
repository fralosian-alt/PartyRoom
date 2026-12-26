// Jogos com interface no navegador. O estado do servidor ainda não informa o jogo: há só o Tapple.
import tapple from './tapple/index.js';

export const games = new Map([[tapple.id, tapple]]);
export const currentGame = () => tapple;
