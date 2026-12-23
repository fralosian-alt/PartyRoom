'use strict';
// Defeitos do comportamento ATUAL. Cada teste descreve o comportamento esperado e está
// marcado como `todo`: falha sem reprovar a suíte. Ao corrigir, remover o `todo`.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./support/harness');

async function comServidor(fn) {
  const srv = await h.iniciarServidor();
  try {
    await fn(srv);
  } finally {
    await srv.parar();
  }
}

test('D2: tema próprio deve aceitar até 48 caracteres', { todo: 'D2' }, () =>
  comServidor(async (srv) => {
    const [a] = await h.sala(srv, 'Ana');
    const texto = 'Coisas que se leva para a praia';
    await a.enviar({ type: 'addTheme', text: texto });
    assert.equal(a.state.custom[0].t, texto);
  }));

test('D3: início recusado não deve remover jogadores desconectados', { todo: 'D3' }, () =>
  comServidor(async (srv) => {
    const [a, b] = await h.sala(srv, 'Ana', 'Bia');
    await b.fechar();
    await a.ate((s) => !h.jogador(s, b).connected, 'queda');
    await a.enviar({ type: 'start' });
    const c = await h.conectar(srv);
    const msgs = await c.enviar({ type: 'rejoin', code: a.code, token: b.token });
    assert.equal(msgs[0].type, 'joined', 'a vaga sumiu: ' + msgs[0].msg);
  }));
