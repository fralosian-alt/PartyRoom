# Persona

De 2 a 8 jogadores, 1, 3 ou 5 rodadas (padrão 3). Cada um vê as identidades dos outros, nunca a própria.
As perguntas e respostas são faladas; o aplicativo só registra.

## Regras implementadas
- **Conferência:** cada jogador pode fazer até 2 pedidos de troca por rodada. Só o alvo é avisado e escolhe
  "Alterar" ou "Manter". "Manter" bloqueia novos pedidos apenas daquele solicitante, na rodada.
  O relógio começa quando todos os conectados tocam em "Pronto".
- **Tempo:** (jogadores − 1) × 5 minutos por rodada, compartilhado.
- **Turno:** "Fazer pergunta" abre 10 s para registrar Sim, Não ou Talvez. Qualquer resposta encerra a vez e
  passa ao próximo jogador elegível, seguindo a ordem da sala. Se o tempo da pergunta acabar sem registro,
  a vez continua com o mesmo jogador; não há avanço automático por tempo entre respostas.
- **Palpite:** 10 s para falar e 10 s para votar. Confirma com mais de 50% dos conectados, sem o próprio
  jogador. Quem não vota não confirma. Sem votantes, o palpite é cancelado sem penalidade.
- **Dica:** uma por rodada, cadastrada no banco, visível só para quem pediu.
- **Relógio zerado:** a ação em andamento (pergunta, palpite e votação) termina; nenhuma outra começa.
- **Fim da rodada:** todos resolveram ou desistiram, ou o tempo acabou. As identidades são reveladas e o
  anfitrião avança.

## Pontuação (por rodada, acumulada)
- Acerto: 100 + bônus − 25 (se usou dica) − 10 por palpite errado, mínimo 0.
- Bônus: 50 × tempo restante ÷ tempo da rodada, medido ao tocar em "Responder".
- Sem acerto ou com desistência: 0. Empates dividem a posição.

## Conexão
- Quem cai na própria vez perde a vez, sem penalidade (se já estiver em votação, ela continua).
- Desconectados não contam no quórum.
- Durante a partida, a vaga só é retomada pelo mesmo navegador (o apelido não basta).
- "Sair" durante a partida é definitivo.

## Arquitetura
- `server/games/persona/` (regras e identidades), `public/js/games/persona/`, `public/css/games/persona.css`.
- O núcleo ganhou: estado por participante (`perPlayer`), temporizadores nomeados, `maxPlayers`,
  `protectSeats` e o gancho `onPresence`.

## Mensagens WebSocket
Do navegador: `swapRequest {target}`, `swapAnswer {from, change}`, `ready {value}`, `ask`,
`answer {value: sim|nao|talvez}`, `hint`, `guess`, `vote {approve}`, `giveUp`, `nextRound`.
Do servidor: `state`, diferente para cada participante (`you` traz dica, pedidos e voto próprios).

## Estados
`lobby → check → turn → roundResult → check … → final → lobby`.
Passos dentro de `turn`: `idle → question` ou `idle → guess → vote`.

## Testes
`test/persona.test.js` (relógio simulado e um caso com WebSocket real).

## Pendências
- Faixa etária dos participantes e das identidades: não implementada.
- O banco contém 140 identidades em sete categorias; as dicas foram revisadas para favorecer associação e contexto.
- Se todos os que ainda tentam estiverem desconectados, a rodada espera até alguém voltar ou o tempo acabar.
- Sem pausa e sem encerramento da rodada pelo anfitrião.
- Balanceamento de tempo e pontos a ajustar com partidas reais.
