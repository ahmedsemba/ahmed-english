const $=s=>document.querySelector(s);
const gameArea=$("#gameArea"), notice=$("#gameNotice");
let currentGame="chess", chess=null, chessMode="cpu", selected=null, chessBusy=false;
const say=t=>{notice.textContent=t;};
function showGame(name){
 currentGame=name; $("#chessPanel").hidden=name!=="chess"; $("#dominoPanel").hidden=name!=="domino";
 $("#chooseChess").classList.toggle("active",name==="chess");$("#chooseDomino").classList.toggle("active",name==="domino");
 $("#gameTitle").textContent=name==="chess"?"♟️ الشطرنج":"🁣 الدومينو";
 if(name==="chess") startChess(); else startDomino();
}
$("#chooseChess").addEventListener("click",()=>showGame("chess"));
$("#chooseDomino").addEventListener("click",()=>showGame("domino"));
$("#chessMode").addEventListener("change",e=>{chessMode=e.target.value;startChess();});
$("#newChess").addEventListener("click",startChess);
$("#flipChess").addEventListener("click",()=>{chessFlipped=!chessFlipped;renderChess();});
let chessFlipped=false;
const glyph={wk:"♔",wq:"♕",wr:"♖",wb:"♗",wn:"♘",wp:"♙",bk:"♚",bq:"♛",br:"♜",bb:"♝",bn:"♞",bp:"♟"};
async function loadChess(){if(chess)return true;try{const mod=await import("https://esm.sh/chess.js@1.4.0");chess=new mod.Chess();return true;}catch(e){say("تعذر تحميل محرك الشطرنج. تأكد من اتصال الإنترنت ثم حدّث الصفحة.");return false;}}
function startChess(){selected=null;chessBusy=false;loadChess().then(ok=>{if(!ok)return;chess=new (Object.getPrototypeOf(chess).constructor)();renderChess();say("الأبيض يبدأ اللعب. اختر قطعة ثم المربع الذي تريد نقلها إليه.");});}
function renderChess(){
 if(!chess)return;const board=$("#chessBoard");board.innerHTML="";
 const files=chessFlipped?["h","g","f","e","d","c","b","a"]:["a","b","c","d","e","f","g","h"];
 const ranks=chessFlipped?[1,2,3,4,5,6,7,8]:[8,7,6,5,4,3,2,1];
 for(const rank of ranks)for(const file of files){const sq=file+rank,p=chess.get(sq),b=document.createElement("button");b.type="button";b.className="chess-square "+(((files.indexOf(file)+ranks.indexOf(rank))%2)?"dark":"light");b.dataset.square=sq;b.setAttribute("aria-label",sq);
 if(p){b.textContent=glyph[p.color+p.type];b.classList.add(p.color==="w"?"white-piece":"black-piece");}
 if(selected===sq)b.classList.add("selected");
 if(selected&&chess.moves({square:selected,verbose:true}).some(m=>m.to===sq))b.classList.add("legal-target");
 b.addEventListener("click",()=>chessTap(sq));board.appendChild(b);
 }
 $("#chessTurn").textContent=chess.isGameOver()?"انتهت المباراة":(chess.turn()==="w"?"دور الأبيض":"دور الأسود");
 $("#chessStatus").textContent=chess.isCheckmate()?"كش مات! "+(chess.turn()==="w"?"الأسود":"الأبيض")+" فاز":chess.isDraw()?"تعادل":chess.isCheck()?"كش!":"";
}
function chessTap(sq){
 if(!chess||chess.isGameOver()||chessBusy)return;
 const p=chess.get(sq);
 if(selected){const moves=chess.moves({square:selected,verbose:true});if(moves.some(m=>m.to===sq)){
  let move;try{move=chess.move({from:selected,to:sq,promotion:"q"});}catch(e){}
  selected=null;if(move){renderChess();if(chess.isGameOver()){say(chess.isCheckmate()?"كش مات! انتهت المباراة.":"انتهت المباراة بالتعادل.");return;}if(chessMode==="cpu"&&chess.turn()==="b"){chessBusy=true;say("الكمبيوتر يفكر...");setTimeout(computerMove,450);}else say("نقلة صحيحة. "+(chess.turn()==="w"?"دور الأبيض.":"دور الأسود."));return;}
 }}
 selected=p&&p.color===chess.turn()?sq:null;renderChess();
}
function computerMove(){if(!chess||chess.isGameOver())return;const moves=chess.moves({verbose:true});moves.sort((a,b)=>pieceValue(b.captured)-pieceValue(a.captured)+(Math.random()-.5)*2);if(moves.length)chess.move(moves[0].san);chessBusy=false;renderChess();say(chess.isGameOver()?"انتهت المباراة.":chess.isCheck()?"الملك في كش! دورك.":"دورك يا بطل!");}
function pieceValue(p){return ({q:9,r:5,b:3,n:3,p:1})[p]||0;}

/* دومينو: مجموعة مزدوجة ستة، 7 قطع لكل لاعب */
let domino={hands:[[],[]],line:[],stock:[],turn:0,passes:0,mode:"cpu",over:false,score:[0,0]};
const pipPositions={0:[],1:[[2,2]],2:[[1,1],[3,3]],3:[[1,1],[2,2],[3,3]],4:[[1,1],[1,3],[3,1],[3,3]],5:[[1,1],[1,3],[2,2],[3,1],[3,3]],6:[[1,1],[2,1],[3,1],[1,3],[2,3],[3,3]]};
function pipHalf(n){return '<span class="domino-half" aria-label="'+n+'"><span class="pip-grid">'+pipPositions[n].map(([r,col])=>'<i style="grid-row:'+r+';grid-column:'+col+'"></i>').join('')+'</span></span>';}
function tileHTML(t,cls=""){return '<span class="domino-tile '+cls+'">'+pipHalf(t[0])+pipHalf(t[1])+'</span>';}
function startDomino(){
 domino={hands:[[],[]],line:[],stock:[],turn:0,passes:0,mode:$("#dominoMode").value,over:false,score:[0,0]};
 const pack=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)pack.push([a,b]);
 for(let i=pack.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pack[i],pack[j]]=[pack[j],pack[i]];}
 domino.hands[0]=pack.splice(0,7);domino.hands[1]=pack.splice(0,7);domino.stock=pack;
 const starter=[...domino.hands[0],...domino.hands[1]].reduce((best,t)=>t[0]===t[1]&&t[0]>best.v?{v:t[0],player:domino.hands[0].includes(t)?0:1}:best,{v:-1,player:0});
 domino.turn=starter.v>=0?starter.player:0;
 renderDomino();say("ابدأ بوضع قطعة متوافقة مع أحد طرفي السلسلة.");
 if(domino.turn===1&&domino.mode==="cpu")setTimeout(cpuDomino,500);
}
$("#newDomino").addEventListener("click",startDomino);
$("#dominoMode").addEventListener("change",startDomino);
function ends(){return domino.line.length?[domino.line[0][0],domino.line[domino.line.length-1][1]]:null;}
function canPlace(t){const e=ends();return !e||t.includes(e[0])||t.includes(e[1]);}
function placeTile(player,index,side){
 if(domino.over||player!==domino.turn)return false;const hand=domino.hands[player],t=hand[index];if(!t)return false;
 const e=ends();if(e){if(side==="left"){if(t[1]===e[0])t.reverse();else if(t[0]!==e[0])return false;domino.line.unshift(t);}else{if(t[0]===e[1]){}else if(t[1]===e[1])t.reverse();else return false;domino.line.push(t);}}else domino.line.push(t);
 hand.splice(index,1);domino.passes=0;
 if(!hand.length){finishDomino(player);return true;}
 domino.turn=1-player;renderDomino();say(domino.turn===0?"دورك. اختار قطعة مناسبة.":"دور "+(domino.mode==="cpu"?"الكمبيوتر":"اللاعب الثاني")+".");
 if(domino.turn===1&&domino.mode==="cpu")setTimeout(cpuDomino,550);return true;
}
function drawTile(){const player=domino.mode==="local"?domino.turn:0;if(domino.over||domino.turn!==player||!domino.stock.length)return;say("اسحبنا لك قطعة جديدة.");domino.hands[player].push(domino.stock.pop());renderDomino();}
function passTurn(player){domino.passes++;if(domino.passes>=2){finishBlocked();return;}domino.turn=1-player;renderDomino();say("لا توجد قطعة مناسبة؛ تم تمرير الدور.");if(domino.turn===1&&domino.mode==="cpu")setTimeout(cpuDomino,450);}
function cpuDomino(){
 if(domino.over||domino.turn!==1)return;const hand=domino.hands[1];let choices=hand.map((t,i)=>({t,i})).filter(x=>canPlace(x.t));
 if(choices.length){choices.sort((a,b)=>(b.t[0]+b.t[1])-(a.t[0]+a.t[1]));const c=choices[0],e=ends(),side=!e||c.t.includes(e[1])?"right":"left";placeTile(1,c.i,side);}
 else if(domino.stock.length){hand.push(domino.stock.pop());renderDomino();if(hand.some(canPlace))setTimeout(cpuDomino,300);else{domino.turn=1;passTurn(1);}}
 else passTurn(1);
}
function renderDomino(){
 const human=$("#dominoHand");human.innerHTML="";
 const activePlayer=domino.mode==="local"?domino.turn:0;
 const hand=domino.hands[activePlayer];
 hand.forEach((t,i)=>{const wrap=document.createElement("button");wrap.type="button";wrap.className="hand-choice";wrap.innerHTML=tileHTML(t,"hand-tile");wrap.disabled=domino.over||domino.turn!==activePlayer||!canPlace(t);wrap.addEventListener("click",()=>{const e=ends();if(!e)placeTile(activePlayer,i,"right");else{const side=t.includes(e[0])?"left":"right";placeTile(activePlayer,i,side);}});human.appendChild(wrap);});
 $("#dominoLine").innerHTML=domino.line.length?domino.line.map(t=>tileHTML(t,"board-tile")).join(""):'<span class="empty-line">ابدأ بوضع أول قطعة هنا</span>';
 $("#dominoStock").textContent="قطع السحب: "+domino.stock.length;
 $("#dominoOpponent").textContent="قطع "+(domino.mode==="cpu"?"الكمبيوتر":"اللاعب الآخر")+": "+domino.hands[1-activePlayer].length;
 $("#dominoTurn").textContent=domino.over?"انتهت اللعبة":domino.turn===0?"دور اللاعب الأول":"دور "+(domino.mode==="cpu"?"الكمبيوتر":"اللاعب الثاني");
 $("#drawDomino").disabled=domino.over||domino.turn!==activePlayer||!domino.stock.length||hand.some(canPlace);
 $("#passDomino").disabled=domino.over||domino.turn!==activePlayer||hand.some(canPlace)||domino.stock.length>0;
}
$("#drawDomino").addEventListener("click",drawTile);
$("#passDomino").addEventListener("click",()=>{const player=domino.mode==="local"?domino.turn:0;if(domino.turn===player&&!domino.hands[player].some(canPlace)&&!domino.stock.length)passTurn(player);});
function finishDomino(winner){domino.over=true;const pts=domino.hands[1-winner].flat().reduce((a,b)=>a+b,0);domino.score[winner]+=pts;renderDomino();say((winner===0?"مبروك! أنت فزت 🎉":"الكمبيوتر فاز هذه المرة.")+" النقاط: "+pts);}
function finishBlocked(){domino.over=true;const totals=domino.hands.map(h=>h.flat().reduce((a,b)=>a+b,0));const winner=totals[0]===totals[1]?-1:totals[0]<totals[1]?0:1;renderDomino();say(winner<0?"اللعبة انتهت بالتعادل.":(winner===0?"أنت فزت!":"الخصم فاز.")+" مجموع نقاط القطع المتبقية: "+totals.join(" مقابل "));}
$("#chessMode").value="cpu";$("#dominoMode").value="cpu";showGame("chess");
