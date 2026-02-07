// Stickman Archers — player vs enemy archers
console.log('[script] loading...');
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
let coins = 0;
let player = null;
let enemies = [];
let playerArrows = [];
let enemyArrows = [];
let coinItems = [];
let spawnTimer = 0;
let keys = {};
let screenShake = { x: 0, y: 0, decay: 0 };
let shootingAnimation = 0;
let shootCooldown = 0;
let platforms = [];
let upgrades = { speedMul: 1, jumpMul: 1, reloadMul: 1, damageMul: 1 };
let totalKills = 0;

const ARROW_SPEED = 8; // Slower arrows
const ENEMY_SPAWN_INTERVAL = 1600;

function rnd(min,max){ return Math.random()*(max-min)+min; }
function createPlayer(){ return { x: 120, y: Math.floor(H*0.7)-10, hp:100, vx: 0, vy: 0, walkCycle: 0, onGround: false }; }
function spawnEnemy(){ const y = Math.floor(H*0.7) - 8 + rnd(-30,30); const e = { x: W + 40, y, hp: 30 + Math.floor(rnd(0,40)), bobOffset: Math.random()*1000, fireTimer: rnd(600,2000) }; enemies.push(e); }
function fireArrow(fromX, fromY, targetX, targetY, list){ const dx = targetX - fromX, dy = targetY - fromY; const dist = Math.max(1, Math.hypot(dx,dy)); const vx = dx/dist * ARROW_SPEED, vy = dy/dist * ARROW_SPEED; list.push({ x: fromX, y: fromY, vx, vy, angle: Math.atan2(dy,dx) }); }
function spawnCoin(x, y){ coinItems.push({ x, y, wobble: Math.random()*1000 }); }

function createPlatforms(){
    platforms = [
        { x: 0, y: Math.floor(H*0.7), w: W, h: 30 }, // Ground
        { x: 150, y: Math.floor(H*0.5), w: 200, h: 20 }, // Left platform
        { x: W-350, y: Math.floor(H*0.55), w: 200, h: 20 }, // Right platform
        { x: Math.floor(W*0.4), y: Math.floor(H*0.35), w: 180, h: 20 }, // Center upper
        { x: 80, y: Math.floor(H*0.25), w: 150, h: 20 }, // Upper left
        { x: W-230, y: Math.floor(H*0.28), w: 150, h: 20 }, // Upper right
        { x: Math.floor(W*0.3), y: Math.floor(H*0.6), w: 140, h: 20 }, // Middle left
        { x: Math.floor(W*0.65), y: Math.floor(H*0.42), w: 140, h: 20 }, // Middle right
        { x: Math.floor(W*0.15), y: Math.floor(H*0.42), w: 120, h: 20 }, // Left staircase
        { x: Math.floor(W*0.7), y: Math.floor(H*0.6), w: 150, h: 20 } // Right staircase
    ];
}

function drawArcher(x,y,opts={scale:1,flip:false,drawAmount:0,walkCycle:0}){
    ctx.save();
    ctx.translate(x,y);
    const s = opts.scale||1;
    ctx.scale(opts.flip?-1:1,1);
    ctx.lineWidth = 4*s;
    ctx.strokeStyle = '#fff';
    
    // Head
    ctx.beginPath();
    ctx.arc(0, -30*s, 12*s, 0, Math.PI*2);
    ctx.stroke();
    
    // Torso with sway
    const sway = Math.sin((opts.walkCycle||0)/4) * 3*s;
    ctx.beginPath();
    ctx.moveTo(0+sway, -18*s);
    ctx.lineTo(2*s+sway, 14*s);
    ctx.stroke();
    
    // Legs with walk animation
    const legSwing = Math.sin((opts.walkCycle||0)/3) * 18*s;
    ctx.beginPath();
    ctx.moveTo(2*s+sway, 14*s);
    ctx.lineTo(-12*s+legSwing, 44*s);
    ctx.moveTo(2*s+sway,14*s);
    ctx.lineTo(18*s-legSwing, 44*s);
    ctx.stroke();
    
    // Left arm (always resting)
    const armY = -4*s;
    const armLen = 44*s;
    const leftAngle = -0.9;
    const lx = Math.cos(leftAngle)*armLen, ly = Math.sin(leftAngle)*armLen;
    ctx.beginPath();
    ctx.moveTo(0+sway, armY);
    ctx.lineTo(lx, ly + armY);
    ctx.stroke();
    
    // Bow (left hand)
    const bowX = lx*0.65, bowY = armY + ly*0.65, bowRadius = 30*s;
    ctx.beginPath();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5*s;
    ctx.arc(bowX, bowY, bowRadius, -1.2, 1.2);
    ctx.stroke();
    
    // Right arm drawing bow (animated pull)
    const rightAngleRest = 0.2;
    const rightAnglePulled = -1.1;
    const draw = Math.max(0, Math.min(1, opts.drawAmount||0));
    const rightAngle = rightAngleRest + (rightAnglePulled - rightAngleRest)*draw;
    const rx = Math.cos(rightAngle)*armLen, ry = Math.sin(rightAngle)*armLen;
    ctx.beginPath();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4*s;
    ctx.moveTo(0+sway, armY-2);
    ctx.lineTo(rx, ry + armY-2);
    ctx.stroke();
    
    // Bowstring attached to bow arc endpoints
    const bowTopAngle = 1.2;
    const bowBotAngle = -1.2;
    const bowTopX = bowX + bowRadius * Math.cos(bowTopAngle);
    const bowTopY = bowY + bowRadius * Math.sin(bowTopAngle);
    const bowBotX = bowX + bowRadius * Math.cos(bowBotAngle);
    const bowBotY = bowY + bowRadius * Math.sin(bowBotAngle);
    const stringPullX = rx;
    const stringPullY = ry + armY - 2;
    // Pull backwards based on draw amount
    const stringPullBackX = stringPullX - draw * 35*s;
    
    // Top half of string
    ctx.beginPath();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5*s;
    ctx.moveTo(bowTopX, bowTopY);
    ctx.quadraticCurveTo(
      stringPullBackX - draw * 15*s,
      (bowTopY + stringPullY) * 0.5,
      stringPullX, stringPullY
    );
    ctx.stroke();
    
    // Bottom half of string
    ctx.beginPath();
    ctx.moveTo(bowBotX, bowBotY);
    ctx.quadraticCurveTo(
      stringPullBackX - draw * 15*s,
      (bowBotY + stringPullY) * 0.5,
      stringPullX, stringPullY
    );
    ctx.stroke();
    
    // Glow effect when fully drawn
    if(draw > 0.7) {
      ctx.beginPath();
      ctx.strokeStyle = `rgba(255,255,200,${(draw-0.7)*0.5})`;
      ctx.lineWidth = 5*s;
      ctx.moveTo(bowTopX, bowTopY);
      ctx.quadraticCurveTo(
        stringPullBackX - draw * 15*s,
        (bowTopY + stringPullY) * 0.5,
        stringPullX, stringPullY
      );
      ctx.stroke();
    }
    
    ctx.restore();
}

let lastTime = 0;
function update(t){
    if(!running){
        requestAnimationFrame(update);
        return;
    }
    const dt = Math.min(40, t - (lastTime||t));
    lastTime = t;
    
    // Player movement
    const moveSpeed = 3 * upgrades.speedMul;
    const friction = 0.92;
    if(keys['ArrowLeft'] || keys['a']) player.vx = -moveSpeed;
    else if(keys['ArrowRight'] || keys['d']) player.vx = moveSpeed;
    else player.vx *= friction;
    player.x = Math.max(50, Math.min(W-50, player.x + player.vx));
    player.walkCycle += Math.abs(player.vx) * 0.3;
    
    // Gravity and jumping
    const gravity = 0.25;
    player.vy += gravity;
    player.y += player.vy;
    player.onGround = false;
    
    // Platform collision
    for(const plat of platforms){
        if(player.y + 20 >= plat.y && player.y + 20 <= plat.y + plat.h &&
           player.x + 15 >= plat.x && player.x - 15 <= plat.x + plat.w &&
           player.vy >= 0){
            player.y = plat.y - 20;
            player.vy = 0;
            player.onGround = true;
        }
    }
    
    // Jump
    if((keys['ArrowUp'] || keys['w'] || keys[' ']) && player.onGround){
        player.vy = -15 * upgrades.jumpMul;
        player.onGround = false;
    }
    
    // Decay shooting animation
    shootingAnimation = Math.max(0, shootingAnimation - 0.05);
    // Decay shoot cooldown
    shootCooldown = Math.max(0, shootCooldown - dt);
    
    spawnTimer -= dt;
    if(spawnTimer <= 0){
        spawnTimer = ENEMY_SPAWN_INTERVAL + rnd(-500,800);
        spawnEnemy();
    }
    
    for(let i=enemies.length-1;i>=0;i--){
        const e = enemies[i];
        e.x -= 0.6 * (dt/16);
        e.y += Math.sin((Date.now() + e.bobOffset)/300) * 0.4;
        e.fireTimer -= dt;
        if(e.fireTimer <= 0){
            e.fireTimer = rnd(900,2200);
            if(player){
                fireArrow(e.x-8, e.y-6, player.x+6, player.y-20, enemyArrows);
            }
        }
        if(e.x < -60){
            enemies.splice(i,1);
        }
    }
    
    for(let i=playerArrows.length-1;i>=0;i--){
        const a = playerArrows[i];
        a.x += a.vx;
        a.y += a.vy;
        for(let j=enemies.length-1;j>=0;j--){
            const e = enemies[j];
            const dx=a.x-e.x, dy=a.y-e.y;
            if(dx*dx+dy*dy < 900){
                e.hp -= 20;
                playerArrows.splice(i,1);
                screenShake.decay = 8;
                screenShake.x = rnd(-4,4);
                screenShake.y = rnd(-2,2);
                if(e.hp<=0){
                    score += 10;
                    totalKills++;
                    spawnCoin(e.x, e.y);
                    enemies.splice(j,1);
                }
                break;
            }
        }
        if(a.x< -50 || a.x>W+50 || a.y < -50 || a.y>H+50){
            playerArrows.splice(i,1);
        }
    }
    
    for(let i=enemyArrows.length-1;i>=0;i--){
        const a=enemyArrows[i];
        a.x+=a.vx;
        a.y+=a.vy;
        const dx=a.x-player.x, dy=a.y-player.y;
        if(dx*dx+dy*dy<900){
            player.hp -= (15 * upgrades.damageMul);
            enemyArrows.splice(i,1);
            screenShake.decay=12;
            screenShake.x=rnd(-6,6);
            screenShake.y=rnd(-3,3);
            if(player.hp<=0){
                endGame();
            }
        }
        if(a.x< -50 || a.x>W+50 || a.y<-50 || a.y>H+50){
            enemyArrows.splice(i,1);
        }
    }
    
    // Coin collection
    for(let i=coinItems.length-1;i>=0;i--){
        const c = coinItems[i];
        const dx = c.x - player.x, dy = c.y - player.y;
        if(dx*dx+dy*dy < 1600){
            coins++;
            coinItems.splice(i,1);
        }
    }
    
    for(const e of enemies){
        const dx = e.x - player.x;
        if(Math.abs(dx) < 20 && Math.abs(e.y - player.y) < 30){
            player.hp -= 0.2;
            if(player.hp<=0) endGame();
        }
    }
    
    screenShake.decay *= 0.95;
    if(screenShake.decay < 0.1){
        screenShake.decay = 0;
        screenShake.x = 0;
        screenShake.y = 0;
    }
    
    const scoreEl = document.getElementById('score');
    if(scoreEl) scoreEl.textContent = 'Score: ' + score;
    const hpEl = document.getElementById('health');
    if(hpEl) hpEl.textContent = 'Health: ' + Math.max(0, Math.floor(player.hp));
    draw();
    requestAnimationFrame(update);
}

function draw(){
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(0, Math.floor(H*0.7), W, Math.floor(H*0.3));
    
    // Draw platforms
    ctx.fillStyle = '#4b5563';
    for(const plat of platforms){
        ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
        ctx.strokeStyle = '#6b7280';
        ctx.lineWidth = 2;
        ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
    }
    
    // Draw coins
    for(const c of coinItems){
        ctx.save();
        ctx.translate(c.x, c.y + Math.sin((Date.now() + c.wobble)/300) * 5);
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }
    
    // Apply screen shake
    ctx.save();
    ctx.translate(screenShake.x, screenShake.y);
    
    // Draw player with shooting animation
    if(player) drawArcher(player.x, player.y, {scale:1.3,flip:false,drawAmount:shootingAnimation,walkCycle:player.walkCycle});
    
    for(const e of enemies){
        const drawAmt = (e.fireTimer && e.fireTimer < 200) ? (1 - e.fireTimer/200) : 0;
        drawArcher(e.x, e.y, {scale:1,flip:true,drawAmount:drawAmt,walkCycle:0});
    }
    
    ctx.lineWidth = 3;
    for(const a of playerArrows){
        ctx.save();
        ctx.translate(a.x,a.y);
        ctx.rotate(a.angle);
        ctx.strokeStyle='#fff';
        // Arrow shaft
        ctx.beginPath();
        ctx.moveTo(-12,0);
        ctx.lineTo(20,0);
        ctx.lineWidth = 2;
        ctx.stroke();
        // Arrow head (triangle)
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(20,0);
        ctx.lineTo(26,-4);
        ctx.lineTo(26,4);
        ctx.fill();
        // Arrow fletching
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12,0);
        ctx.lineTo(-16,-3);
        ctx.lineTo(-12,-2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-12,0);
        ctx.lineTo(-16,3);
        ctx.lineTo(-12,2);
        ctx.stroke();
        ctx.restore();
    }
    
    ctx.lineWidth = 3;
    for(const a of enemyArrows){
        ctx.save();
        ctx.translate(a.x,a.y);
        ctx.rotate(a.angle);
        ctx.strokeStyle='#f87171';
        // Arrow shaft
        ctx.beginPath();
        ctx.moveTo(-12,0);
        ctx.lineTo(20,0);
        ctx.lineWidth = 2;
        ctx.stroke();
        // Arrow head (triangle)
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.moveTo(20,0);
        ctx.lineTo(26,-4);
        ctx.lineTo(26,4);
        ctx.fill();
        // Arrow fletching
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-12,0);
        ctx.lineTo(-16,-3);
        ctx.lineTo(-12,-2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-12,0);
        ctx.lineTo(-16,3);
        ctx.lineTo(-12,2);
        ctx.stroke();
        ctx.restore();
    }
    
    ctx.restore();
}

canvas.addEventListener('pointerdown', e=>{
    if(!running) return;
    if(shootCooldown > 0) return; // Can't shoot yet
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    fireArrow(player.x+8, player.y-18, x, y, playerArrows);
    shootingAnimation = 1; // Trigger draw animation on shot
    shootCooldown = 450 * upgrades.reloadMul; // Scaled by reload upgrade
});

window.addEventListener('keydown', e=>{ keys[e.key] = true; });
window.addEventListener('keyup', e=>{ keys[e.key] = false; });

function startGame(){
    console.log('[startGame] called');
    // Remove old upgrade menu if exists
    const oldMenu = document.getElementById('upgrade-menu');
    if(oldMenu) oldMenu.remove();
    
    createPlatforms();
    player = createPlayer();
    enemies = [];
    playerArrows = [];
    enemyArrows = [];
    coinItems = [];
    score = 0;
    spawnTimer = 400;
    running = true;
    const m = document.getElementById('menu');
    if(m) m.classList.add('hidden');
    const g = document.getElementById('gameover');
    if(g) g.classList.add('hidden');
    requestAnimationFrame(update);
}

function endGame(){
    running = false;
    const g = document.getElementById('gameover');
    if(g) g.classList.remove('hidden');
    const f = document.getElementById('final-score');
    if(f) f.textContent = 'Score: ' + score + ' | Coins: ' + coins;
    
    // Show upgrade menu
    const upgradeMenu = document.createElement('div');
    upgradeMenu.id = 'upgrade-menu';
    upgradeMenu.style.position = 'fixed';
    upgradeMenu.style.top = '50%';
    upgradeMenu.style.left = '50%';
    upgradeMenu.style.transform = 'translate(-50%, -50%)';
    upgradeMenu.style.background = '#1f2937';
    upgradeMenu.style.border = '3px solid #10b981';
    upgradeMenu.style.padding = '20px';
    upgradeMenu.style.borderRadius = '10px';
    upgradeMenu.style.zIndex = 10000;
    upgradeMenu.style.color = '#fff';
    upgradeMenu.style.textAlign = 'center';
    upgradeMenu.style.fontFamily = 'monospace';
    
    let html = `<h2 style="margin-top:0; color:#10b981;">Game Over! Choose Upgrades</h2>`;
    html += `<p>You have ${coins} coins</p>`;
    html += `<div style="margin:15px 0; font-size:14px;">`;
    html += `<button onclick="buyUpgrade('speed',10)" style="display:block;width:100%;margin:5px 0;padding:10px;background:#4b5563;border:2px solid #10b981;color:#fff;cursor:pointer;font-weight:bold;">+5% Speed (10 coins)</button>`;
    html += `<button onclick="buyUpgrade('jump',10)" style="display:block;width:100%;margin:5px 0;padding:10px;background:#4b5563;border:2px solid #10b981;color:#fff;cursor:pointer;font-weight:bold;">+5% Jump (10 coins)</button>`;
    html += `<button onclick="buyUpgrade('reload',10)" style="display:block;width:100%;margin:5px 0;padding:10px;background:#4b5563;border:2px solid #10b981;color:#fff;cursor:pointer;font-weight:bold;">-5% Reload Time (10 coins)</button>`;
    html += `<button onclick="buyUpgrade('damage',10)" style="display:block;width:100%;margin:5px 0;padding:10px;background:#4b5563;border:2px solid #10b981;color:#fff;cursor:pointer;font-weight:bold;">-5% Damage Taken (10 coins)</button>`;
    html += `<button onclick="startGame()" style="display:block;width:100%;margin:15px 0;padding:10px;background:#10b981;border:2px solid #fff;color:#000;cursor:pointer;font-weight:bold;font-size:16px;">Play Again</button>`;
    html += `</div>`;
    upgradeMenu.innerHTML = html;
    document.body.appendChild(upgradeMenu);
}

window.startGame = startGame;
console.log('[script] window.startGame =', typeof window.startGame);
setTimeout(()=>{ const s = document.getElementById('score'); if(s) s.textContent='Score: 0'; },50);

window.buyUpgrade = function(type, cost){
    if(coins < cost) return;
    coins -= cost;
    if(type === 'speed') upgrades.speedMul += 0.05;
    else if(type === 'jump') upgrades.jumpMul += 0.05;
    else if(type === 'reload') upgrades.reloadMul *= 0.95;
    else if(type === 'damage') upgrades.damageMul *= 0.95;
    const menu = document.getElementById('upgrade-menu');
    if(menu) menu.remove();
    startGame();
};

const SERVER_URL = 'python3 -m http.server';
function loadLeaderboard(){ try{ return JSON.parse(localStorage.getItem('leaderboard')||'[]'); }catch(e){return []} }
function saveLeaderboard(name, score){ const list = loadLeaderboard(); list.push({name,score,ts:Date.now()}); list.sort((a,b)=>b.score - a.score || a.ts - b.ts); const top = list.slice(0,10); localStorage.setItem('leaderboard', JSON.stringify(top)); }
async function submitScoreRemote(name, score){ if(!SERVER_URL) throw new Error('no server'); const res = await fetch((SERVER_URL||'') + '/scores', { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({name, score}) }); if(!res.ok) throw new Error('submit failed'); return res.json(); }

function hideLeaderboard(){ const el = document.getElementById('leaderboard'); if(el) el.classList.add('hidden'); }

try{ document.getElementById('leaderboard-btn')?.addEventListener('click', ()=> console.log('leaderboard btn')); }catch(e){}
try{ document.getElementById('close-leader')?.addEventListener('click', hideLeaderboard); }catch(e){}
try{ document.getElementById('clear-leader')?.addEventListener('click', ()=>{ localStorage.removeItem('leaderboard'); }); }catch(e){}

console.log('[script] fully loaded');
