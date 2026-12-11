window.onload = function() {
  let canvas = document.getElementById("image-macro");
  let preemptiveClicks = window.localStorage.getItem("preemptiveClicks");
  let clicks;
  if (preemptiveClicks === null) {
    // First visit, store clicks value
    clicks = +window.localStorage.getItem("secondsAdded");
    window.localStorage.setItem("preemptiveClicks", clicks);
  } else {
    clicks = +preemptiveClicks;
  }
  
  if (clicks > 0) {
    canvas.classList.remove("d-none");
    draw(canvas, clicks);
  }
}

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function draw(canvas, clicks) {
  let ctx = canvas.getContext("2d");
  const CW = 1024;
  const CH = 1024;
  let ctsd = document.getElementById("img-ctsd");
  const ADJS = ["STUPID", "dinky", "garbage", "cute lil", "nonsense"];
  
  let x = clamp(clicks, 0, 200);
  ctx.fillStyle = `rgb(${200-x}, ${x}, ${50})`;
  ctx.fillRect(0, 0, CW, CH);
  
  ctx.fillStyle = "#fff";
  ctx.font = "bold 80px \"Londrina solid\", sans-serif";
  ctx.fillText(`i clicked to save`, 0.090*CW, 0.195*CH);
  
  const h = 140;
  const w = h * ctsd.width / ctsd.height;
  ctx.drawImage(ctsd, 0.098*CW, 0.253*CH, w, h);
  
  ctx.fillStyle = "#fff";
  ctx.font = "bold 180px \"Londrina solid\", sans-serif";
  ctx.fillText(`${clicks} time${clicks === 1 ? "" : "s"}`, 0.149*CW, 0.586*CH);
  
  ctx.fillStyle = "#fff";
  ctx.font = "bold 88px \"Londrina solid\", sans-serif";
  ctx.fillText(`and all i got was this`, 0.037*CW, 0.723*CH);
  
  ctx.fillStyle = "#fff";
  ctx.font = "bold 104px \"Londrina solid\", sans-serif";
  ctx.fillText(`${ADJS[clicks % ADJS.length]} image macro`, 0.108*CW, 0.880*CH);
  
  let beat = document.getElementsByClassName("yt-icon")[0];
  const bsize = 60;
  for (let n = 200; n < clicks; n += 10) {
    //let angle = Math.random() * 6.29;
    //let radius = 300 + Math.random()*125 + Math.random()*125;
    //let x = CW/2 + radius * Math.cos(angle);
    //let y = CH/2 + 0.4 * radius * Math.sin(angle);
    
    let x = Math.random() * (CW + 40) - 20 - bsize/2;
    let y = Math.random() * (CH + 40) - 20 - bsize/2;
    let dx = (x - CW/2)/8;
    let dy = y - CH/2;
    let dist = Math.sqrt(dx*dx + dy*dy);
    let dxn = dx / dist;
    let dyn = dy / dist;
    if (dist < 180 && Math.random() < 0.99) {
      let amt = 180-dist;
      x += amt*dxn;
      y += amt*dyn;
    }
    
    ctx.drawImage(beat, x, y, bsize, bsize);
  }
}