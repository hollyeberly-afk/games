// Stickman Archers — player vs enemy archers (clean file)
(function(){
    const c = document.createElement('div');
    c.id = 'js-check';
    c.textContent = 'JS loaded';
    c.style.position = 'fixed'; c.style.left = '8px'; c.style.bottom = '8px'; c.style.zIndex = 999999;
    c.style.background = '#10b981'; c.style.color = '#072'; c.style.padding = '6px 8px'; c.style.borderRadius = '6px';
    c.style.fontWeight = '700'; c.style.fontSize = '13px';
    document.addEventListener('DOMContentLoaded', ()=>{ try{ document.body.appendChild(c); setTimeout(()=>c.remove(),2500); }catch(e){} });
})();

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 0, H = 0;
let PLATFORM_Y = 0;
function resize(){ W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; PLATFORM_Y = Math.floor(H * 0.72); }
window.addEventListener('resize', resize); resize();

let running = false;
let score = 0;
let player = null;
let enemies = [];
let playerArrows = [];
let enemyArrows = [];
let spawnTimer = 0;

const ARROW_SPEED = 18;
const ENEMY_SPAWN_INTERVAL = 1600;

function rnd(min,max){ return Math.random()*(max-min)+min }
function createPlayer(){ return { x: 120, y: Math.floor(H*0.7)-10, hp:100 }; }
function spawnEnemy(){ const y = Math.floor(H*0.7) - 8 + rnd(-30,30); const e = { x: W + 40, y, hp: 30 + Math.floor(rnd(0,40)), bobOffset: Math.random()*1000, fireTimer: rnd(600,2000) }; enemies.push(e); }
function fireArrow(fromX, fromY, targetX, targetY, list){ const dx = targetX - fromX, dy = targetY - fromY; const dist = Math.max(1, Math.hypot(dx,dy)); const vx = dx/dist * ARROW_SPEED, vy = dy/dist * ARROW_SPEED; list.push({ x: fromX, y: fromY, vx, vy, angle: Math.atan2(dy,dx) }); }

function drawArcher(x,y,opts={scale:1,flip:false,drawAmount:0}){
    ctx.save(); ctx.translate(x,y); const s = opts.scale||1; ctx.scale(opts.flip?-1:1,1); ctx.lineWidth = 4*s; ctx.strokeStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, -30*s, 12*s, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -18*s); ctx.lineTo(0, 14*s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 14*s); ctx.lineTo(-14*s, 44*s); ctx.moveTo(0,14*s); ctx.lineTo(16*s,44*s); ctx.stroke();
    const armY = -4*s; const armLen = 44*s; const leftAngle = -0.9; const rightAngleRest = 0.2; const rightAnglePulled = -1.1; const draw = Math.max(0, Math.min(1, opts.drawAmount||0)); const rightAngle = rightAngleRest + (rightAnglePulled - rightAngleRest)*draw;
    const lx = Math.cos(leftAngle)*armLen, ly = Math.sin(leftAngle)*armLen; const rx = Math.cos(rightAngle)*armLen, ry = Math.sin(rightAngle)*armLen;
    ctx.beginPath(); ctx.moveTo(0, armY); ctx.lineTo(lx, ly + armY); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, armY-2); ctx.lineTo(rx, ry + armY-2); ctx.stroke();
    ctx.beginPath(); ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 5*s; ctx.arc(lx*0.65, armY + ly*0.65, 30*s, -1.2, 1.2); ctx.stroke(); ctx.beginPath(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2*s; ctx.moveTo(lx, ly + armY); ctx.lineTo(rx, ry + armY-2); ctx.stroke();
    ctx.restore();
}

let lastTime = 0;
function update(t){ if(!running){ requestAnimationFrame(update); return; } const dt = Math.min(40, t - (lastTime||t)); lastTime = t;
    spawnTimer -= dt; if(spawnTimer <= 0){ spawnTimer = ENEMY_SPAWN_INTERVAL + rnd(-500,800); spawnEnemy(); }
    for(let i=enemies.length-1;i>=0;i--){ const e = enemies[i]; e.x -= 0.6 * (dt/16); e.y += Math.sin((Date.now() + e.bobOffset)/300) * 0.4; e.fireTimer -= dt; if(e.fireTimer <= 0){ e.fireTimer = rnd(900,2200); if(player){ fireArrow(e.x-8, e.y-6, player.x+6, player.y-20, enemyArrows); } } if(e.x < -60) { enemies.splice(i,1); } }
    for(let i=playerArrows.length-1;i>=0;i--){ const a = playerArrows[i]; a.x += a.vx; a.y += a.vy; for(let j=enemies.length-1;j>=0;j--){ const e = enemies[j]; const dx=a.x-e.x, dy=a.y-e.y; if(dx*dx+dy*dy < 900){ e.hp -= 20; playerArrows.splice(i,1); if(e.hp<=0){ score += 10; enemies.splice(j,1);} break; } } if(a.x< -50 || a.x>W+50 || a.y < -50 || a.y>H+50) playerArrows.splice(i,1); }
    for(let i=enemyArrows.length-1;i>=0;i--){ const a=enemyArrows[i]; a.x+=a.vx; a.y+=a.vy; const dx=a.x-player.x, dy=a.y-player.y; if(dx*dx+dy*dy<900){ player.hp -= 15; enemyArrows.splice(i,1); if(player.hp<=0){ endGame(); } } if(a.x< -50 || a.x>W+50 || a.y<-50 || a.y>H+50) enemyArrows.splice(i,1); }
    for(const e of enemies){ const dx = e.x - player.x; if(Math.abs(dx) < 20 && Math.abs(e.y - player.y) < 30){ player.hp -= 0.2; if(player.hp<=0) endGame(); } }
    const scoreEl = document.getElementById('score'); if(scoreEl) scoreEl.textContent = 'Score: ' + score; const hpEl = document.getElementById('health'); if(hpEl) hpEl.textContent = 'Health: ' + Math.max(0, Math.floor(player.hp)); draw(); requestAnimationFrame(update); }

function draw(){ ctx.clearRect(0,0,W,H); ctx.fillStyle = '#1f2937'; ctx.fillRect(0, Math.floor(H*0.7), W, Math.floor(H*0.3)); if(player) drawArcher(player.x, player.y, {scale:1.3,flip:false,drawAmount:0}); for(const e of enemies){ const drawAmt = (e.fireTimer && e.fireTimer < 200) ? (1 - e.fireTimer/200) : 0; drawArcher(e.x, e.y, {scale:1,flip:true,drawAmount:drawAmt}); } ctx.lineWidth = 3; for(const a of playerArrows){ ctx.save(); ctx.translate(a.x,a.y); ctx.rotate(a.angle); ctx.strokeStyle='#fff'; ctx.beginPath(); ctx.moveTo(-8,0); ctx.lineTo(18,0); ctx.stroke(); ctx.restore(); } ctx.lineWidth = 3; for(const a of enemyArrows){ ctx.save(); ctx.translate(a.x,a.y); ctx.rotate(a.angle); ctx.strokeStyle='#f87171'; ctx.beginPath(); ctx.moveTo(-8,0); ctx.lineTo(18,0); ctx.stroke(); ctx.restore(); } }

canvas.addEventListener('pointerdown', e=>{ if(!running) return; const rect = canvas.getBoundingClientRect(); const x = e.clientX - rect.left, y = e.clientY - rect.top; fireArrow(player.x+8, player.y-18, x, y, playerArrows); });

function startGame(){ player = createPlayer(); enemies = []; playerArrows = []; enemyArrows = []; score = 0; spawnTimer = 400; running = true; document.getElementById('menu')?.classList.add('hidden'); document.getElementById('gameover')?.classList.add('hidden'); requestAnimationFrame(update); }

function endGame(){ running = false; document.getElementById('gameover')?.classList.remove('hidden'); document.getElementById('final-score') && (document.getElementById('final-score').textContent = 'Score: ' + score); }

window.startGame = startGame;
setTimeout(()=>{ document.getElementById('score') && (document.getElementById('score').textContent='Score: 0'); },50);

const SERVER_URL = 'http://localhost:3000';
function loadLeaderboard(){ try{ return JSON.parse(localStorage.getItem('leaderboard')||'[]'); }catch(e){return []} }
function saveLeaderboard(name, score){ const list = loadLeaderboard(); list.push({name,score,ts:Date.now()}); list.sort((a,b)=>b.score - a.score || a.ts - b.ts); const top = list.slice(0,10); localStorage.setItem('leaderboard', JSON.stringify(top)); }
async function submitScoreRemote(name, score){ if(!SERVER_URL) throw new Error('no server'); const res = await fetch((SERVER_URL||'') + '/scores', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({name, score}) }); if(!res.ok) throw new Error('submit failed'); return res.json(); }

function hideLeaderboard(){ const el = document.getElementById('leaderboard'); if(el) el.classList.add('hidden'); }

try{ document.getElementById('leaderboard-btn')?.addEventListener('click', showLeaderboard); }catch(e){}
try{ document.getElementById('close-leader')?.addEventListener('click', hideLeaderboard); }catch(e){}
try{ document.getElementById('clear-leader')?.addEventListener('click', ()=>{ localStorage.removeItem('leaderboard'); showLeaderboard(); }); }catch(e){}
