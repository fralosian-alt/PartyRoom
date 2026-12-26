// HTML próprio do Tapple, inserido nos pontos marcados em index.html.
export const gameView = `
  <header class="topbar">
    <button class="icon" id="btnLeaveGame" aria-label="Sair">←</button>
    <div class="t"><span class="codepill" id="gCode"></span> <span id="gRound" style="margin-left:6px"></span></div>
    <button class="icon" id="btnDeck" aria-label="Baralho">🃏 <span id="deckCount"></span></button>
    <button class="icon" id="btnSound" aria-label="Som">🔊</button>
  </header>
  <div class="strip" id="strip"></div>
  <main class="arena">
    <div class="stage">
      <div class="card3d noanim" id="card"><div class="inner">
        <div class="face back">?</div>
        <div class="face front"><span class="e" id="cardEmoji"></span><span class="th" id="cardTheme"></span></div>
      </div></div>
      <div class="timer idle" id="timer">
        <svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="44"/><circle class="prog" id="ring" cx="50" cy="50" r="44"/></svg>
        <div class="tnum" id="tnum"></div>
      </div>
      <div class="banner" id="banner"></div>
    </div>
    <div class="board" id="board"></div>
  </main>
`;

export const lobbyExtras = `
        <div id="customBox" hidden>
          <label class="lb" for="themeInput" style="margin-top:4px">Adicionar tema próprio</label>
          <div class="row"><input class="field" id="themeInput" maxlength="48" placeholder="Ex.: Coisas de camping" style="text-transform:none;letter-spacing:0;text-align:left;font-size:1rem"><button class="btn" id="btnAddTheme">＋</button></div>
        </div>
        <div class="chips" id="customChips" style="margin-top:8px"></div>
`;

export const modals = `
<!-- RESULTADO DA RODADA -->
<div class="modal" id="resultModal"><div class="sheet">
  <div class="big" id="resEmoji"></div>
  <h2 id="resTitle"></h2>
  <p class="sub" id="resSub"></p>
  <div class="hearts" id="resHearts"></div>
  <div class="mini-score" id="resScore"></div>
  <div class="countdown" id="resCount"></div>
  <button class="btn primary" id="btnNext" hidden></button>
</div></div>

<!-- BARALHO -->
<div class="modal" id="deckModal"><div class="sheet">
  <h2>🃏 Baralho de temas</h2>
  <p class="sub" id="deckSub"></p>
  <div class="deckgrid" id="deckGrid"></div>
  <button class="btn" id="btnReshuffle" hidden>🔀 Embaralhar de novo</button>
  <button class="btn primary" id="btnCloseDeck" style="margin-left:6px">Fechar</button>
</div></div>

`;
