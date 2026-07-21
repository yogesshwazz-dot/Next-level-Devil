(function(){
"use strict";

const CFG = {
  W: 960, H: 540,
  gravity: 1900,
  jumpVel: -680,
  runSpeed: 232,
  groundY: 420,
  platH: 120,
  playerW: 26,
  playerH: 38,
  fakeDelay: 0.24,
  coyote: 0.09,
  jumpBuffer: 0.12,
};

const TAUNTS = [
  "Predictable.",
  "The devil chuckles.",
  "That tile was never your friend.",
  "Try harder, mortal.",
  "Not even close.",
  "Delicious despair.",
  "Nice knees.",
  "You blinked.",
  "Again? Bold of you.",
  "This is fine.",
  "The floor lied. Get used to it.",
  "One does not simply walk through hell.",
  "Skill issue.",
  "Was that supposed to work?",
];

function buildLevel(name, hint, spec, speedMult){
  let x = 40;
  const platforms = [];
  const spikes = [];
  const saws = [];
  const drops = [];
  const checkpoints = [];
  const groundY = CFG.groundY, platH = CFG.platH;

  spec.forEach(seg=>{
    const p = {x, w:seg.w, y:groundY, h:platH, fake:!!seg.fake, broken:false};
    platforms.push(p);
    if(seg.spike){
      spikes.push({x: x + seg.w*0.58, w:24, y:groundY});
    }
    if(seg.checkpoint){
      checkpoints.push({x: x + seg.w*0.5, y:groundY, activated:false});
    }
    const segEnd = x + seg.w;
    const gap = seg.gap || 0;
    if(seg.saw){
      saws.push({x: segEnd + gap*0.5, baseY: groundY-90, amp:70, speed: seg.sawSpeed||2.1, phaseOffset:0});
    }
    if(seg.drop){
      drops.push({triggerX: x + seg.w*0.15, x: segEnd + gap*0.55, groundY});
    }
    x = segEnd + gap;
  });

  // door platform
  const doorPlatX = x;
  platforms.push({x: doorPlatX, w:260, y:groundY, h:platH, fake:false, broken:false});
  const doorX = doorPlatX + 170;
  const levelWidth = doorPlatX + 300;

  return {
    name, hint,
    speedMult: speedMult||1,
    startX: 60, startY: groundY - CFG.playerH,
    platforms, spikes, saws, drops, checkpoints,
    doorX, doorY: groundY,
    levelWidth,
  };
}

const LEVEL_SPECS = [
  buildLevel("Whispers of Hell","A gentle start. Or so it seems. Not every floor wants to hold you.",[
    {w:260},
    {w:200, gap:100},
    {w:220, gap:110, spike:true},
    {w:170, gap:110, fake:true},
    {w:220, gap:90, checkpoint:true},
    {w:230, gap:120, spike:true},
    {w:220, gap:100},
  ]),
  buildLevel("Fangs Beneath the Floor","Blades sleep in the dark between platforms. Time your leaps.",[
    {w:220},
    {w:180, gap:110},
    {w:200, gap:120, fake:true},
    {w:180, gap:100, spike:true},
    {w:170, gap:130, saw:true},
    {w:210, gap:100, checkpoint:true},
    {w:180, gap:120, fake:true},
    {w:200, gap:110, spike:true},
    {w:220, gap:100},
  ]),
  buildLevel("The Devil Watches","Something falls from above. It knows exactly where you'll be.",[
    {w:200},
    {w:170, gap:120, drop:true},
    {w:180, gap:110, fake:true},
    {w:170, gap:130, saw:true},
    {w:210, gap:100, spike:true, checkpoint:true},
    {w:160, gap:120, fake:true},
    {w:170, gap:130, drop:true},
    {w:190, gap:110, spike:true},
    {w:170, gap:120, saw:true},
    {w:220, gap:100, checkpoint:true},
    {w:210, gap:110},
  ]),
  buildLevel("No Mercy","Everything you've learned, at once. Nothing here is generous.",[
    {w:190},
    {w:160, gap:120, fake:true},
    {w:170, gap:110, spike:true},
    {w:160, gap:130, saw:true},
    {w:180, gap:110, drop:true, checkpoint:true},
    {w:150, gap:120, fake:true},
    {w:170, gap:110, spike:true},
    {w:150, gap:130, saw:true, sawSpeed:2.6},
    {w:170, gap:120, drop:true},
    {w:160, gap:110, fake:true, checkpoint:true},
    {w:180, gap:120, spike:true},
    {w:170, gap:130, saw:true},
    {w:210, gap:110},
  ]),
  buildLevel("The Last Door","Faster now. The exit is real this time. Probably.",[
    {w:190},
    {w:150, gap:120, spike:true},
    {w:150, gap:120, fake:true},
    {w:150, gap:125, saw:true},
    {w:170, gap:115, drop:true},
    {w:170, gap:110, checkpoint:true},
    {w:140, gap:125, fake:true},
    {w:150, gap:120, spike:true},
    {w:140, gap:130, saw:true, sawSpeed:2.6},
    {w:160, gap:120, drop:true},
    {w:150, gap:120, fake:true, checkpoint:true},
    {w:150, gap:125, spike:true},
    {w:140, gap:130, saw:true, sawSpeed:2.8},
    {w:160, gap:120, drop:true},
    {w:200, gap:110},
  ], 1.08),
];

let actx = null, muted = false;
function ensureAudio(){ if(!actx){ try{ actx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } }
function beep(freq, dur, type, vol, glide){
  if(muted || !actx) return;
  const t0 = actx.currentTime;
  const osc = actx.createOscillator();
  const gain = actx.createGain();
  osc.type = type||'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if(glide) osc.frequency.linearRampToValueAtTime(glide, t0+dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol||0.15, t0+0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
  osc.connect(gain).connect(actx.destination);
  osc.start(t0); osc.stop(t0+dur+0.02);
}
function sfxJump(){ beep(520,0.14,'square',0.09,760); }
function sfxDeath(){ beep(220,0.4,'sawtooth',0.12,60); }
function sfxCheckpoint(){ beep(700,0.12,'sine',0.09,900); setTimeout(()=>beep(1000,0.1,'sine',0.07),80); }
function sfxDoor(){ beep(440,0.15,'sine',0.1,660); setTimeout(()=>beep(660,0.15,'sine',0.1,880),120); setTimeout(()=>beep(880,0.25,'sine',0.1,1100),240); }
function sfxBreak(){ beep(150,0.18,'sawtooth',0.1,80); }

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
function resizeCanvas(){
  const dpr = Math.max(1, window.devicePixelRatio||1);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.round(rect.width*dpr);
  canvas.height = Math.round(rect.height*dpr);
  ctx.setTransform(dpr*(rect.width/CFG.W), 0, 0, dpr*(rect.height/CFG.H), 0, 0);
}
window.addEventListener('resize', resizeCanvas);

const embers = [];
for(let i=0;i<40;i++){
  embers.push({
    x: Math.random()*CFG.W,
    y: Math.random()*CFG.H,
    r: 1+Math.random()*2.2,
    vy: 14+Math.random()*22,
    vx: (Math.random()-0.5)*8,
    a: 0.15+Math.random()*0.5,
    flick: Math.random()*Math.PI*2,
  });
}
function updateEmbers(dt){
  embers.forEach(e=>{
    e.y -= e.vy*dt;
    e.x += e.vx*dt + Math.sin(e.y*0.02)*6*dt;
    e.flick += dt*4;
    if(e.y < -10){ e.y = CFG.H+10; e.x = Math.random()*CFG.W; }
  });
}
function drawBackground(camX){
  const g = ctx.createLinearGradient(0,0,0,CFG.H);
  g.addColorStop(0,'#170509');
  g.addColorStop(0.6,'#22070c');
  g.addColorStop(1,'#0d0407');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,CFG.W,CFG.H);

  // distant glow
  const rg = ctx.createRadialGradient(CFG.W*0.5, CFG.H*0.85, 20, CFG.W*0.5, CFG.H*0.85, 420);
  rg.addColorStop(0,'rgba(232,52,42,0.16)');
  rg.addColorStop(1,'rgba(232,52,42,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0,0,CFG.W,CFG.H);

  // parallax jagged skyline
  ctx.fillStyle = 'rgba(30,10,14,0.55)';
  ctx.beginPath();
  const off = -(camX*0.15)%80;
  ctx.moveTo(off-80, CFG.H);
  for(let x=off-80; x<CFG.W+80; x+=40){
    const h = 60 + Math.abs(Math.sin(x*0.05))*70;
    ctx.lineTo(x, CFG.H-h);
  }
  ctx.lineTo(CFG.W+80, CFG.H);
  ctx.closePath();
  ctx.fill();

  // embers
  embers.forEach(e=>{
    const a = e.a*(0.7+0.3*Math.sin(e.flick));
    ctx.fillStyle = `rgba(255,${90+Math.floor(Math.random()*0)},46,${a})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI*2);
    ctx.fill();
  });
}

function makePlayer(){
  return {
    x:0,y:0,vx:0,vy:0,
    w:CFG.playerW, h:CFG.playerH,
    onGround:false,
    coyoteT:0,
    bufferT:0,
    standPlatform:null,
    standTime:0,
    squash:0,
    bobT:0,
    facing:1,
    alive:true,
  };
}

let state = 'menu'; // menu, levels, intro, playing, paused, dead, complete, victory
let levelIndex = 0;
let level = null;
let player = makePlayer();
let camX = 0;
let deathsThisLevel = 0;
let totalDeaths = 0;
let unlockedCount = 1;
let shakeT = 0;
let dropSpikesLive = [];
let lastTime = performance.now();
let sawTimeBase = 0;

function loadLevel(idx){
  levelIndex = idx;
  level = LEVEL_SPECS[idx];
  level.platforms.forEach(p=> p.broken=false);
  level.checkpoints.forEach(c=> c.activated=false);
  resetPlayerToStart();
  dropSpikesLive = [];
  deathsThisLevel = 0;
  sawTimeBase = performance.now()/1000;
}

function resetPlayerToStart(spawnPoint){
  player = makePlayer();
  if(spawnPoint){
    player.x = spawnPoint.x;
    player.y = spawnPoint.y - player.h;
  } else {
    player.x = level.startX;
    player.y = level.startY;
  }
  camX = Math.max(0, player.x - CFG.W*0.35);
  level.platforms.forEach(p=>{ if(!p.fakeOriginal){ p.fakeOriginal = p.fake; } p.fake = p.fakeOriginal; p.broken=false; });
  dropSpikesLive = [];
  sawTimeBase = performance.now()/1000;
}

function currentCheckpoint(){
  let cp = null;
  level.checkpoints.forEach(c=>{ if(c.activated) cp = c; });
  return cp;
}

function die(){
  if(!player.alive) return;
  player.alive = false;
  deathsThisLevel++; totalDeaths++;
  shakeT = 0.35;
  sfxDeath();
  document.getElementById('flash').classList.add('show');
  setTimeout(()=> document.getElementById('flash').classList.remove('show'), 60);
  const taunt = document.getElementById('taunt');
  taunt.textContent = TAUNTS[Math.floor(Math.random()*TAUNTS.length)];
  taunt.classList.add('show');
  updateHUD();
  setTimeout(()=>{
    taunt.classList.remove('show');
    const cp = currentCheckpoint();
    resetPlayerToStart(cp ? {x:cp.x, y:cp.y} : null);
    player.alive = true;
  }, 700);
}

function completeLevel(){
  state = 'complete';
  sfxDoor();
  unlockedCount = Math.max(unlockedCount, levelIndex+2);
  document.getElementById('completeDeaths').textContent = deathsThisLevel;
  showScreen('screen-complete');
}

let jumpHeld = false;
function tryJump(){
  if(state !== 'playing') return;
  if(!player.alive) return;
  player.bufferT = CFG.jumpBuffer;
}
function doJumpIfPossible(){
  if(player.bufferT > 0 && (player.onGround || player.coyoteT > 0)){
    player.vy = CFG.jumpVel;
    player.onGround = false;
    player.coyoteT = 0;
    player.bufferT = 0;
    player.squash = 1;
    sfxJump();
  }
}
window.addEventListener('keydown', e=>{
  if(e.code === 'Space' || e.code === 'ArrowUp'){
    e.preventDefault();
    tryJump();
  }
  if(e.code === 'Escape'){
    if(state === 'playing') togglePause(true);
    else if(state === 'paused') togglePause(false);
  }
});
canvas.addEventListener('mousedown', ()=>{ tryJump(); });
canvas.addEventListener('touchstart', (e)=>{ e.preventDefault(); tryJump(); }, {passive:false});
document.getElementById('jumpBtn').addEventListener('touchstart', (e)=>{ e.preventDefault(); tryJump(); }, {passive:false});
document.getElementById('jumpBtn').addEventListener('mousedown', ()=>{ tryJump(); });

function rectsOverlap(ax,ay,aw,ah,bx,by,bw,bh){
  return ax < bx+bw && ax+aw > bx && ay < by+bh && ay+ah > by;
}

function update(dt){
  updateEmbers(dt);
  if(shakeT>0) shakeT = Math.max(0, shakeT-dt);

  if(state !== 'playing') return;
  if(!player.alive) return;

  const speed = CFG.runSpeed * (level.speedMult||1);
  player.x += speed*dt;
  player.bobT += dt*10;

  // buffer & coyote decay
  if(player.bufferT>0) player.bufferT -= dt;
  if(!player.onGround){ player.coyoteT -= dt; } else { player.coyoteT = CFG.coyote; }

  // gravity
  player.vy += CFG.gravity*dt;
  const prevBottom = player.y + player.h;
  player.y += player.vy*dt;

  // platform collisions (landing only)
  let landed = false;
  let landedPlatform = null;
  for(const p of level.platforms){
    if(p.broken) continue;
    const withinX = player.x + player.w > p.x && player.x < p.x + p.w;
    if(!withinX) continue;
    const newBottom = player.y + player.h;
    if(player.vy >= 0 && prevBottom <= p.y + 1 && newBottom >= p.y){
      player.y = p.y - player.h;
      player.vy = 0;
      landed = true;
      landedPlatform = p;
    }
  }
  player.onGround = landed;
  if(landed){
    if(player.standPlatform !== landedPlatform){
      player.standPlatform = landedPlatform;
      player.standTime = 0;
    } else {
      player.standTime += dt;
    }
    if(landedPlatform.fake && player.standTime > CFG.fakeDelay){
      landedPlatform.broken = true;
      player.onGround = false;
      sfxBreak();
    }
  } else {
    player.standPlatform = null;
    player.standTime = 0;
  }

  doJumpIfPossible();

  // squash decay
  player.squash = Math.max(0, player.squash - dt*3);

  // checkpoints
  level.checkpoints.forEach(c=>{
    if(!c.activated && player.x > c.x && player.onGround){
      c.activated = true;
      sfxCheckpoint();
    }
  });

  // spikes
  for(const s of level.spikes){
    const spikeH = 22;
    if(rectsOverlap(player.x,player.y,player.w,player.h, s.x, s.y-spikeH, s.w, spikeH)){
      die(); return;
    }
  }

  // saws
  const t = performance.now()/1000 - sawTimeBase;
  for(const sw of level.saws){
    sw._y = sw.baseY - sw.amp*0.5 + Math.sin(t*sw.speed)*sw.amp*0.5;
    const dx = (player.x+player.w/2) - sw.x;
    const dy = (player.y+player.h/2) - sw._y;
    const dist = Math.sqrt(dx*dx+dy*dy);
    if(dist < 24){ die(); return; }
  }

  // drop spikes trigger
  for(const d of level.drops){
    if(!d._spawned && player.x > d.triggerX){
      d._spawned = true;
      dropSpikesLive.push({x:d.x, y:-30, vy:0, groundY:d.groundY, landed:false, landedT:0});
    }
  }
  for(const ds of dropSpikesLive){
    if(!ds.landed){
      ds.vy += CFG.gravity*dt;
      ds.y += ds.vy*dt;
      if(ds.y > ds.groundY - 40){ ds.y = ds.groundY - 40; ds.landed = true; }
      if(rectsOverlap(player.x,player.y,player.w,player.h, ds.x-11, ds.y, 22, 40)){
        die(); return;
      }
    }
  }

  // pit death
  if(player.y > CFG.H + 60){ die(); return; }

  // door
  if(player.x + player.w > level.doorX && player.onGround){
    completeLevel();
    return;
  }

  // camera
  const targetCam = player.x - CFG.W*0.35;
  camX = Math.max(0, Math.min(targetCam, level.levelWidth - CFG.W));
}

function drawPlatform(p, camX){
  const x = p.x - camX;
  if(x+p.w < -20 || x > CFG.W+20) return;
  if(p.broken) return;
  ctx.save();
  const topY = p.y;
  ctx.fillStyle = '#1c1417';
  ctx.fillRect(x, topY, p.w, p.h);
  // top edge highlight
  ctx.fillStyle = p.fake ? '#241417' : '#332226';
  ctx.fillRect(x, topY, p.w, 8);
  // cracks
  ctx.strokeStyle = 'rgba(232,52,42,0.28)';
  ctx.lineWidth = 1;
  for(let i=0;i<p.w;i+=34){
    ctx.beginPath();
    ctx.moveTo(x+i+6, topY+8);
    ctx.lineTo(x+i+2, topY+22);
    ctx.lineTo(x+i+10, topY+34);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpike(s, camX){
  const x = s.x - camX;
  if(x < -30 || x > CFG.W+30) return;
  const h = 22;
  ctx.fillStyle = '#3a3a3f';
  ctx.beginPath();
  ctx.moveTo(x, s.y);
  ctx.lineTo(x+s.w*0.5, s.y-h);
  ctx.lineTo(x+s.w, s.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(232,52,42,0.5)';
  ctx.beginPath();
  ctx.moveTo(x+s.w*0.5-3, s.y-2);
  ctx.lineTo(x+s.w*0.5, s.y-h);
  ctx.lineTo(x+s.w*0.5+3, s.y-2);
  ctx.closePath();
  ctx.fill();
}

function drawSaw(sw, camX){
  const x = sw.x - camX;
  if(x < -40 || x > CFG.W+40) return;
  const y = sw._y!==undefined ? sw._y : sw.baseY;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate((performance.now()/180)%(Math.PI*2));
  ctx.fillStyle = '#4a4a50';
  ctx.beginPath();
  const spikes=10, rOuter=22, rInner=14;
  for(let i=0;i<spikes*2;i++){
    const ang = (Math.PI*i)/spikes;
    const r = i%2===0? rOuter: rInner;
    ctx.lineTo(Math.cos(ang)*r, Math.sin(ang)*r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8f1f1a';
  ctx.beginPath(); ctx.arc(0,0,6,0,Math.PI*2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha=0.25;
  ctx.fillStyle='#e8342a';
  ctx.beginPath(); ctx.arc(x,y,26,0,Math.PI*2); ctx.fill();
  ctx.restore();
}

function drawDropSpike(ds, camX){
  const x = ds.x - camX;
  if(x < -30 || x > CFG.W+30) return;
  ctx.fillStyle = '#3a3a3f';
  ctx.beginPath();
  ctx.moveTo(x-11, ds.y);
  ctx.lineTo(x+11, ds.y);
  ctx.lineTo(x, ds.y+40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle='rgba(232,52,42,0.4)';
  ctx.beginPath(); ctx.moveTo(x,ds.y); ctx.lineTo(x,ds.y+36); ctx.stroke();
}

function drawCheckpoint(c, camX){
  const x = c.x - camX;
  if(x < -20 || x > CFG.W+20) return;
  const color = c.activated ? '#c9ff4d' : '#5a5a5a';
  ctx.strokeStyle = color; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(x, c.y); ctx.lineTo(x, c.y-58); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, c.y-58);
  ctx.lineTo(x+22, c.y-50);
  ctx.lineTo(x, c.y-42);
  ctx.closePath();
  ctx.fill();
  if(c.activated){
    ctx.save(); ctx.globalAlpha=0.3; ctx.fillStyle=color;
    ctx.beginPath(); ctx.arc(x, c.y-30, 20,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
}

function drawDoor(camX){
  const x = level.doorX - camX;
  const y = level.doorY;
  if(x < -100 || x > CFG.W+100) return;
  ctx.save();
  const glow = ctx.createRadialGradient(x,y-70,10,x,y-70,90);
  glow.addColorStop(0,'rgba(201,255,77,0.35)');
  glow.addColorStop(1,'rgba(201,255,77,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x-100,y-160,200,170);

  ctx.fillStyle = '#12200a';
  ctx.strokeStyle = '#c9ff4d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x-32, y);
  ctx.lineTo(x-32, y-90);
  ctx.quadraticCurveTo(x-32, y-130, x, y-130);
  ctx.quadraticCurveTo(x+32, y-130, x+32, y-90);
  ctx.lineTo(x+32, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(camX){
  const x = player.x - camX;
  const y = player.y;
  const squashY = player.squash*0.28;
  const bob = player.onGround ? Math.sin(player.bobT)*2 : 0;
  ctx.save();
  ctx.translate(x + player.w/2, y + player.h/2 + bob);
  ctx.scale(1+squashY*0.5, 1-squashY);
  // body
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(0,4,player.w/2, player.h/2-2, 0, 0, Math.PI*2);
  ctx.fill();
  // belly highlight
  ctx.fillStyle = '#e05a45';
  ctx.beginPath();
  ctx.ellipse(0,8,player.w/2-6, player.h/2-9,0,0,Math.PI*2);
  ctx.fill();
  // horns
  ctx.fillStyle = '#3a1119';
  ctx.beginPath();
  ctx.moveTo(-8,-player.h/2+4); ctx.lineTo(-13,-player.h/2-9); ctx.lineTo(-4,-player.h/2+2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(8,-player.h/2+4); ctx.lineTo(13,-player.h/2-9); ctx.lineTo(4,-player.h/2+2); ctx.fill();
  // eyes
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(-5,-2,2.6,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(5,-2,2.6,0,Math.PI*2); ctx.fill();
  ctx.restore();
}

function render(){
  const shakeX = shakeT>0 ? (Math.random()-0.5)*10*shakeT : 0;
  const shakeY = shakeT>0 ? (Math.random()-0.5)*10*shakeT : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawBackground(camX);

  if(state==='playing' || state==='paused' || state==='dead'){
    level.platforms.forEach(p=>drawPlatform(p,camX));
    level.checkpoints.forEach(c=>drawCheckpoint(c,camX));
    level.spikes.forEach(s=>drawSpike(s,camX));
    level.saws.forEach(sw=>drawSaw(sw,camX));
    dropSpikesLive.forEach(ds=>drawDropSpike(ds,camX));
    drawDoor(camX);
    if(player.alive) drawPlayer(camX);
  }
  ctx.restore();
}

function loop(now){
  const dt = Math.min(0.033, (now-lastTime)/1000);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

function showScreen(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
  document.getElementById(id).classList.remove('hidden');
}
function hideAllScreens(){
  document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden'));
}
function updateHUD(){
  document.getElementById('hudLevel').textContent = (levelIndex+1);
  document.getElementById('hudLevelName').textContent = level.name;
  document.getElementById('hudDeaths').textContent = deathsThisLevel;
}
function isMobile(){
  return 'ontouchstart' in window || navigator.maxTouchPoints>0;
}

function goToIntro(idx){
  levelIndex = idx;
  const lvl = LEVEL_SPECS[idx];
  document.getElementById('introEyebrow').textContent = 'LEVEL '+(idx+1)+' OF '+LEVEL_SPECS.length;
  document.getElementById('introName').textContent = lvl.name;
  document.getElementById('introHint').textContent = lvl.hint;
  state = 'intro';
  showScreen('screen-intro');
}

function startLevelPlay(){
  ensureAudio();
  loadLevel(levelIndex);
  state = 'playing';
  hideAllScreens();
  document.getElementById('hud').classList.remove('hidden');
  if(isMobile()) document.getElementById('jumpBtn').classList.remove('hidden');
  updateHUD();
}

function togglePause(pause){
  if(pause){
    state = 'paused';
    showScreen('screen-pause');
  } else {
    state = 'playing';
    hideAllScreens();
  }
}

function buildLevelSelect(){
  const row = document.getElementById('levelRow');
  row.innerHTML = '';
  LEVEL_SPECS.forEach((lvl,i)=>{
    const b = document.createElement('button');
    b.className = 'btn level-btn';
    const locked = i >= unlockedCount;
    b.disabled = locked;
    b.innerHTML = '<b>'+(i+1)+'</b>'+(locked?'LOCKED':lvl.name.split(' ')[0]);
    b.addEventListener('click', ()=>{
      if(locked) return;
      goToIntro(i);
    });
    row.appendChild(b);
  });
}

document.getElementById('btnPlay').addEventListener('click', ()=>{ ensureAudio(); goToIntro(Math.min(levelIndex, unlockedCount-1)); });
document.getElementById('btnLevels').addEventListener('click', ()=>{ buildLevelSelect(); state='levels'; showScreen('screen-levels'); });
document.getElementById('btnBackFromLevels').addEventListener('click', ()=>{ state='menu'; showScreen('screen-title'); });
document.getElementById('btnStartLevel').addEventListener('click', startLevelPlay);
document.getElementById('btnResume').addEventListener('click', ()=>togglePause(false));
document.getElementById('btnRestartLevel').addEventListener('click', ()=>{ startLevelPlay(); });
document.getElementById('btnPauseMenu').addEventListener('click', ()=>{
  state='menu';
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('jumpBtn').classList.add('hidden');
  showScreen('screen-title');
});
document.getElementById('btnCompleteMenu').addEventListener('click', ()=>{
  state='menu';
  document.getElementById('hud').classList.add('hidden');
  document.getElementById('jumpBtn').classList.add('hidden');
  showScreen('screen-title');
});
document.getElementById('btnNextLevel').addEventListener('click', ()=>{
  const next = levelIndex+1;
  if(next >= LEVEL_SPECS.length){
    document.getElementById('victoryDeaths').textContent = totalDeaths;
    state='victory';
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('jumpBtn').classList.add('hidden');
    showScreen('screen-victory');
  } else {
    goToIntro(next);
  }
});
document.getElementById('btnPlayAgain').addEventListener('click', ()=>{
  levelIndex = 0; unlockedCount = 1; totalDeaths = 0;
  state='menu';
  showScreen('screen-title');
});
document.getElementById('pauseBtn').addEventListener('click', ()=>{ if(state==='playing') togglePause(true); });
document.getElementById('muteBtn').addEventListener('click', (e)=>{
  muted = !muted;
  e.target.textContent = muted ? '🔇' : '🔊';
});

resizeCanvas();
new ResizeObserver(resizeCanvas).observe(document.getElementById('stage'));
level = LEVEL_SPECS[0];
player.x = level.startX; player.y = level.startY;
camX = 0;
requestAnimationFrame(loop);

})();
