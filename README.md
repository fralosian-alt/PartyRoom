# FraloGames — onde o jogo vira história

Portal de jogos multiplayer em tempo real. Uma pessoa cria a sala, copia o link, manda no WhatsApp — os amigos entram direto pelo navegador, cada um no seu celular ou computador. Nada para instalar.

## Rodar localmente

```bash
npm install
npm start
# abra http://localhost:3000
```

Para testar com amigos na mesma rede Wi‑Fi, use o IP da sua máquina (ex.: `http://192.168.0.10:3000`).

## Publicar na internet (link público)

A aplicação é um único servidor Node.js (HTTP + WebSocket). Qualquer hospedagem que rode Node e aceite WebSockets serve.

### Opção mais simples: Render (plano gratuito)

1. Suba esta pasta para um repositório no GitHub.
2. Em <https://render.com>: **New → Blueprint** (ou **New → Web Service**) e escolha o repositório.
   O arquivo `render.yaml` já configura tudo (build `npm install`, start `npm start`, health check `/health`).
3. Quando terminar o deploy, o Render mostra a URL pública (`https://seu-app.onrender.com`). É só abrir, criar a partida e compartilhar o link.

Outras opções que funcionam do mesmo jeito: Railway, Fly.io, Koyeb, um VPS com `pm2` + nginx (lembre de habilitar o upgrade de WebSocket).

> **Observações do plano gratuito:** o serviço "dorme" após alguns minutos sem uso (o primeiro acesso demora ~30 s para acordar) e, ao reiniciar, as salas em andamento são perdidas — elas vivem na memória do servidor. Para uma noite de jogo com amigos isso não costuma ser problema.

## Como o jogo funciona

- **Salas**: código de 5 letras + link `/sala/CODIGO`. Várias salas independentes ao mesmo tempo.
- **Servidor manda em tudo**: turnos, cronômetro, letras usadas e eliminações são decididos no servidor; os navegadores só exibem e enviam o clique. Só o jogador da vez consegue escolher letra, e uma letra nunca é aceita duas vezes.
- **Cronômetro sincronizado**: o servidor envia o instante exato em que cada turno termina; cada navegador mede a diferença de relógio com o servidor e desenha a contagem a partir disso.
- **Reconexão**: o navegador guarda um token da sessão. Atualizou a página, a internet caiu ou o celular bloqueou? A conexão volta sozinha e o jogador retoma de onde estava. Se limpou os dados do navegador, basta entrar de novo com o mesmo nome.
- **Anfitrião**: quem cria a sala inicia a partida, configura tudo, reordena jogadores e avança as rodadas. Se o anfitrião desconectar, o papel passa para outro jogador conectado.

### Configurações (na sala de espera)

Tempo por turno (5/10/15/20 s), modo eliminatório (2/3/5 vidas) ou número fixo de rodadas (3–15), máximo de jogadores, conjunto de letras (21 sem K W X Y Z, ou as 26), categorias de temas, ordem dos jogadores (setas ou sorteio) e temas próprios.

## Adicionar temas

- **Pela interface**: o anfitrião digita um tema novo na sala de espera ("Adicionar tema próprio").
- **Permanente**: edite `server/games/tapple/themes.js` e acrescente uma linha em `RAW`: `['categoria', '🎯', 'Texto do tema']`. Para criar uma categoria, inclua em `CATEGORIES` também.

## Estrutura

```
server.js                   entrada HTTP + WebSocket
server/core/                salas, jogadores, lobby, roteamento, envio e temporizadores
server/games/registry.js    jogos disponíveis
server/games/tapple/        regras e temas do Tapple
themes.js                   atalho de compatibilidade para os temas
public/index.html           telas comuns e pontos de montagem do jogo
public/css/                 base, portal e games/tapple
public/js/core/             conexão, sessão, rotas, som e componentes comuns
public/js/screens/          início, sala de espera e tela final
public/js/games/            registro e interface de cada jogo
public/brand-symbol.svg     símbolo oficial FraloGames e favicon
public/js/brand/            símbolo animado, TV CRT e transições
public/js/vendor/           biblioteca de QR Code (qrcode-generator 1.4.4, licença MIT)
public/css/app.css          identidade visual do portal FraloGames
docs/PERSONA.md             regras e protocolo do Persona
test/                       testes automatizados (npm test)
render.yaml                 configuração de deploy no Render
```
