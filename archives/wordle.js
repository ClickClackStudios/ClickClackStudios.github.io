// Modified from https://www.wordle.ie/unlimited/

(function(){
  let answer, board, curRow, curCol, finished, guesses, animating;
  let roundNumber = 0;
  let sessionSolved = 0;

  // Union of the guess dictionary and the unlimited answer pool - guarantees
  // any word this round could pick is always accepted as a valid guess.
  //const VALID_SET = new Set([...VALID_GUESSES, ...UNLIMITED_WORDS]);

  const ANSWER_SET = ["DREAM", "CHART", "STARS", "PENNY", "SWING", "PITCH", "LONER", "ALBUM", "JUDGE", "SPIKE", "CLEAT", "MUSIC", "GRACE", "CREST"];
  function pickWord(){
    //return UNLIMITED_WORDS[Math.floor(Math.random()*UNLIMITED_WORDS.length)];
    return ANSWER_SET[Math.floor(Math.random()*ANSWER_SET.length)];
  }

  function newRound(){
    answer = pickWord();
    board = Array.from({length:6},()=>Array(5).fill(""));
    curRow=0; curCol=0; finished=false; guesses=[]; animating=false;
    roundNumber++;
    setStatus(/*"round "+roundNumber+" · "+*/"...but here's something to do until the next news");
    renderBoard(); renderKeyboard();
    updateSessionLine();
  }

  function updateSessionLine(){
    const el=document.getElementById("sessionLine");
    if(el) el.textContent = "solved "+sessionSolved+" this session";
  }

  function renderBoard(){
    const el=document.getElementById("board");
    el.innerHTML="";
    for(let r=0;r<6;r++){
      const row=document.createElement("div"); row.className="row";
      for(let c=0;c<5;c++){
        const t=document.createElement("div"); t.className="tile";
        t.textContent=board[r][c]||"";
        if(r<curRow) t.classList.add(rowStates(r)[c]);
        row.appendChild(t);
      }
      el.appendChild(row);
    }
  }

  function rowStates(r){
    const guess=board[r].join("");
    const target=answer.split("");
    const res=Array(5).fill("absent");
    const counts={};
    target.forEach(ch=>counts[ch]=(counts[ch]||0)+1);
    for(let i=0;i<5;i++){ if(guess[i]===target[i]){res[i]="correct";counts[guess[i]]--;} }
    for(let i=0;i<5;i++){
      if(res[i]==="correct")continue;
      const ch=guess[i];
      if(counts[ch]>0){res[i]="present";counts[ch]--;}
    }
    return res;
  }

  const KEY_ROWS=[["Q","W","E","R","T","Y","U","I","O","P"],
                  ["A","S","D","F","G","H","J","K","L"],
                  ["ENTER","Z","X","C","V","B","N","M","BACK"]];
  let keyState={};

  function renderKeyboard(){
    const el=document.getElementById("keyboard");
    el.innerHTML="";
    KEY_ROWS.forEach(row=>{
      const rEl=document.createElement("div"); rEl.className="krow";
      row.forEach(k=>{
        const b=document.createElement("button");
        b.className="key"+((k==="ENTER"||k==="BACK")?" wide":"");
        b.textContent=k==="BACK"?"⌫":k;
        if(keyState[k]) b.classList.add(keyState[k]);
        b.addEventListener("click",()=>handleKey(k));
        rEl.appendChild(b);
      });
      el.appendChild(rEl);
    });
  }

  function handleKey(k){
    if(finished || animating) return;
    if(k==="ENTER"){ submitRow(); return; }
    if(k==="BACK"){ if(curCol>0){ curCol--; board[curRow][curCol]=""; renderBoard(); } return; }
    if(/^[A-Z]$/.test(k) && curCol<5){ board[curRow][curCol]=k; curCol++; renderBoard(); }
  }

  function submitRow(){
    if(curCol<5){ setStatus("not enough letters"); return; }
    const guessWord = board[curRow].join("");
    /*if(!VALID_SET.has(guessWord)){
      setStatus("not in word list");
      shakeRow(curRow);
      return;
    }*/
    if (guessWord.split("").sort().join("") === "AEIOU") {
      setStatus("hey cmon man im tryna be nice");
      shakeRow(curRow);
      return;
    }

    const states=rowStates(curRow);
    guesses.push(states);

    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rowEl = document.querySelectorAll("#board .row")[curRow];
    const tileEls = rowEl ? rowEl.querySelectorAll(".tile") : [];
    const staggerMs = reducedMotion ? 0 : 250;
    const flipMs = reducedMotion ? 0 : 500;

    animating = true;
    tileEls.forEach((tile, i) => {
      const delay = i * staggerMs;
      setTimeout(() => { if(!reducedMotion) tile.classList.add("flip"); }, delay);
      setTimeout(() => {
        const st = states[i];
        tile.classList.add(st);
        const ch = board[curRow][i];
        const rank = {absent:0, present:1, correct:2};
        if(!keyState[ch] || rank[st] > rank[keyState[ch]]) keyState[ch] = st;
        renderKeyboard();
      }, delay + flipMs/2);
    });

    const totalMs = tileEls.length ? (tileEls.length-1)*staggerMs + flipMs : 0;
    setTimeout(() => {
      animating = false;
      finishRowSubmission();
    }, totalMs + 60);
  }

  function finishRowSubmission(){
    const won = board[curRow].join("")===answer;
    curRow++;
    if(won){
      finished=true; sessionSolved++;
      celebrateRow(curRow-1);
      setStatus("solved in "+curRow+" of 6 — nice one");
      updateSessionLine();
      //showNextPrompt();
      showCopyButton();
      copyResult();
    } else if(curRow===6){
      finished=true;
      setStatus("the word was "+answer);
      //showNextPrompt();
      showCopyButton();
      copyResult();
    } else {
      curCol=0;
    }
  }

  function shakeRow(r){
    const rows=document.querySelectorAll("#board .row");
    const rowEl=rows[r];
    if(!rowEl) return;
    rowEl.classList.add("shake");
    setTimeout(()=>rowEl.classList.remove("shake"), 350);
  }

  function celebrateRow(r){
    const rows=document.querySelectorAll("#board .row");
    const rowEl=rows[r];
    if(!rowEl) return;
    const tiles=rowEl.querySelectorAll(".tile");
    tiles.forEach((t,i)=>{
      t.style.animationDelay=(i*80)+"ms";
      t.classList.add("bounce");
    });
    if(window.launchConfetti) window.launchConfetti();
  }

  function setStatus(msg){ const s=document.getElementById("status"); if(s) s.textContent=msg; }

  function showNextPrompt(){
    const btn=document.getElementById("nextBtn");
    if(btn) btn.style.display="inline-block";
  }
  function showCopyButton(){
    const btn=document.getElementById("copyBtn");
    if(btn) btn.style.display="inline-block";
  }
  
  
  function emojify(state){
    switch (state) {
      case "correct": { return "🟩"; }
      case "present": { return "🟨"; }
      case "absent":  { return "⬛"; }
      /*case "correct": { return ":FFAs:"; }
      case "present": { return ":SSDs:"; }
      case "absent":  { return ":OTDs:"; }*/
      default:       {return ":hmm:"; }
    }
  }
  
  function copyResult(){
    if (!finished) { return; }
    
    const won = board[curRow-1].join("")===answer;
    let guessCount = won == false ? "X" : curRow;
    let res = "Beatle  "+guessCount+"/6\n";
    for (let i=0; i<curRow; ++i) {
      res += "\n"
      res += rowStates(i).map(emojify).join("");
    }
    res += "\nhttps://chartingthestars.info";

    navigator.clipboard.writeText(res).then(function() {}, function(err) {
      console.error('Could not copy text: ', err);
    });
  }

  document.addEventListener("DOMContentLoaded", ()=>{
    newRound();

    document.addEventListener("keydown",(e)=>{
      const k=e.key.toUpperCase();
      if(k==="ENTER") handleKey("ENTER");
      else if(k==="BACKSPACE") handleKey("BACK");
      else if(/^[A-Z]$/.test(k)) handleKey(k);
    });

    const nextBtn=document.getElementById("nextBtn");
    if(nextBtn) nextBtn.addEventListener("click",()=>{
      nextBtn.style.display="none";
      newRound();
    });
    
    const copyBtn=document.getElementById("copyBtn");
    if(copyBtn) copyBtn.addEventListener("click",()=>{
      copyResult();
      copyBtn.innerHTML = "Copied!";
    });
  });
})();
