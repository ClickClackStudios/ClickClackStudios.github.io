// BUG: Steps not calculated right for some groups like d d d [dddd~~~~~] (returns 4 total steps instead of len(group)*4). Typical case results are okay given the double types

let lastGoodCode, lastGoodIr, lastGoodOutput, warnings;
let ctx, canvasWidth, canvasHeight;
let imgs = {};
const IMG_NAMES = ["normal", "mid", "spike", "holdrel", "unknown"];

window.onload = function() {
  lastGoodCode = "";
  lastGoodIr = null;
  lastGoodOutput = "";
  
  let canvas = document.getElementById("preview-canvas");
  ctx = canvas.getContext("2d");
  canvasWidth = canvas.width;
  canvasHeight = canvas.height;
  for (const name of IMG_NAMES) {
    imgs[name] = document.getElementById("img-"+name);
  }
  
  document.getElementById("cyclecode").addEventListener("input", tryCompile);
  document.getElementById("bpm").addEventListener("input", displayOutput);
  document.getElementById("bpc").addEventListener("input", displayOutput);
  document.getElementById("start-time").addEventListener("input", displayOutput);
  
  for (const group of document.getElementsByClassName("cycle-samples")) {
    for (const button of group.childNodes) {
      button.addEventListener("click", () => { setSourceCode(button.innerHTML); })
    }
  }
  
  tryCompile();
}


function tryCompile() {
  let code = document.getElementById("cyclecode").value;
  let ir = compile(code);
  
  displayWarnings();
  
  if (ir === null) { return; /* Display errors? */ }
  
  lastGoodCode = code;
  lastGoodIr = ir;
  
  displayOutput();
}

function displayWarnings() {
  let list = document.getElementById("warnings");
  let content = "";
  for (const w of warnings) {
    content += `<li>${w}</li>`;
  }
  list.innerHTML = content;
}

function displayOutput() {
  let bpm = +document.getElementById("bpm").value;
  let bpc = +document.getElementById("bpc").value;
  let startTime = +document.getElementById("start-time").value;
  let output = generate(lastGoodIr, bpm, bpc, startTime)
  
  lastGoodOutput = output;
  
  document.getElementById("codeoutput").innerHTML = output;
}

function setSourceCode(val) {
  let code = document.getElementById("cyclecode");
  code.value = val;
  tryCompile();
}








// Null sample
function Rest() {
  this.type = "Rest";
}

// Sounding sample
function Sample(name) {
  this.type = "Sample";
  this.name = name;
}

// NOTE: first character is used as lane. 8 should be a macro that generates [d,u]. blues need a good letter oop forgot
const ALL_SAMPLES = [
  "d", "m", "u", "c",
  "dh", "uh",
  "dr", "ur",
  "ds", "us",
  "cz",
];
// TODO: Parse properly instead of textual macro
const ALL_MACROS = {
  "8": "[d,u]",
};

// Collection of members evenly spaced in time
function Group() {
  this.type = "Group";
  // Sample | Rest | Stack(potentially with only one group)
  this.members = [];
}

// Collection of groups that play simultaneously
function Stack() {
  this.type = "Stack";
  this.groups = [new Group()];
}

function isSampleIdentChar(c) {
  return c >= 'A' && c <= 'Z'
      || c >= 'a' && c <= 'z';
}

function isSampleIdentFirstChar(c) {
  return isSampleIdentChar(c);
}

function addMember(stackStack, member) {
  //assert(ss nonempty, s nonempty, m type valid)
  let stack = stackStack[stackStack.length - 1];
  let group = stack.groups[stack.groups.length - 1];
  group.members.push(member);
}

function parse(code) {
  let offset = 0;

  // assumed from site context that we're creating a single stack with no modifiers
  let stackStack = [new Stack()];
  warnings = [];
  
  // hacky macros
  for (const [k, v] of Object.entries(ALL_MACROS)) {
    code = code.replaceAll(k, v);
  }
  
  while (offset < code.length) {
    // get next token
    // - skip whitespace
    while (code[offset] === ' ' || code[offset] === '\t') {
      offset += 1;
    }
    if (offset >= code.length) {
      break;
    }
    // - determine type, munch and tree as needed
    if (isSampleIdentFirstChar(code[offset])) {
      // sample identifier
      /*
      let length = 1;
      while (offset+length < code.length && isSampleIdentChar(code[offset + length])) {
        length += 1;
      }
      let ident = code.substr(offset, length);
      if (!ALL_SAMPLES.includes(ident)) {
        warnings.push(`Invalid sample identifier near index ${offset}: >${ident}<`);
        // replace with rest
        addMember(stackStack, new Rest());
      } else {
        addMember(stackStack, new Sample(ident));
      }*/
      // trie would be nice here but I'm not writing one rn
      let length = 1;
      if (!ALL_SAMPLES.includes(code.substr(offset, length))) {
        warnings.push(`Invalid sample identifier near index ${offset}: >${code.substr(offset, length)}<`);
        // replace with rest
        addMember(stackStack, new Rest());
      } else {
        // valid identifier because prefix system, but how long?
        while (offset+length+1 <= code.length && ALL_SAMPLES.includes(code.substr(offset, length+1))) {
          length += 1;
        }
        addMember(stackStack, new Sample(code.substr(offset, length)));
      }
      offset += length - 1;  // First character is handled by the global inc
    } else if (code[offset] === '~') {
      // rest
      addMember(stackStack, new Rest());
    } else if (code[offset] === '[') {
      // open group
      let stack = new Stack();
      addMember(stackStack, stack);
      stackStack.push(stack);
    } else if (code[offset] === ']') {
      // close group
      if (stackStack.length > 1) {
        // mutate state
        let stack = stackStack.pop();
        // mistake checking
        if (stack.groups[stack.groups.length - 1].length === 0) {
          warnings.push(`Empty group left of group close (]) at index ${offset}`);
        }
      } else {
        warnings.push(`Invalid group close (]) at index ${offset}`);
      }
    } else if (code[offset] === ',') {
      // stack operation
      let stack = stackStack[stackStack.length - 1];
      if (stack.groups[stack.groups.length - 1].length === 0) {
        warnings.push(`Empty group left of stack operator (,) at index ${offset}`);
      }
      let group = new Group();
      stack.groups.push(group);
    } else {
      warnings.push(`Unknown character at index ${offset}: >${code[offset]}<`);
    }
    // - consume this character
    offset += 1;
  }
  
  if (stackStack.length > 1) {
    warnings.push(`${stackStack.length - 1} unclosed groups`);
  } else {
    //does it make sense to always run this?
    if (stackStack[0].groups.length > 1 && stackStack[0].groups[stackStack[0].groups.length - 1].members.length === 0) {
      warnings.push(`Empty final group`);
    }
  }
  return stackStack[0];
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function lcm(a, b) {
  return a / gcd(a, b) * b;
}

function calcSteps(node) {
  if (node.type === "Stack") {
    // Guaranteed non-empty from construction.
    let steps = calcSteps(node.groups[0]);
    // lcm(groups)
    for (let i = 1; i < node.groups.length; ++i) {
      steps = lcm(steps, calcSteps(node.groups[1]));
    }
    return steps;
  } else if (node.type === "Group") {
    if (node.members.length === 0) {
      // Warning raised at parse time. Pretend group contains a single rest.
      return 1;
    } else {
      // cnt*lcm(stacks)
      let steps = calcSteps(node.members[0]);
      for (let i = 1; i < node.members.length; ++i) {
        steps = lcm(steps, calcSteps(node.members[1]));
      }
      return node.members.length * steps;
    }
  } else if (node.type === "Sample" || node.type === "Rest") {
    return 1;
  } else {
    warnings.push(`Unknown node type while processing tree`);
    return 1;
  }
}

// insertion sort by specific key
function insertInto(list, sample) {
  for (let i = list.length - 1; i >= 0; --i) {
    if (sample.offset >= list[i].offset) {
      list.splice(i + 1, 0, sample);
      return;
    }
  }
  list.unshift(sample);
}

function propigateSteps(node, eventList) {
  if (node.type === "Stack") {
    for (const group of node.groups) {
      group.steps = node.steps;
      group.offset = node.offset;
      propigateSteps(group, eventList);
    }
  } else if (node.type === "Group") {
    if (node.members.length > 0) {
      let inc = node.steps / node.members.length;
      let t = node.offset;
      for (const member of node.members) {
        member.steps = inc;
        member.offset = t;
        propigateSteps(member, eventList);
        t += inc;
      }
    }
  } else if (node.type === "Sample") {
    insertInto(eventList, node);
  } else if (node.type === "Rest") {
    // pass
  } else {
    warnings.push(`Unknown node type while processing tree`);
    return 1;
  }
}

function linkTwoHitNotes(eventList) {
  let upHoldRel = -1;
  let downHoldRel = -1;
  let upHoldIndex = -1;
  let downHoldIndex = -1;
  for (let i = eventList.length - 1; i >= 0; --i) {
    let e = eventList[i];
    if (e.name === "ur") {
      if (upHoldIndex >= 0) {
        eventList.splice(upHoldIndex, 1);
        if (upHoldIndex < downHoldIndex) {
          downHoldIndex -= 1;
        }
      }
      upHoldRel = e.offset;
      upHoldIndex = i;
    } else if (e.name === "dr") {
      if (downHoldIndex >= 0) {
        eventList.splice(downHoldIndex, 1);
        if (downHoldIndex < upHoldIndex) {
          upHoldIndex -= 1;
        }
      }
      downHoldRel = e.offset;
      downHoldIndex = i;
    } else if (e.name === "uh") {
      if (upHoldRel >= 0) {
        e.endOffset = upHoldRel;
      } else {
        warnings.push(`Hold with no following release in up lane`);
        e.endOffset = e.offset;
      } 
    } else if (e.name === "dh") {
      if (downHoldRel >= 0) {
        e.endOffset = downHoldRel;
      } else {
        warnings.push(`Hold with no following release in down lane`);
        e.endOffset = e.offset;
      } 
    }
  }
  if (upHoldIndex >= 0) {
    eventList.splice(upHoldIndex, 1);
    if (upHoldIndex < downHoldIndex) {
      downHoldIndex -= 1;
    }
  }
  if (downHoldIndex >= 0) {
    eventList.splice(downHoldIndex, 1);
  }
}

function objectify(ast) {
  let eventList = [];
  
  ast.steps = calcSteps(ast);
  ast.offset = 0;
  propigateSteps(ast, eventList);
  linkTwoHitNotes(eventList);
  
  return {
    events: eventList,
    steps: ast.steps,
  };
}

function compile(code) {
  let ast = parse(code);
  let ir = objectify(ast);
  return ir;
}




function osuify(e, t, t2) {
  let isLane = false;
  let x;
  if (e.name[0] === 'u') {
    x = 213;
    isLane = true;
  } else if (e.name[0] === 'd') {
    x = 298;
    isLane = true;
  } else if (e.name[0] === 'c') {
    x = 384;
  } else if (e.name[0] === 'm') {
    x = 469;
  }
  // TODO: Blue support
  let holdType = 1;
  if (e.name.length >= 2 && e.name[1] === 'h') {
    holdType = 128;
  }
  // TODO: Blue support, mash support, invis flag? instant camera swaps?
  let noteType = 0;
  if (e.name.length >= 2) {
    if (isLane && e.name[1] === 's') {
      // spike!
      noteType = 2;
    } else if (e.name === "cz") {
      // cam zoom
      noteType = 2;
    }
  }
  // TONOTDO: Cops, noizs flag
  let objParams = "0:0:0:0:"
  if (t2) {
    objParams = t2.toString() + ":" + objParams;
  }
  return `${x},192,${t.toString()},${holdType},${noteType},${objParams}\n`;
}

const MARGIN_X = 40;
function drawNote(e, totalSteps, height) {
  let y;
  if (e.name[0] === 'd') {
    y = 240;
  } else if (e.name[0] === 'm') {
    y = 160;
  } else if (e.name[0] === 'u') {
    y = 80;
  } else {
    y = 20;
  }
  x = MARGIN_X + (canvasWidth - 2*MARGIN_X) * e.offset / totalSteps;
  
  if (e.name === "dh" || e.name === "uh") {
    let endX = MARGIN_X + (canvasWidth - 2*MARGIN_X) * e.endOffset / totalSteps;
    let oldFilter = ctx.filter;  // retained mode my enemy
    ctx.filter = "opacity(0.2)";
    ctx.fillStyle = "#faa";
    ctx.fillRect(x, y - 3, endX-x, 3*2+1);
    ctx.filter = oldFilter;
    let width = height * imgs.holdrel.width / imgs.holdrel.height;
    ctx.drawImage(imgs.holdrel, endX - width/2, y - height/2, width, height);
  }
  
  let img;
  if (e.name[0] === 'm') {
    img = imgs.mid;
  } else if (e.name[0] === 'd' || e.name[0] === 'u') {
    if (e.name.length > 1) { 
      if (e.name[1] === 's') {
        img = imgs.spike;
      } else if (e.name[1] === 'h') {
        img = imgs.normal;
      } else {
        img = imgs.unknown;
      }
    } else {
      img = imgs.normal;
    }
  } else {
    img = imgs.unknown;
  }
  
  let width = height * img.width / img.height;
  ctx.drawImage(img, x - width/2, y - height/2, width, height);
}

function generate(ir, bpm, bpc, startTime) {
  /*let out = "";
  let currOffset = -1;
  for (const e of ir) {
    if (e.offset === currOffset) {
      out += e.name;
    } else {
      out += `\n${e.offset}: ${e.name}`;
      currOffset = e.offset;
    }
  }
  return out;*/
  
  // NOTE: float! JS uses doubles for all standard numbers. This is fine for small values. For large values with integer msPerCycle, we can simply do our rounding in this pre-offset template, then offset and repeat it afterwards with no surprises. For large values with float msPerCycle, rounding will vary within a cycle, so we could get off-by-ones which cause bugs in game if we are merging multiple sources. If we just get nice timing points or don't merge overlapping cparts, we don't have to do any checking or correction. tl;dr Don't stress, just add an off-by-one filter to the final if you get scared
  let msPerBeat = 60000 / bpm;
  // NOTE: float!
  let msPerCycle = msPerBeat * bpc;
  
  let totalSteps = ir.steps;
  
  // TODO: figure out how to handle placement priority (matters with camera)
  
  // fixme: decouple render and text gen?
  // cls
  ctx.fillStyle = "#000";
  ctx.filter = "none";  // clear opacity
  ctx.setTransform(1,0,0,1,0,0);  // clear translation
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  // beat lines
  ctx.fillStyle = "#888";
  for (let i = 0; i <= bpc; ++i) {
    ctx.fillRect(MARGIN_X + (canvasWidth - 2*MARGIN_X) * i / bpc, 40, 2, 240);
  }
  
  let out = "";
  for (const e of ir.events) {
    // TODO: Find out what the typical rounding strategy is. I thought all editors agreed, but it's possible they just have enough precision in typical magnitudes/bpms
    // NOTE: Not quite accurate to unbuggable, but it seems like I'd need a .875 to go up and a .5 to go down(?!). I've got some code to read...
    //console.log(e.offset * msPerCycle / totalSteps);
    let t = startTime + Math.floor(e.offset * msPerCycle / totalSteps);
    let t2;
    if (e.endOffset) {
      t2 = startTime + Math.floor(e.endOffset * msPerCycle / totalSteps);
    }
    out += osuify(e, t, t2);
    // fixme: decouple render and text gen?
    drawNote(e, totalSteps, 80);
  }
  // fixme: decouple render and text gen?
  // ghost start of next pattern
  ctx.filter = "opacity(0.2)";
  ctx.translate(canvasWidth - 2*MARGIN_X, 0);
  for (const e of ir.events) {
    if (e.offset !== 0) {
      break;
    }
    drawNote(e, totalSteps, 80);
  }
  
  return out;
}

