'use strict';
// Arquivos do navegador: existência, tipos, cache, importações e regras de dependência.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const h = require('./support/harness');

const PUB = path.join(__dirname, '..', 'public');
const ler = (f) => fs.readFileSync(path.join(PUB, f), 'utf8');
const listar = (d) => fs.readdirSync(path.join(PUB, d), { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? listar(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const JS = listar('js');
const CSS = listar('css');
const importacoes = (f) => [...ler(f).matchAll(/^import\s+(.+?)\s+from\s+'([^']+)';/gm)]
  .map((m) => ({ nomes: m[1], alvo: path.posix.join(path.posix.dirname(f), m[2]) }));

let srv;
before(async () => (srv = await h.iniciarServidor()));
after(async () => srv.parar());

test('todos os arquivos são servidos com o tipo certo e sem cache', async () => {
  for (const f of [...JS, ...CSS]) {
    const r = await fetch(`${srv.url}/${f}`);
    assert.equal(r.status, 200, f);
    assert.match(r.headers.get('content-type'), f.endsWith('.js') ? /javascript/ : /text\/css/, f);
    assert.equal(r.headers.get('cache-control'), 'no-cache', f);
  }
});

test('index.html usa caminhos absolutos e não tem CSS nem lógica embutidos', () => {
  const html = ler('index.html');
  assert.ok(!/<style[\s>]/.test(html));
  assert.equal([...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>/g)].length, 0);
  const locais = [...html.matchAll(/(?:src|href)="([^"#]+\.(?:js|css))"/g)].map((m) => m[1]);
  assert.ok(locais.length >= 4);
  for (const u of locais) {
    assert.ok(u.startsWith('/'), u);
    assert.ok(fs.existsSync(path.join(PUB, u)), u);
  }
});

test('sintaxe dos módulos', () => {
  for (const f of JS) {
    const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: ler(f), encoding: 'utf8' });
    assert.equal(r.status, 0, `${f}: ${r.stderr}`);
  }
});

test('cada importação aponta para um arquivo e um nome exportado', () => {
  for (const f of JS) {
    for (const { nomes, alvo } of importacoes(f)) {
      assert.ok(JS.includes(alvo), `${f} importa ${alvo}`);
      const codigo = ler(alvo);
      if (!nomes.startsWith('{')) assert.match(codigo, /^export default /m, `${f}: ${alvo}`);
      else {
        for (const n of nomes.replace(/[{}\s]/g, '').split(',')) {
          assert.match(codigo, new RegExp(`^export (const|let|function) ${n.replace(/\$/g, '\\$')}(?![\\w$])|^export const [^\\n]*[,\\s]${n.replace(/\$/g, '\\$')} =`, 'm'), `${f}: ${n} em ${alvo}`);
        }
      }
    }
  }
});

test('regras de dependência e ausência de ciclos', () => {
  for (const f of JS) {
    for (const { alvo } of importacoes(f)) {
      if (f.startsWith('js/core/') && f !== 'js/core/router.js') assert.ok(!/^js\/(games|screens)\//.test(alvo), `${f} → ${alvo}`);
      if (f.startsWith('js/games/tapple/')) assert.ok(/^js\/(core|games\/tapple)\//.test(alvo), `${f} → ${alvo}`);
      if (alvo.startsWith('js/games/tapple/') && !f.startsWith('js/games/tapple/')) assert.equal(f, 'js/games/registry.js');
    }
  }
  const feitos = new Set();
  const visitar = (f, pilha) => {
    assert.ok(!pilha.includes(f), `ciclo: ${[...pilha, f].join(' → ')}`);
    if (feitos.has(f)) return;
    for (const { alvo } of importacoes(f)) visitar(alvo, [...pilha, f]);
    feitos.add(f);
  };
  JS.forEach((f) => visitar(f, []));
});
