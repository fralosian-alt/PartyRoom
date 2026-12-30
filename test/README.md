# Testes do Na Ponta da Língua

    npm install
    npm test      # cerca de 3 minutos; usa os tempos reais do jogo

Resultado esperado: 86 testes, 84 aprovados, 0 falhas e 2 `todo` (D2 e D3).
Nos testes `todo`, a saída mostra `not ok ... # TODO`; isso não reprova a suíte.

| Arquivo | Cobertura |
|---------|-----------|
| `sala.test.js` | HTTP, criação, entrada, lobby, permissões e limites |
| `partida.test.js` | turnos, letras, tempo esgotado, os dois modos, baralho e revanche |
| `conexao.test.js` | queda, reconexão, troca de anfitrião e retomada |
| `limpeza.test.js` | 45 s no lobby e 30 min sem ninguém (relógio adiantado só no teste) |
| `http-malformado.test.js` | requisições malformadas não derrubam o servidor nem afetam salas (D1) |
| `protocolo.test.js` | mensagens WebSocket idênticas às gravadas antes da separação em módulos |
| `frontend.test.js` | arquivos do navegador, importações e regras de dependência |
| `d4-duas-abas.test.js` | duas abas na mesma sala não se derrubam em ciclo (D4) |
| `persona.test.js` | regras, segredo, turnos, votação, relógios e pontuação do Persona |
| `qr.test.js` | geração do QR Code do convite |
| `nucleo.test.js` | núcleo com jogo fictício, temporizadores e separação dos módulos |
| `defeitos-conhecidos.test.js` | D2 e D3, pendentes |
| `support/` | cliente simulado, controle de relógio e sorteios fixos |
| `fixtures/protocolo.json` | gravação do protocolo (commit `cd43df0`) |

Ver `DEFEITOS.md` para os defeitos pendentes (D2 e D3) e os corrigidos (D1 e D4).

## Limitações
- Cobrem o servidor por HTTP e WebSocket. Não cobrem o comportamento da interface no navegador.
- Executados com Node 22. Node 18 e 20 e Windows não foram testados.
- O servidor aceita 30 mensagens por segundo por conexão: considere isso em testes novos.
