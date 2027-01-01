# Persona

De 2 a 8 jogadores, 1, 3 ou 5 rodadas (padrão 3). Cada um vê as identidades dos outros, nunca a própria.
As perguntas e respostas são faladas; o aplicativo só registra.

## Regras implementadas
- **Categorias:** o anfitrião escolhe entre as 7 antes da partida; a escolha aparece para todos. O sorteio
  usa só as escolhidas. Sem nenhuma, a partida não começa.
- **Conferência:** pedidos de troca de personagem ou de categoria, sem limite de quantidade. Só o alvo é
  avisado e escolhe "Alterar" ou "Manter". "Manter" bloqueia novos pedidos (dos dois tipos) daquele
  solicitante, naquela rodada. A troca de categoria exige ao menos duas categorias escolhidas.
  Se as identidades da categoria acabarem, voltam as já descartadas que ninguém está usando.
  O relógio começa quando todos os conectados tocam em "Pronto".
- **Tempo:** (jogadores − 1) × 5 minutos por rodada, compartilhado. Não há limite por pergunta.
- **Turno:** a pergunta é falada; o jogador registra Sim, Não ou Talvez, e **qualquer resposta passa a vez**.
- **Palpite:** 10 s para falar e 10 s para votar. Confirma com mais de 50% dos conectados, sem o próprio
  jogador. Quem não vota não confirma. Sem votantes, o palpite é cancelado sem penalidade.
- **Dica:** uma por rodada. É um pedido a outro participante, que responde em voz alta e marca "Dica dada".
  O aplicativo não mostra texto de dica. Se o escolhido cair antes de ajudar, pode-se escolher outro.
- **Relógio zerado:** o palpite e a votação em andamento terminam; nenhuma ação nova começa.
- **Fim da rodada:** todos resolveram ou desistiram, ou o tempo acabou. As identidades são reveladas e o
  anfitrião avança.

## Pontuação (por rodada, acumulada)
- Acerto: 100 + bônus − 25 (se pediu dica) − 10 por palpite errado, mínimo 0.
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
Do navegador: `settings {rounds, categories}`, `swapRequest {target, kind: identity|category}`,
`swapAnswer {from, change}`, `ready {value}`, `answer {value: sim|nao|talvez}`, `hint {target}`,
`helpDone {from}`, `guess`, `vote {approve}`, `giveUp`, `nextRound`.
Do servidor: `state`, diferente para cada participante (`you` traz pedidos de troca, de dica e o voto).

## Estados
`lobby → check → turn → roundResult → check … → final → lobby`.
Passos dentro de `turn`: `idle → guess → vote`.

## Testes
`test/persona.test.js` (relógio simulado e um caso com WebSocket real).

## Pendências
- Faixa etária dos participantes e das identidades: não implementada.
- O banco contém 140 identidades em sete categorias; as dicas foram revisadas para favorecer associação e contexto.
- Se todos os que ainda tentam estiverem desconectados, a rodada espera até alguém voltar ou o tempo acabar.
- Sem pausa e sem encerramento da rodada pelo anfitrião.
- Balanceamento de tempo e pontos a ajustar com partidas reais.
