const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const W = canvas.width;
const H = canvas.height;
const GROUND = 402;
const LEVEL_W = 3600;

const keys = new Set();
const tapKey = (k, down) => down ? keys.add(k) : keys.delete(k);
window.addEventListener('keydown', (e) => tapKey(e.key.toLowerCase(), true));
window.addEventListener('keyup', (e) => tapKey(e.key.toLowerCase(), false));

document.querySelectorAll('.touch button').forEach(btn => {
  const k = btn.dataset.key;
  btn.addEventListener('touchstart', e => { e.preventDefault(); tapKey(k, true); }, {passive:false});
  btn.addEventListener('touchend', e => { e.preventDefault(); tapKey(k, false); }, {passive:false});
  btn.addEventListener('mousedown', () => tapKey(k, true));
  btn.addEventListener('mouseup', () => tapKey(k, false));
  btn.addEventListener('mouseleave', () => tapKey(k, false));
});

function initState() {
  return {
    scene: 'title',
    cameraX: 0,
    score: 0,
    lives: 3,
    time: 180,
    health: 8,
    maxHealth: 10,
    paused: false,
    won: false,
    lost: false,
    weapon: 1,
    weaponTimer: 0
  };
}

const state = initState();

const player = {
  x: 70, y: GROUND - 48, w: 24, h: 48, vx: 0, vy: 0,
  facing: 1, onGround: false, shootCd: 0, invuln: 0
};

const platforms = [
  {x:0,y:GROUND,w:770,h:200},
  {x:860,y:GROUND-70,w:680,h:270},
  {x:1660,y:GROUND,w:560,h:200},
  {x:2360,y:GROUND-85,w:580,h:285},
  {x:3060,y:GROUND,w:560,h:200},
];

const waterfall = {x:760, y:GROUND-24, w:100, h:H-(GROUND-24)};

const enemies = [];
const bullets = [];
const eBullets = [];
const particles = [];
const drops = [];

const boss = {x:3260,y:GROUND-230,w:230,h:200,hp:55,maxHp:55,active:true,cd:0};

function resetLevel() {
  player.x = 70; player.y = GROUND - 48; player.vx = player.vy = 0;
  state.cameraX = 0; state.time = 180; state.score = 0; state.health = state.maxHealth;
  state.weapon = 1; state.weaponTimer = 0; state.won = state.lost = false;
  bullets.length = eBullets.length = particles.length = drops.length = 0;
  enemies.length = 0;
  [
    ['soldier',980,GROUND-104],['soldier',1110,GROUND-104],['drone',1300,220],
    ['soldier',1760,GROUND-48],['boat',1940,H-78],['soldier',2400,GROUND-118],
    ['drone',2600,180],['soldier',3110,GROUND-48],['soldier',3340,GROUND-48],
  ].forEach(([t,x,y]) => enemies.push({type:t,x,y,w:t==='drone'?52:t==='boat'?56:24,h:t==='drone'?22:t==='boat'?24:34,hp:t==='soldier'?2:t==='boat'?4:5,alive:true,cd:0,vx:-1}));
  boss.hp = boss.maxHp; boss.active = true; boss.cd = 0;
}
resetLevel();

function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function hit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}

function blast(x,y,n=16,c='#ff8a33'){
  for(let i=0;i<n;i++){
    const a=Math.random()*Math.PI*2,s=40+Math.random()*140;
    particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-20,t:.5+Math.random()*.5,c,sz:2+Math.random()*3});
  }
}

function spawnDrop(x,y){ if (Math.random()<0.33) drops.push({x,y,w:18,h:18,type:Math.random()<0.7?'f':'h',t:8}); }

function damagePlayer(d){
  if (player.invuln>0 || state.scene!=='play') return;
  state.health -= d; player.invuln = 1;
  if (state.health <= 0) {
    state.lives--;
    if (state.lives < 0) state.lost = true;
    else { state.health = state.maxHealth; player.x = Math.max(20, player.x - 160); player.y = GROUND - 48; }
  }
}

function shootFromPlayer() {
  const sx = player.x + (player.facing>0?player.w:-2), sy = player.y + 18;
  if (state.weapon === 1) bullets.push({x:sx,y:sy,w:8,h:4,vx:player.facing*520,vy:0,alive:true});
  else if (state.weapon === 2) {
    [-0.2,0,0.2].forEach(a => bullets.push({x:sx,y:sy,w:8,h:4,vx:Math.cos(a)*player.facing*480,vy:Math.sin(a)*180,alive:true}));
  }
}

function update(dt) {
  if (keys.has('p')) { state.paused = !state.paused; keys.delete('p'); }
  if (state.scene === 'title') {
    if (keys.has('enter')) { state.scene = 'play'; keys.delete('enter'); }
    return;
  }
  if (state.won || state.lost) { if (keys.has('r')) { Object.assign(state, initState()); resetLevel(); state.scene='play'; } return; }
  if (state.paused) return;

  state.time = Math.max(0, state.time - dt);
  if (state.time <= 0) state.lost = true;
  if (state.weaponTimer > 0) { state.weaponTimer -= dt; if (state.weaponTimer <= 0) state.weapon = 1; }

  const L = keys.has('a')||keys.has('arrowleft');
  const R = keys.has('d')||keys.has('arrowright');
  const J = keys.has('w')||keys.has('arrowup')||keys.has(' ');
  const F = keys.has('j')||keys.has('z');

  const tv = L?-180:R?180:0;
  player.vx += (tv-player.vx)*Math.min(1,dt*14);
  if (tv) player.facing = Math.sign(tv);
  if (J && player.onGround){ player.vy = -330; player.onGround = false; }

  player.vy += 760*dt;
  player.x += player.vx*dt; player.y += player.vy*dt;
  player.onGround = false;

  for (const p of platforms) {
    if (player.x+player.w>p.x&&player.x<p.x+p.w&&player.y+player.h>=p.y&&player.y+player.h<=p.y+28&&player.vy>=0){
      player.y = p.y - player.h; player.vy = 0; player.onGround = true;
    }
  }

  if (player.y > H+120) damagePlayer(99);
  player.x = clamp(player.x,0,LEVEL_W-player.w);

  player.shootCd -= dt;
  if (F && player.shootCd<=0){ shootFromPlayer(); player.shootCd = state.weapon===1?0.14:0.2; }

  bullets.forEach(b => {
    b.x += b.vx*dt; b.y += b.vy*dt;
    if (b.x<-40||b.x>LEVEL_W+40||b.y<-30||b.y>H+100) b.alive=false;

    enemies.forEach(e=>{
      if (!e.alive||!hit(b,e)) return;
      e.hp--; b.alive = false;
      if (e.hp<=0){ e.alive=false; state.score += e.type==='soldier'?150:e.type==='boat'?300:350; blast(e.x+e.w/2,e.y+e.h/2,14); spawnDrop(e.x,e.y); }
    });

    if (boss.active && hit(b,boss)){ boss.hp--; b.alive=false; if (boss.hp<=0){ boss.active=false; state.score+=5000; state.won=true; blast(boss.x+boss.w/2,boss.y+boss.h/2,70,'#ffd044'); } }
  });

  enemies.forEach(e=>{
    if (!e.alive) return;
    if (e.type==='soldier') {
      e.x += e.vx*70*dt;
      e.cd -= dt;
      if (Math.abs(player.x-e.x)<290 && e.cd<=0){
        const dir = Math.sign(player.x-e.x)||-1;
        eBullets.push({x:e.x+12,y:e.y+12,w:7,h:4,vx:dir*260,vy:0,alive:true});
        e.cd = 1 + Math.random()*0.6;
      }
    } else if (e.type==='drone') {
      e.x += e.vx*86*dt; e.y += Math.sin(performance.now()/220 + e.x*0.02) * 28 * dt;
      e.cd -= dt;
      if (e.cd<=0){
        const dx=player.x-e.x,dy=player.y-e.y,l=Math.hypot(dx,dy)||1;
        eBullets.push({x:e.x,y:e.y+8,w:8,h:5,vx:dx/l*220,vy:dy/l*220,alive:true});
        e.cd = 1.2;
      }
    } else {
      e.x += e.vx*70*dt; e.cd -= dt;
      if (e.cd<=0){ eBullets.push({x:e.x+4,y:e.y,w:8,h:4,vx:-250,vy:0,alive:true}); e.cd=0.9; }
    }
    if (hit(player,e)) damagePlayer(2);
  });

  if (boss.active && player.x>2980) {
    boss.cd -= dt;
    if (boss.cd<=0){
      const sx=boss.x-20,sy=boss.y+90,dx=player.x-sx,dy=player.y-sy,l=Math.hypot(dx,dy)||1;
      eBullets.push({x:sx,y:sy,w:10,h:6,vx:dx/l*250,vy:dy/l*250,alive:true});
      boss.cd=0.38;
    }
  }

  eBullets.forEach(b=>{
    b.x += b.vx*dt; b.y += b.vy*dt;
    if (hit(player,b)){ b.alive=false; damagePlayer(1); }
    if (b.x<-40||b.x>LEVEL_W+40||b.y<-30||b.y>H+100) b.alive=false;
  });

  drops.forEach(d=>{
    d.t -= dt;
    if (hit(player,d)){
      if (d.type==='f'){ state.weapon=2; state.weaponTimer=15; state.score+=500; }
      else { state.health = Math.min(state.maxHealth, state.health + 3); state.score += 250; }
      d.t = -1;
    }
  });

  particles.forEach(p=>{ p.t-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy += 240*dt; });
  bullets.splice(0,bullets.length,...bullets.filter(b=>b.alive));
  eBullets.splice(0,eBullets.length,...eBullets.filter(b=>b.alive));
  particles.splice(0,particles.length,...particles.filter(p=>p.t>0));
  drops.splice(0,drops.length,...drops.filter(d=>d.t>0));

  player.invuln = Math.max(0, player.invuln - dt);
  state.cameraX = clamp(player.x - 280, 0, LEVEL_W - W);
}

function drawSky() {
  const g = ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0c3f98'); g.addColorStop(0.6,'#1a70d8'); g.addColorStop(1,'#1645a8');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for(let i=0;i<7;i++){
    const cx=(i*260-state.cameraX*0.15)%(W+220)-70,cy=70+(i%3)*18;
    ctx.beginPath(); ctx.arc(cx,cy,28,0,Math.PI*2); ctx.arc(cx+28,cy-5,24,0,Math.PI*2); ctx.arc(cx+52,cy,20,0,Math.PI*2); ctx.fill();
  }
}

function drawJungle(parallax,color){
  const base=H-260; ctx.fillStyle=color;
  for(let i=0;i<25;i++){
    const x=((i*120-state.cameraX*parallax)%(W+180))-90,h=120+((i*13)%90);
    ctx.fillRect(x+26,base-h,12,h);
    for(let f=0;f<8;f++) ctx.fillRect(x+f*6,base-h+10+(f%2?8:0),24,8);
  }
}

function drawTerrain(){
  platforms.forEach(p=>{
    const sx=p.x-state.cameraX;
    ctx.fillStyle='#5d5715'; ctx.fillRect(sx,p.y,p.w,p.h);
    for(let y=p.y;y<p.y+p.h;y+=30) for(let x=sx;x<sx+p.w;x+=36){
      ctx.fillStyle=((x/36+y/30)%2)?'#767220':'#3f3f10'; ctx.fillRect(x+2,y+2,30,26);
    }
    ctx.fillStyle='#4aaa2c'; ctx.fillRect(sx,p.y-12,p.w,12);
    ctx.fillStyle='#85e73c'; for(let x=sx;x<sx+p.w;x+=8) ctx.fillRect(x,p.y-12+(x%16?1:0),6,3);
  });

  ctx.fillStyle='#0f6ee0'; ctx.fillRect(-state.cameraX,H-80,LEVEL_W,80);
  ctx.fillStyle='#9edcff'; for(let x=-state.cameraX;x<W;x+=18) ctx.fillRect(x,H-79+((x+Date.now()/36)%20<10?1:2),12,2);

  const wx=waterfall.x-state.cameraX; ctx.fillStyle='#66b9ff'; ctx.fillRect(wx,waterfall.y,waterfall.w,waterfall.h);
  for(let y=waterfall.y;y<H;y+=14){ ctx.fillStyle=(y/14)%2?'#e2f8ff':'#9ad7ff'; ctx.fillRect(wx+18,y,8,10); ctx.fillRect(wx+48,y+4,8,8); ctx.fillRect(wx+76,y+8,8,6); }
}

function drawPlayer(){
  if (player.invuln>0 && Math.floor(player.invuln*12)%2===0) return;
  const x=player.x-state.cameraX,y=player.y;
  ctx.fillStyle='#f0c7a1'; ctx.fillRect(x+8,y+2,8,8);
  ctx.fillStyle='#5a2f23'; ctx.fillRect(x+6,y+2,12,3);
  ctx.fillStyle='#2a59d3'; ctx.fillRect(x+7,y+18,10,24);
  ctx.fillStyle='#f0c7a1'; ctx.fillRect(x+2,y+16,6,16); ctx.fillRect(x+16,y+16,6,16);
  ctx.fillStyle='#212229'; ctx.fillRect(x + (player.facing>0?20:-6), y+18, 10, 4);
}

function drawEnemy(e){
  const x=e.x-state.cameraX,y=e.y;
  if (e.type==='soldier'){ ctx.fillStyle='#aa1d1d'; ctx.fillRect(x+5,y+6,14,20); ctx.fillStyle='#efceb1'; ctx.fillRect(x+8,y,8,8); }
  else if (e.type==='drone'){ ctx.fillStyle='#707680'; ctx.fillRect(x,y+8,e.w,8); ctx.fillStyle='#3f434a'; ctx.fillRect(x+8,y+2,36,6); ctx.fillStyle='#f48728'; ctx.fillRect(x+4,y+10,4,4); }
  else { ctx.fillStyle='#616772'; ctx.fillRect(x,y,e.w,e.h); ctx.fillStyle='#a4acb8'; ctx.fillRect(x+4,y+4,46,8); ctx.fillStyle='#ac1a1a'; ctx.fillRect(x+22,y-10,10,10); }
}

function drawBoss(){
  if (!boss.active) return;
  const x=boss.x-state.cameraX,y=boss.y;
  ctx.fillStyle='#686962'; ctx.fillRect(x,y,boss.w,boss.h);
  ctx.fillStyle='#4e5048'; ctx.fillRect(x+20,y+18,90,58); ctx.fillRect(x+135,y+40,70,120);
  ctx.fillStyle='#b32020'; ctx.fillRect(x+150,y+62,36,20);
  ctx.fillStyle='#8f9189'; ctx.fillRect(x-18,y+84,42,18); ctx.fillStyle='#d2d4ce'; ctx.fillRect(x-34,y+88,16,8);
  ctx.fillStyle='#000'; ctx.fillRect(x+18,y-16,184,8);
  ctx.fillStyle='#8f1818'; ctx.fillRect(x+20,y-14,180*(boss.hp/boss.maxHp),4);
}

function drawHUD(){
  ctx.fillStyle='rgba(0,0,0,.84)'; ctx.fillRect(0,0,W,54);
  ctx.fillStyle='#e2e8f4'; ctx.font='bold 22px monospace';
  ctx.fillText(`1P x${String(Math.max(state.lives,0)).padStart(2,'0')}`,16,34);
  ctx.fillText('LIFE',168,34);
  for(let i=0;i<state.maxHealth;i++){ ctx.fillStyle=i<state.health?'#d64035':'#41464f'; ctx.fillRect(242+i*20,19,16,16); }
  ctx.fillStyle='#f6d58b'; ctx.fillText(`TIME ${Math.floor(state.time/60)}:${String(Math.floor(state.time%60)).padStart(2,'0')}`,446,34);
  ctx.fillStyle='#dbe6ff'; ctx.fillText(`SCORE ${String(state.score).padStart(6,'0')}`,724,34);
  if (state.weapon===2){ ctx.fillStyle='#ffcf50'; ctx.fillText(`F ${Math.ceil(state.weaponTimer)}`,890,34); }
}

function drawBullets(){ ctx.fillStyle='#ffd188'; bullets.forEach(b=>ctx.fillRect(b.x-state.cameraX,b.y,b.w,b.h)); ctx.fillStyle='#ff782f'; eBullets.forEach(b=>ctx.fillRect(b.x-state.cameraX,b.y,b.w,b.h)); }
function drawDrops(){ drops.forEach(d=>{ ctx.fillStyle=d.type==='f'?'#f4c034':'#2dd76d'; ctx.fillRect(d.x-state.cameraX,d.y,18,18); ctx.fillStyle='#1b1e23'; ctx.fillText(d.type.toUpperCase(),d.x-state.cameraX+4,d.y+14); }); }
function drawParticles(){ particles.forEach(p=>{ ctx.globalAlpha=Math.max(0,p.t); ctx.fillStyle=p.c; ctx.fillRect(p.x-state.cameraX,p.y,p.sz,p.sz); }); ctx.globalAlpha=1; }

function drawOverlay(){
  if (state.scene==='title'){
    ctx.fillStyle='rgba(0,0,0,.6)'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.font='bold 44px monospace'; ctx.fillText('JUNGLE STRIKE RUN',W/2,H/2-30);
    ctx.font='22px monospace'; ctx.fillStyle='#ffe190'; ctx.fillText('Press ENTER to Start',W/2,H/2+20);
    ctx.textAlign='start'; return;
  }
  if (!state.paused && !state.won && !state.lost) return;
  ctx.fillStyle='rgba(0,0,0,.66)'; ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.font='bold 40px monospace';
  ctx.fillText(state.won?'MISSION COMPLETE':state.lost?'GAME OVER':'PAUSED',W/2,H/2-14);
  ctx.font='20px monospace'; ctx.fillText('Press R to restart',W/2,H/2+24); ctx.textAlign='start';
}

let last=performance.now();
function loop(now){
  const dt=Math.min(0.033,(now-last)/1000); last=now;
  update(dt);
  drawSky(); drawJungle(0.2,'#133f1f'); drawJungle(0.45,'#0c2914'); drawTerrain();
  enemies.filter(e=>e.alive).forEach(drawEnemy); drawBoss(); drawBullets(); drawDrops(); drawPlayer(); drawParticles(); drawHUD(); drawOverlay();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
