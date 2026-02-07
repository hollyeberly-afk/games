// Simple First Person Shooter (2D -> first-person projection)
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 0, H = 0;
function resize(){ W = canvas.width = innerWidth; H = canvas.height = innerHeight; }
window.addEventListener('resize', resize); resize();

// Player
const player = { x: 400, y: 300, angle: 0, speed: 2.1, hp: 100 };
// State
let keys = {};
let pointerLocked = false;
let enemies = [];
let coins = 0;
let shootCooldown = 0;
let bullets = [];

// Weapons
const weapons = {
  'AR-22': { name: 'AR-22', fireRate: 0.09, lastShot: 0, damage: 18, recoil: 0.015, spread: 0.02, ammo: 30, maxAmmo: 30, reloadTime: 1.9, reloading: false },
  'Pistol': { name: 'Pistol', fireRate: 0.4, lastShot: 0, damage: 10, recoil: 0.01, spread: 0.06, ammo: 12, maxAmmo: 12, reloadTime: 1.2, reloading: false }
};
let currentWeapon = weapons['AR-22'];
let lastReloadStart = 0;

// Gameplay tuning
const FOV = Math.PI/3; // 60deg
const MAX_VIEW_DIST = 1200;
const ENEMY_SPAWN_INTERVAL = 1800;
let spawnTimer = 800;

// Pointer lock
const canvasElem = canvas;
document.getElementById('enter').addEventListener('click', ()=> canvasElem.requestPointerLock());
canvasElem.addEventListener('click', ()=> canvasElem.requestPointerLock());

function onPointerLockChange(){
  pointerLocked = (document.pointerLockElement === canvasElem);
}
document.addEventListener('pointerlockchange', onPointerLockChange);

window.addEventListener('mousemove', e => {
  if(!pointerLocked) return;
  player.angle += e.movementX * 0.0025; // sensitivity
});

window.addEventListener('keydown', e => {
  keys[e.key] = true;
  // weapon switching
  if (e.key === '1') currentWeapon = weapons['AR-22'];
  if (e.key === '2') currentWeapon = weapons['Pistol'];
  // reload
  if (e.key.toLowerCase() === 'r') {
    if (!currentWeapon.reloading && currentWeapon.ammo < currentWeapon.maxAmmo) {
      currentWeapon.reloading = true; lastReloadStart = performance.now() / 1000;
    }
  }
});
window.addEventListener('keyup', e => keys[e.key] = false);

// Spawn enemies around perimeter
function spawnEnemy(){
  const side = Math.floor(Math.random()*4);
  let ex, ey;
  const margin = 200;
  if(side===0){ ex = -margin; ey = Math.random()*H; }
  if(side===1){ ex = W + margin; ey = Math.random()*H; }
  if(side===2){ ex = Math.random()*W; ey = -margin; }
  if(side===3){ ex = Math.random()*W; ey = H + margin; }
  enemies.push({ x: ex, y: ey, hp: 40 + Math.random()*40, speed: 0.4 + Math.random()*0.6, id:Date.now()+Math.random() });
}

// Shooting (ray test)
function shoot(dir){
  const now = performance.now() / 1000;
  if (currentWeapon.reloading) return;
  if (currentWeapon.ammo <= 0) {
    currentWeapon.reloading = true; lastReloadStart = now; return;
  }
  if (now - currentWeapon.lastShot < currentWeapon.fireRate) return;
  currentWeapon.lastShot = now;
  currentWeapon.ammo -= 1;
  // spawn a bullet with slight spread
  const spread = (Math.random() - 0.5) * currentWeapon.spread;
  const ang = (typeof dir === 'number' ? dir : player.angle) + spread;
  bullets.push({ x: player.x, y: player.y, dx: Math.cos(ang), dy: Math.sin(ang), life: 1200, speed: 18, damage: currentWeapon.damage });
  // minimal visual recoil
  player.angle += (Math.random() - 0.5) * currentWeapon.recoil;
}

canvasElem.addEventListener('mousedown', e => {
  if(e.button === 0) shoot();
});

// Helpers
function normalizeAngle(a){
  while(a <= -Math.PI) a += Math.PI*2;
  while(a > Math.PI) a -= Math.PI*2;
  return a;
}

// Main loop
let last = performance.now();
function loop(t){
  const dt = t - last; last = t;
  update(dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function update(dt){
  // Movement
  let mv = 0, str = 0;
  if(keys['w'] || keys['ArrowUp']) mv = 1;
  if(keys['s'] || keys['ArrowDown']) mv = -1;
  if(keys['a'] || keys['ArrowLeft']) str = -1;
  if(keys['d'] || keys['ArrowRight']) str = 1;
  const forwardSpeed = player.speed * (dt/16);
  const strafeSpeed = player.speed * 0.85 * (dt/16);
  player.x += Math.cos(player.angle) * forwardSpeed * mv + Math.cos(player.angle + Math.PI/2) * strafeSpeed * str;
  player.y += Math.sin(player.angle) * forwardSpeed * mv + Math.sin(player.angle + Math.PI/2) * strafeSpeed * str;

  // Keep in bounds
  if(player.x < -1000) player.x = -1000; if(player.x > 5000) player.x = 5000;
  if(player.y < -1000) player.y = -1000; if(player.y > 5000) player.y = 5000;

  // Enemies move toward player
  for(const e of enemies){
    const dx = player.x - e.x, dy = player.y - e.y; const dist = Math.hypot(dx,dy);
    e.x += (dx/dist) * e.speed * (dt/16);
    e.y += (dy/dist) * e.speed * (dt/16);
    // If close, damage player slowly
    if(dist < 28){ player.hp -= 0.05 * (dt/16); }
  }

  // Spawn
  spawnTimer -= dt;
  if(spawnTimer <= 0){ spawnTimer = ENEMY_SPAWN_INTERVAL + Math.random()*1000; spawnEnemy(); }

  // Cooldowns
  shootCooldown = Math.max(0, shootCooldown - dt);

  // bullets update & collisions
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.x += b.dx * b.speed * (dt/16);
    b.y += b.dy * b.speed * (dt/16);
    b.life -= dt;
    if (b.life <= 0) { bullets.splice(i, 1); continue; }
    // collision with enemies
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      const dx = e.x - b.x, dy = e.y - b.y;
      // larger collision radius to account for sprite/world scale
      if (Math.hypot(dx, dy) < 28) {
        e.hp -= b.damage || 10;
        console.log('bullet hit', e.id, 'hp now', e.hp);
        bullets.splice(i, 1);
        if (e.hp <= 0) { enemies.splice(j, 1); coins += 5; }
        break;
      }
    }
  }

  // handle reload completion
  const now = performance.now() / 1000;
  if (currentWeapon.reloading && now - lastReloadStart >= currentWeapon.reloadTime) {
    currentWeapon.ammo = currentWeapon.maxAmmo;
    currentWeapon.reloading = false;
  }

  // HUD
  document.getElementById('hp').textContent = Math.max(0, Math.floor(player.hp));
  document.getElementById('coins').textContent = coins;
  const wEl = document.getElementById('weapon');
  if (wEl) {
    const ammoText = currentWeapon.reloading ? 'reloading' : `${currentWeapon.ammo}/${currentWeapon.maxAmmo}`;
    wEl.textContent = `${currentWeapon.name} (${ammoText})`;
  }
  if(player.hp <= 0){ gameOver(); }
}

function gameOver(){
  // unlock pointer
  try{ document.exitPointerLock(); }catch(e){}
  alert('You died! Coins: '+coins+'. Refresh the page to try again.');
  // simple reset
  player.hp = 100; enemies = []; coins = 0; player.x = W/2; player.y = H/2;
}

function render(){
  // sky
  const g = ctx.createLinearGradient(0,0,0,H*0.5);
  g.addColorStop(0,'#7ec0ff'); g.addColorStop(1,'#91d1ff');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H*0.5);
  // ground
  ctx.fillStyle = '#3a3a3a'; ctx.fillRect(0,H*0.5,W,H*0.5);

  // draw enemies as scaled sprites based on distance and relative angle
  // sort by distance back-to-front
  const drawList = [];
  for(const e of enemies){
    const dx = e.x - player.x, dy = e.y - player.y; const dist = Math.hypot(dx,dy);
    const ang = Math.atan2(dy,dx);
    const rel = normalizeAngle(ang - player.angle);
    if(Math.abs(rel) > FOV/2) continue; // outside view
    const screenX = (0.5 + (rel / (FOV/2)) * 0.5) * W;
    const scale = Math.min(1.8, 800 / Math.max(64, dist));
    drawList.push({ e, dist, screenX, scale });
  }
  drawList.sort((a,b)=> b.dist - a.dist);

  for(const item of drawList){
    const e = item.e; const sx = item.screenX; const sc = item.scale; const size = 80 * sc;
    const y = H*0.5 + (1 - sc) * 60; // lower when closer
    // shadow
    ctx.beginPath(); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.ellipse(sx, y+size*0.6, size*0.5, size*0.15,0,0,Math.PI*2); ctx.fill();
    // body
    ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.arc(sx, y, size*0.45, 0, Math.PI*2); ctx.fill();
    // head / color based on hp
    const hpFrac = Math.max(0, e.hp/80);
    ctx.fillStyle = `rgba(${Math.floor(255*(1-hpFrac))},${Math.floor(120*hpFrac)},50,1)`;
    ctx.beginPath(); ctx.arc(sx, y - size*0.35, size*0.28, 0, Math.PI*2); ctx.fill();

    // health bar
    const barW = size*0.6; const barH = 6; const bx = sx - barW/2; const by = y - size*0.8;
    ctx.fillStyle = '#222'; ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = '#10b981'; ctx.fillRect(bx, by, barW * Math.max(0, e.hp/80), barH);
  }

  // crosshair
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W/2-14, H/2); ctx.lineTo(W/2-6, H/2); ctx.moveTo(W/2+6, H/2); ctx.lineTo(W/2+14, H/2);
  ctx.moveTo(W/2, H/2-14); ctx.lineTo(W/2, H/2-6); ctx.moveTo(W/2, H/2+6); ctx.lineTo(W/2, H/2+14);
  ctx.stroke();

  // draw bullets (tracers)
  ctx.fillStyle = 'rgba(255,220,80,0.95)';
  for (const b of bullets) {
    // project bullet direction to screen center offset for simple effect
    const bx = W/2 + (b.dx * 6);
    const by = H/2 + (b.dy * 6);
    ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, Math.PI*2); ctx.fill();
  }

  // HUD text small
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.font = '14px monospace'; ctx.fillText('Enemies: '+enemies.length, 12, H-20);
}

// Expose a quick URL or message
console.log('FPS demo loaded. Open /fps.html and click canvas to start.');
