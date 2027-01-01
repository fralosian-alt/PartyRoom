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
  const logo = await fetch(`${srv.url}/brand-symbol.svg`);
  assert.equal(logo.status, 200);
  assert.match(logo.headers.get('content-type'), /image\/svg\+xml/);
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

test('Início, Jogos e Sala têm views próprias e a navegação respeita o histórico', () => {
  const html = ler('index.html');
  for (const id of ['home', 'games', 'lobby']) {
    assert.match(html, new RegExp(`<section id="${id}" class="view portal(?: active)?"`));
  }
  const games = html.match(/<section id="games"[\s\S]*?<\/section>/)?.[0] || '';
  assert.match(games, /id="catalog"/);
  const home = html.match(/<section id="home"[\s\S]*?<\/section>/)?.[0] || '';
  assert.doesNotMatch(home, /id="catalog"/);
  const router = ler('js/core/router.js');
  assert.match(router, /history\.pushState/);
  assert.match(router, /addEventListener\('popstate'/);
  assert.doesNotMatch(router, /scrollIntoView/);
});

test('marca oficial usa o símbolo aprovado, aparece no favicon e mantém composição responsiva', () => {
  const html = ler('index.html');
  const logo = ler('brand-symbol.svg');
  assert.match(html, /<title>FraloGames — Onde o jogo vira história<\/title>/);
  assert.match(html, /name="description" content="FraloGames/);
  assert.match(html, /property="og:title" content="FraloGames/);
  assert.match(html, /rel="icon" type="image\/svg\+xml" href="\/brand-symbol\.svg"/);
  assert.equal((html.match(/class="plogo"/g) || []).length, 3);
  assert.equal((html.match(/class="brand-mark" src="\/brand-symbol\.svg"/g) || []).length, 3);
  assert.match(html, /class="brand-tagline">Onde o jogo vira história\.<\/span>/);
  assert.match(logo, /viewBox="0 0 300 270"/);
  assert.match(logo, /M91 40C96 31 108 29 120 34L235 82/);
  assert.match(logo, /fill="#ff7626"/);
  assert.match(logo, /prefers-reduced-motion:reduce/);
  const styles = ler('css/app.css');
  assert.match(styles, /grid-template-columns:30% 70%/);
  assert.match(styles, /--fg-font-brand/);
});

test('CRT mostra somente minigames disponíveis e alterna respeitando movimento reduzido', () => {
  const art = ler('js/screens/art.js');
  const main = ler('js/main.js');
  const styles = ler('css/app.css');
  assert.match(main, /CATALOG\.flatMap\(\(g, index\) => isAvailable\(g\)/);
  assert.match(art, /available\.map\(\(\{name,index\}\)/);
  // a alternância de canais fica em brand/crt.js; o símbolo abre o ciclo
  const crt = ler('js/brand/crt.js');
  assert.match(main, /initCrt\(\$\('#scene'\)\)/);
  assert.match(art, /crt-card crt-brand active/);
  assert.match(crt, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\) \{\n\s*createSymbol\(host, \{ still: true \}\);\n\s*return;/);
  assert.match(crt, /!document\.hidden/);
  assert.match(styles, /\.portal \.crt-card\.active\{opacity:1\}/);
  assert.match(styles, /prefers-reduced-motion:reduce/);
});

test('fontes públicas não exibem nomes nem slogan da identidade anterior', () => {
  const text = [...JS, ...CSS, 'index.html'].map(ler).join('\n');
  assert.doesNotMatch(text, /PartyRoom|Na Ponta da Língua/i);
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
