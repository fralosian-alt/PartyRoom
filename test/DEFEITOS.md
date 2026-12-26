# Defeitos e suspeitas

Encontrados no commit `c36b756`. Locais atualizados após a Etapa 1.

| ID | Descrição | Evidência | Situação |
|----|-----------|-----------|----------|
| D1 | `GET /%00` derruba o servidor | reproduzido | **corrigido** |
| D2 | Tema próprio é cortado em 16 caracteres | reproduzido | **pendente** |
| D3 | Início recusado remove jogadores desconectados | reproduzido | **pendente** |
| D4 | Duas abas na mesma sala se desconectam em ciclo | reproduzido em navegador | **pendente** |

## D1: corrigido
- Causa: `fs.readFile` lança exceção síncrona para caminho com byte nulo, sem tratamento. O processo
  encerrava e todas as salas em memória eram perdidas.
- Correção: `server.js` responde 400 antes de tentar ler o arquivo.
- Teste: `http-malformado.test.js`.
- Não verificado no servidor publicado. A proteção só vale lá depois de um novo deploy.

## D2: pendente
- Causa: `addTheme` (`server/games/tapple/index.js`) usa `cleanName`, que limita a 16, antes do limite pretendido de 48.
- Teste: `defeitos-conhecidos.test.js`, marcado como `todo`.

## D3: pendente
- Causa: em `start` (`server/core/lobby.js`), os desconectados são removidos antes da verificação de 2 jogadores.
- Efeito: quem caiu perde a vaga sem os 45 s de tolerância.
- Teste: `defeitos-conhecidos.test.js`, marcado como `todo`.

## D4: pendente (correção em etapa separada)
- O servidor fecha a aba antiga com código 4000, mas `ws.onclose` (`public/js/core/net.js`) ignora o
  código e reconecta, derrubando a outra aba repetidamente.
- Reproduzido em Chromium: 13 conexões por aba em 10 s.
