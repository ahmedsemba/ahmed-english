(() => {
"use strict";
const $ = id => document.getElementById(id);
const notice = $("gameNotice");
let activeGame = "xo";
const scores = {x:0,o:0,xDraw:0,red:0,yellow:0,cDraw:0};
const announce = message => { notice.textContent = message; };

function showGame(game) {
  activeGame = game;
  $("xoPanel").hidden = game !== "xo";
  $("connectPanel").hidden = game !== "connect";
  $("chooseXO").classList.toggle("active", game === "xo");
  $("chooseConnect").classList.toggle("active", game === "connect");
  $("chooseXO").setAttribute("aria-pressed", String(game === "xo"));
  $("chooseConnect").setAttribute("aria-pressed", String(game === "connect"));
  $("gameTitle").textContent = game === "xo" ? "⭕ لعبة إكس أو" : "🔴 لعبة كونيكت 4";
  announce(game === "xo" ? "اللاعب X يبدأ. بالتوفيق!" : "دور اللاعب الأحمر. اختار عمودًا!");
}
$("chooseXO").addEventListener("click", () => showGame("xo"));
$("chooseConnect").addEventListener("click", () => showGame("connect"));

let xo = Array(9).fill("");
let xoTurn = "X", xoOver = false, xoWinning = [];
const xoLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function renderXO() {
  const board = $("xoBoard"); board.innerHTML = "";
  xo.forEach((mark, i) => {
    const cell = document.createElement("button");
    cell.type = "button"; cell.className = "xo-cell" + (mark ? " " + mark.toLowerCase()+"-mark" : "") + (xoWinning.includes(i) ? " winner-cell" : "");
    cell.textContent = mark; cell.disabled = !!mark || xoOver;
    cell.setAttribute("aria-label", "المربع " + (i+1) + (mark ? ": "+mark : ": فارغ"));
    cell.addEventListener("click", () => playXO(i)); board.appendChild(cell);
  });
  $("xScore").textContent = scores.x; $("oScore").textContent = scores.o; $("xoDraws").textContent = scores.xDraw;
}
function playXO(i) {
  if (xoOver || xo[i]) return;
  xo[i] = xoTurn;
  const line = xoLines.find(group => group.every(n => xo[n] === xoTurn));
  if (line) {
    xoOver = true; xoWinning = line; scores[xoTurn.toLowerCase()]++;
    announce("🎉 اللاعب " + xoTurn + " فاز! اضغط «لعبة جديدة» للعب مرة أخرى.");
  } else if (xo.every(Boolean)) {
    xoOver = true; scores.xDraw++; announce("تعادل! لعبة جميلة. ابدأ جولة جديدة.");
  } else {
    xoTurn = xoTurn === "X" ? "O" : "X"; announce("دور اللاعب " + xoTurn + ".");
  }
  renderXO();
}
function resetXO() { xo = Array(9).fill(""); xoTurn = "X"; xoOver = false; xoWinning = []; renderXO(); announce("اللاعب X يبدأ. بالتوفيق!"); }
$("newXO").addEventListener("click", resetXO);

const ROWS = 6, COLS = 7;
let connect = Array.from({length:ROWS}, () => Array(COLS).fill(""));
let connectTurn = "R", connectOver = false, connectWins = [];
function fourFrom(r,c,dr,dc,player) {
  const cells = [];
  for (let k=0;k<4;k++) {
    const rr=r+dr*k, cc=c+dc*k;
    if (rr<0 || rr>=ROWS || cc<0 || cc>=COLS || connect[rr][cc]!==player) return [];
    cells.push([rr,cc]);
  }
  return cells;
}
function findConnectWin(r,c,player) {
  for (const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
    for (let offset=-3;offset<=0;offset++) {
      const cells=fourFrom(r+dr*offset,c+dc*offset,dr,dc,player);
      if(cells.length===4)return cells;
    }
  }
  return [];
}
function renderConnect() {
  const board=$("connectBoard"); board.innerHTML="";
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) {
    const cell=document.createElement("button"); cell.type="button";
    const piece=connect[r][c];
    const isWin=connectWins.some(([rr,cc])=>rr===r&&cc===c);
    cell.className="connect-cell"+(piece==="R"?" red":piece==="Y"?" yellow":"")+(isWin?" win-disc":"");
    cell.disabled=connectOver || connect[0][c]!=="";
    cell.setAttribute("aria-label","الصف "+(r+1)+" العمود "+(c+1)+(piece?piece==="R"?" قرص أحمر":" قرص أصفر":" فارغ"));
    cell.addEventListener("click",()=>dropConnect(c)); board.appendChild(cell);
  }
  $("redScore").textContent=scores.red; $("yellowScore").textContent=scores.yellow; $("connectDraws").textContent=scores.cDraw;
}
function dropConnect(c) {
  if(connectOver || connect[0][c]!=="") return;
  let r=ROWS-1; while(r>=0 && connect[r][c]!=="") r--;
  if(r<0)return;
  connect[r][c]=connectTurn;
  const win=findConnectWin(r,c,connectTurn);
  if(win.length) {
    connectOver=true; connectWins=win;
    const winner=connectTurn==="R"?"الأحمر":"الأصفر";
    scores[connectTurn==="R"?"red":"yellow"]++;
    announce("🎉 اللاعب "+winner+" فاز! كوّن 4 أقراص متصلة.");
  } else if(connect.every(row=>row.every(Boolean))) {
    connectOver=true; scores.cDraw++; announce("تعادل! اللوحة امتلأت. ابدأ جولة جديدة.");
  } else {
    connectTurn=connectTurn==="R"?"Y":"R";
    announce("دور اللاعب "+(connectTurn==="R"?"الأحمر 🔴":"الأصفر 🟡")+".");
  }
  renderConnect();
}
function resetConnect() {
  connect=Array.from({length:ROWS},()=>Array(COLS).fill(""));
  connectTurn="R"; connectOver=false; connectWins=[]; renderConnect();
  announce("دور اللاعب الأحمر. اختار عمودًا!");
}
$("newConnect").addEventListener("click",resetConnect);
resetXO(); resetConnect();
})();
