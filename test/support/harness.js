'use strict';
// Apoio aos testes de integração: sobe o server.js real e simula navegadores via WebSocket.
const { spawn } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');
const assert = require('node:assert/strict');
const WebSocket = require('ws');

const RAIZ = path.join(__dirname, '..', '..');

const portaLivre = () =>
  new Promise((ok, erro) => {
    const s = net.createServer();
    s.on('error', erro);
    s.listen(0, () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });

async function iniciarServidor({ relogio = false } = {}) {
  const port = await portaLivre();
  const args = relogio ? ['-r', path.join(__dirname, 'relogio.js')] : [];
  const proc = spawn(process.execPath, [...args, 'server.js'], {
    cwd: RAIZ,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
  });
  const srv = { proc, port, url: `http://127.0.0.1:${port}`, erros: '', clientes: [] };
  proc.stderr.on('data', (d) => (srv.erros += d));
  await new Promise((ok, erro) => {
    proc.stdout.on('data', (d) => String(d).includes('rodando') && ok());
    proc.once('exit', (c) => erro(new Error(`servidor saiu (${c}): ${srv.erros}`)));
  });
  srv.adiantar = (ms) =>
    new Promise((ok) => {
      proc.once('message', ok);
      proc.send({ adiantarMs: ms });
    });
  srv.parar = async () => {
    for (const c of srv.clientes) c.ws.terminate();
    if (proc.exitCode === null) {
      const fim = new Promise((ok) => proc.once('exit', ok));
      proc.kill();
      await fim;
    }
  };
  return srv;
}

class Cliente {
  constructor(srv) {
    this.msgs = [];
    this.state = null;
    this.ouvintes = new Set();
    this.ws = new WebSocket(`ws://127.0.0.1:${srv.port}`);
    this.aberto = new Promise((ok, erro) => {
      this.ws.once('open', ok);
      this.ws.once('error', erro);
    });
    this.fechado = new Promise((ok) => this.ws.once('close', (code) => ok(code)));
    this.ws.on('error', () => {});
    this.ws.on('message', (raw) => {
      const m = JSON.parse(raw);
      this.msgs.push(m);
      if (m.type === 'state') this.state = m.state;
      if (m.type === 'joined') Object.assign(this, { id: m.playerId, token: m.token, code: m.code });
      for (const f of [...this.ouvintes]) f();
    });
    srv.clientes.push(this);
  }
  send(m) {
    this.ws.send(typeof m === 'string' ? m : JSON.stringify(m));
  }
  esperar(pred, oque, ms = 15000) {
    return new Promise((ok, erro) => {
      const checar = () => {
        const r = pred();
        if (!r) return;
        clearTimeout(t);
        this.ouvintes.delete(checar);
        ok(r);
      };
      const t = setTimeout(() => {
        this.ouvintes.delete(checar);
        erro(new Error(`tempo esgotado esperando: ${oque}`));
      }, ms);
      this.ouvintes.add(checar);
      checar();
    });
  }
  async ate(pred, oque, ms) {
    await this.esperar(() => this.state && pred(this.state), oque, ms);
    return this.state;
  }
  /** Garante que o servidor já processou tudo o que este cliente enviou. */
  async sincronizar() {
    const t = Math.random();
    this.send({ type: 'ping', t });
    await this.esperar(() => this.msgs.some((m) => m.type === 'pong' && m.t === t), 'pong');
  }
  /** Envia e devolve as mensagens recebidas em resposta direta a este cliente. */
  async enviar(m) {
    await this.sincronizar(); // descarta atualizações que ainda estavam a caminho
    const de = this.msgs.length;
    this.send(m);
    await this.sincronizar();
    return this.msgs.slice(de).filter((x) => x.type !== 'pong');
  }
  async fechar() {
    this.ws.close();
    await this.fechado;
  }
}

async function conectar(srv) {
  const c = new Cliente(srv);
  await c.aberto;
  return c;
}

/** Cria uma sala com os nomes dados; o primeiro é o anfitrião. */
async function sala(srv, ...nomes) {
  const todos = [];
  for (const name of nomes) {
    const c = await conectar(srv);
    c.send(todos.length ? { type: 'join', code: todos[0].code, name } : { type: 'create', name });
    await c.ate((s) => s.players.some((p) => p.id === c.id), `entrada de ${name}`);
    todos.push(c);
  }
  await todos[0].ate((s) => s.players.length === nomes.length, 'sala completa');
  return todos;
}

async function configurar(host, settings) {
  await host.enviar({ type: 'settings', settings });
  for (const [k, v] of Object.entries(settings)) assert.deepEqual(host.state.settings[k], v, k);
}

async function iniciar(host) {
  host.send({ type: 'start' });
  return host.ate((s) => s.phase === 'playing', 'início da partida');
}

const daVez = (clientes) => clientes.find((c) => c.id === clientes[0].state.turnPlayerId);
const jogador = (state, c) => state.players.find((p) => p.id === c.id);

/** O jogador da vez escolhe a próxima letra livre. */
async function passarVez(clientes) {
  const obs = clientes.find((c) => c.ws.readyState === 1);
  const { usedLetters, letters, turnPlayerId } = obs.state;
  const livre = letters.find((l) => !usedLetters.some((u) => u.l === l));
  const c = clientes.find((x) => x.id === turnPlayerId);
  c.send({ type: 'pick', letter: livre });
  await Promise.all(
    clientes
      .filter((x) => x.ws.readyState === 1)
      .map((x) => x.ate((s) => s.usedLetters.length > usedLetters.length || s.phase !== 'playing', 'letra'))
  );
  return livre;
}

module.exports = { iniciarServidor, conectar, sala, configurar, iniciar, daVez, jogador, passarVez };
