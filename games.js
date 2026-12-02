(() => {
"use strict";
const $ = id => document.getElementById(id);
const notice = $("gameNotice");
let activeGame = "xo";
const scores = {x:0,o:0,xDraw:0,red:0,yellow:0,cDraw:0};
const modes = {xo:"local",connect:"local"};
const levels = {xo:"medium",connect:"medium"};
const announce = message => { notice.textContent = message; };
const isComputer = game => modes[game] === "computer";

function showGame(game) {
  activeGame = game;
  $("xoPanel").hidden = game !== "xo";
  $("connectPanel").hidden = game !== "connect";
  if ($("chooseXO")) $("chooseXO").classList.toggle("active", game === "xo");
  if ($("chooseConnect")) $("chooseConnect").classList.toggle("active", game === "connect");
  if ($("chooseXO")) $("chooseXO").setAttribute("aria-pressed", String(game === "xo"));
  if ($("chooseConnect")) $("chooseConnect").setAttribute("aria-pressed", String(game === "connect"));
  $("gameTitle").textContent = game === "xo" ? "⭕ لعبة إكس أو" : "🔴 لعبة كونيكت 4";
  announce(game === "xo" ? "اللاعب X يبدأ. بالتوفيق!" : "دور اللاعب الأحمر. اختار عمودًا!");
}
$("chooseXO").addEventListener("click", () => showGame("xo"));
$("chooseConnect").addEventListener("click", () => showGame("connect"));

let xo = Array(9).fill("");
let xoTurn = "X", xoOver = false, xoWinning = [], xoThinking = false;
const xoLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function xoWinner(board) {
  for (const line of xoLines) if (line.every(i => board[i] && board[i] === board[line[0]])) return {player:board[line[0]],line};
  return null;
}
function renderXO() {
  const board = $("xoBoard"); board.innerHTML = "";
  xo.forEach((mark, i) => {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "xo-cell" + (mark ? " " + mark.toLowerCase()+"-mark" : "") + (xoWinning.includes(i) ? " winner-cell" : "");
    cell.textContent = mark;
    cell.disabled = !!mark || xoOver || xoThinking || (isComputer("xo") && xoTurn === "O");
    cell.setAttribute("aria-label", "المربع " + (i+1) + (mark ? ": "+mark : ": فارغ"));
    cell.addEventListener("click", () => playXO(i)); board.appendChild(cell);
  });
  $("xScore").textContent = scores.x; $("oScore").textContent = scores.o; $("xoDraws").textContent = scores.xDraw;
  $("xPlayerLabel").firstChild.textContent = "اللاعب X: ";
  $("oPlayerLabel").firstChild.textContent = isComputer("xo") ? "الكمبيوتر O: " : "اللاعب O: ";
}
function finishXO(result) {
  if (result) {
    xoOver = true; xoWinning = result.line; scores[result.player.toLowerCase()]++;
    announce(result.player === "O" && isComputer("xo") ? "🤖 الكمبيوتر فاز هذه المرة! جرّب مرة أخرى." : "🎉 اللاعب " + result.player + " فاز! اضغط «لعبة جديدة» للعب مرة أخرى.");
    return true;
  }
  if (xo.every(Boolean)) { xoOver = true; scores.xDraw++; announce("تعادل! لعبة جميلة. ابدأ جولة جديدة."); return true; }
  return false;
}
function playXO(i) {
  if (xoOver || xo[i] || xoThinking || (isComputer("xo") && xoTurn !== "X")) return;
  xo[i] = xoTurn;
  if (finishXO(xoWinner(xo))) { renderXO(); return; }
  xoTurn = xoTurn === "X" ? "O" : "X";
  if (isComputer("xo") && xoTurn === "O") {
    xoThinking = true; announce("🤖 الكمبيوتر بيفكر...");
    renderXO();
    setTimeout(() => {
      const move = chooseXOComputer();
      if (move !== -1 && !xoOver) {
        xo[move] = "O";
        if (!finishXO(xoWinner(xo))) { xoTurn = "X"; announce("دورك! أنت X."); }
      }
      xoThinking = false; renderXO();
    }, 320);
  } else { announce("دور اللاعب " + xoTurn + "."); renderXO(); }
}
function chooseXOComputer() {
  const empty = xo.map((v,i)=>v ? -1 : i).filter(i=>i>=0);
  if (!empty.length) return -1;
  const winOrBlock = (player) => {
    for (const i of empty) { const b=xo.slice(); b[i]=player; if(xoWinner(b)) return i; }
    return -1;
  };
  if (levels.xo !== "easy") {
    const win=winOrBlock("O"); if(win!==-1)return win;
    const block=winOrBlock("X"); if(block!==-1)return block;
  }
  if (levels.xo === "hard") {
    let best=-Infinity, choice=empty[0];
    for(const i of empty){const b=xo.slice();b[i]="O";const value=minimaxXO(b,false,0);if(value>best){best=value;choice=i;}}
    return choice;
  }
  if (levels.xo === "medium") {
    if(empty.includes(4))return 4;
    const corners=empty.filter(i=>[0,2,6,8].includes(i));
    if(corners.length)return corners[Math.floor(Math.random()*corners.length)];
  }
  return empty[Math.floor(Math.random()*empty.length)];
}
function minimaxXO(board,maximizing,depth) {
  const win=xoWinner(board);
  if(win)return win.player==="O"?10-depth:depth-10;
  const empty=board.map((v,i)=>v?-1:i).filter(i=>i>=0);
  if(!empty.length)return 0;
  if(maximizing){let best=-Infinity;for(const i of empty){const b=board.slice();b[i]="O";best=Math.max(best,minimaxXO(b,false,depth+1));}return best;}
  let best=Infinity;for(const i of empty){const b=board.slice();b[i]="X";best=Math.min(best,minimaxXO(b,true,depth+1));}return best;
}
function resetXO() { xo=Array(9).fill("");xoTurn="X";xoOver=false;xoWinning=[];xoThinking=false;renderXO();announce(isComputer("xo")?"أنت X تبدأ. بالتوفيق!":"اللاعب X يبدأ. بالتوفيق!"); }
$("newXO").addEventListener("click", resetXO);
$("xoMode").addEventListener("change",e=>{modes.xo=e.target.value;resetXO();});
$("xoDifficulty").addEventListener("change",e=>{levels.xo=e.target.value;resetXO();});
function updateXOOptions(){ $("xoDifficulty").disabled=!isComputer("xo"); }
$("xoMode").addEventListener("change",updateXOOptions);

const ROWS=6,COLS=7,CENTER_ORDER=[3,2,4,1,5,0,6];
let connect=Array.from({length:ROWS},()=>Array(COLS).fill(""));
let connectTurn="R",connectOver=false,connectWins=[],connectThinking=false;
function fourFrom(board,r,c,dr,dc,player){
  const cells=[];
  for(let k=0;k<4;k++){const rr=r+dr*k,cc=c+dc*k;if(rr<0||rr>=ROWS||cc<0||cc>=COLS||board[rr][cc]!==player)return [];cells.push([rr,cc]);}
  return cells;
}
function findConnectWin(board,r,c,player){
  for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]])for(let offset=-3;offset<=0;offset++){
    const cells=fourFrom(board,r+dr*offset,c+dc*offset,dr,dc,player);if(cells.length===4)return cells;
  }
  return [];
}
function hasFour(board,player){
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(board[r][c]===player)
    for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]])if(fourFrom(board,r,c,dr,dc,player).length===4)return true;
  return false;
}
function legalColumns(board){return CENTER_ORDER.filter(c=>board[0][c]==="");}
function landingRow(board,c){let r=ROWS-1;while(r>=0&&board[r][c]!=="")r--;return r;}
function boardAfter(board,c,player){const next=board.map(row=>row.slice());const r=landingRow(next,c);if(r>=0)next[r][c]=player;return next;}
function evaluateConnect(board){
  let score=0;
  for(let r=0;r<ROWS;r++)if(board[r][3]==="Y")score+=4;else if(board[r][3]==="R")score-=4;
  const windows=[];
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS-3;c++)windows.push([board[r][c],board[r][c+1],board[r][c+2],board[r][c+3]]);
  for(let r=0;r<ROWS-3;r++)for(let c=0;c<COLS;c++)windows.push([board[r][c],board[r+1][c],board[r+2][c],board[r+3][c]]);
  for(let r=0;r<ROWS-3;r++)for(let c=0;c<COLS-3;c++)windows.push([board[r][c],board[r+1][c+1],board[r+2][c+2],board[r+3][c+3]]);
  for(let r=0;r<ROWS-3;r++)for(let c=3;c<COLS;c++)windows.push([board[r][c],board[r+1][c-1],board[r+2][c-2],board[r+3][c-3]]);
  for(const w of windows){const y=w.filter(x=>x==="Y").length,r=w.filter(x=>x==="R").length,e=w.filter(x=>!x).length;
    if(y===4)score+=100000;else if(y===3&&e===1)score+=90;else if(y===2&&e===2)score+=12;
    if(r===4)score-=100000;else if(r===3&&e===1)score-=110;else if(r===2&&e===2)score-=14;
  }
  return score;
}
function searchConnect(board,depth,alpha,beta,maximizing){
  if(hasFour(board,"Y"))return 100000+depth;
  if(hasFour(board,"R"))return -100000-depth;
  const moves=legalColumns(board);if(!depth||!moves.length)return evaluateConnect(board);
  if(maximizing){let value=-Infinity;for(const c of moves){value=Math.max(value,searchConnect(boardAfter(board,c,"Y"),depth-1,alpha,beta,false));alpha=Math.max(alpha,value);if(alpha>=beta)break;}return value;}
  let value=Infinity;for(const c of moves){value=Math.min(value,searchConnect(boardAfter(board,c,"R"),depth-1,alpha,beta,true));beta=Math.min(beta,value);if(alpha>=beta)break;}return value;
}
function chooseConnectComputer(){
  const moves=legalColumns(connect);if(!moves.length)return -1;
  if(levels.connect==="easy")return moves[Math.floor(Math.random()*moves.length)];
  for(const c of moves)if(hasFour(boardAfter(connect,c,"Y"),"Y"))return c;
  for(const c of moves)if(hasFour(boardAfter(connect,c,"R"),"R"))return c;
  const depth=levels.connect==="hard"?4:2;
  let best=-Infinity,choice=moves[0];
  for(const c of moves){const value=searchConnect(boardAfter(connect,c,"Y"),depth-1,-Infinity,Infinity,false);if(value>best){best=value;choice=c;}}
  return choice;
}
function renderConnect(){
  const board=$("connectBoard");board.innerHTML="";
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const cell=document.createElement("button");cell.type="button";const piece=connect[r][c];
    const isWin=connectWins.some(([rr,cc])=>rr===r&&cc===c);
    cell.className="connect-cell"+(piece==="R"?" red":piece==="Y"?" yellow":"")+(isWin?" win-disc":"");
    cell.disabled=connectOver||connectThinking||(isComputer("connect")&&connectTurn==="Y")||connect[0][c]!=="";
    cell.setAttribute("aria-label","الصف "+(r+1)+" العمود "+(c+1)+(piece?piece==="R"?" قرص أحمر":" قرص أصفر":" فارغ"));
    cell.addEventListener("click",()=>dropConnect(c));board.appendChild(cell);
  }
  $("redScore").textContent=scores.red;$("yellowScore").textContent=scores.yellow;$("connectDraws").textContent=scores.cDraw;
  $("redPlayerLabel").firstChild.textContent="الأحمر: ";
  $("yellowPlayerLabel").firstChild.textContent=isComputer("connect")?"الكمبيوتر الأصفر: ":"الأصفر: ";
}
function finishConnect(win){
  if(win.length){connectOver=true;connectWins=win;const winner=connectTurn==="R"?"الأحمر":"الأصفر";
    scores[connectTurn==="R"?"red":"yellow"]++;
    announce(connectTurn==="Y"&&isComputer("connect")?"🤖 الكمبيوتر فاز هذه المرة! جرّب مرة أخرى.":"🎉 اللاعب "+winner+" فاز! كوّن 4 أقراص متصلة.");return true;}
  if(connect.every(row=>row.every(Boolean))){connectOver=true;scores.cDraw++;announce("تعادل! اللوحة امتلأت. ابدأ جولة جديدة.");return true;}
  return false;
}
function dropConnect(c){
  if(connectOver||connectThinking||(isComputer("connect")&&connectTurn!=="R")||connect[0][c]!=="")return;
  const r=landingRow(connect,c);if(r<0)return;connect[r][c]=connectTurn;
  const win=findConnectWin(connect,r,c,connectTurn);if(finishConnect(win)){renderConnect();return;}
  connectTurn=connectTurn==="R"?"Y":"R";
  if(isComputer("connect")&&connectTurn==="Y"){
    connectThinking=true;announce("🤖 الكمبيوتر بيفكر...");renderConnect();
    setTimeout(()=>{const col=chooseConnectComputer();if(col>=0&&!connectOver){const row=landingRow(connect,col);connect[row][col]="Y";const computerWin=findConnectWin(connect,row,col,"Y");if(!finishConnect(computerWin)){connectTurn="R";announce("دورك! أنت الأحمر 🔴.");}}connectThinking=false;renderConnect();},380);
  }else{announce("دور اللاعب "+(connectTurn==="R"?"الأحمر 🔴":"الأصفر 🟡")+".");renderConnect();}
}
function resetConnect(){connect=Array.from({length:ROWS},()=>Array(COLS).fill(""));connectTurn="R";connectOver=false;connectWins=[];connectThinking=false;renderConnect();announce(isComputer("connect")?"أنت الأحمر تبدأ. اختار عمودًا!":"دور اللاعب الأحمر. اختار عمودًا!");}
$("newConnect").addEventListener("click",resetConnect);
$("connectMode").addEventListener("change",e=>{modes.connect=e.target.value;resetConnect();$("connectDifficulty").disabled=!isComputer("connect");});
$("connectDifficulty").addEventListener("change",e=>{levels.connect=e.target.value;resetConnect();});
$("connectDifficulty").disabled=true;$("xoDifficulty").disabled=true;
resetXO();resetConnect();
const requestedGame = new URLSearchParams(location.search).get("game");
showGame(requestedGame === "connect" ? "connect" : "xo");
})();