// Jogos com interface no navegador. O estado da sala informa qual é o jogo (gameId).
import { app } from '../core/state.js';
import tapple from './tapple/index.js';
import persona from './persona/index.js';

export const games = new Map([[tapple.id, tapple], [persona.id, persona]]);
export const currentGame = () => games.get(app.S?.gameId) || tapple;
