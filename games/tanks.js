/* Танчики (Battle City / Dendy) — мини-игра для «Эпицентр цифровой техники» */
(function(){
  const GRID = 13;
  const TILE = 32;
  const SIZE = GRID * TILE; // 416x416 logical canvas

  // 0 = пусто, 1 = кирпич, 2 = бетон/сталь, 3 = база (орёл)
  const LEVELS = [
    [
      [0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,1,0,1,0,1,0,1,0,1,0,1,0],
      [0,1,0,1,0,1,0,1,0,1,0,1,0],
      [0,1,0,1,0,1,2,1,0,1,0,1,0],
      [0,1,0,1,0,0,0,0,0,1,0,1,0],
      [0,0,0,0,0,1,0,1,0,0,0,0,0],
      [1,0,2,0,0,0,0,0,0,0,2,0,1],
      [0,0,0,1,0,1,0,1,0,1,0,0,0],
      [0,1,0,1,0,1,1,1,0,1,0,1,0],
      [0,1,0,0,0,0,0,0,0,0,0,1,0],
      [0,1,0,1,0,1,1,1,0,1,0,1,0],
      [0,0,0,0,0,1,3,1,0,0,0,0,0],
      [0,0,0,0,0,1,1,1,0,0,0,0,0],
    ],
    [
      [0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,1,1,0,0,2,0,2,0,0,1,1,0],
      [0,1,0,0,0,1,0,1,0,0,0,1,0],
      [0,0,0,2,0,1,1,1,0,2,0,0,0],
      [1,1,0,1,0,0,0,0,0,1,0,1,1],
      [0,0,0,0,0,2,0,2,0,0,0,0,0],
      [0,1,1,0,1,1,0,1,1,0,1,1,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,1,0,2,0,1,0,1,0,2,0,1,0],
      [0,1,0,1,0,1,0,1,0,1,0,1,0],
      [0,0,0,0,0,1,1,1,0,0,0,0,0],
      [0,1,0,0,0,1,3,1,0,0,0,1,0],
      [0,0,0,0,0,1,1,1,0,0,0,0,0],
    ]
  ];

  const DIRS = {
    up:    { x: 0,  y: -1 },
    down:  { x: 0,  y: 1  },
    left:  { x: -1, y: 0  },
    right: { x: 1,  y: 0  },
  };

  let overlay = null;
  let raf = 0;
  let running = false;

  function launchTanksGame(opts){
    const onClose = (opts && opts.onClose) || (() => {});
    const onReward = (opts && opts.onReward) || (() => {});

    if (overlay) close();

    overlay = document.createElement('div');
    overlay.id = 'tanks-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:999;background:#0e131f;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 10px calc(12px + env(safe-area-inset-bottom));font-family:Onest,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none';

    overlay.innerHTML = `
      <div style="width:100%;max-width:440px;display:flex;align-items:center;justify-content:space-between;gap:8px">
        <button id="tk-exit" style="height:40px;padding:0 14px;border-radius:10px;background:#232c40;color:#fff;font-weight:700;font-size:14px;border:0">← Выход</button>
        <div id="tk-hud" style="font-size:14px;font-weight:700;letter-spacing:.02em;font-variant-numeric:tabular-nums">Очки: 0 · Жизни: 3 · Врагов: 8</div>
      </div>
      <div style="position:relative;width:100%;max-width:420px;aspect-ratio:1/1;background:#000;border:3px solid #3d4658;border-radius:8px;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,.55)">
        <canvas id="tk-cv" width="${SIZE}" height="${SIZE}" style="width:100%;height:100%;display:block;image-rendering:pixelated"></canvas>
        <div id="tk-msg" hidden style="position:absolute;inset:0;background:rgba(10,14,22,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;text-align:center">
          <div id="tk-msg-title" style="font-family:Dela,Arial Black,sans-serif;font-size:28px;color:#ffcb2e">ПОБЕДА!</div>
          <div id="tk-msg-sub" style="font-size:15px;color:#d6e0ee"></div>
          <button id="tk-restart" style="min-height:48px;padding:10px 24px;border-radius:12px;background:#ffcb2e;color:#1b2436;font-weight:800;font-size:16px;border:0">Играть снова</button>
        </div>
      </div>
      <div style="width:100%;max-width:420px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 6px">
        <div style="display:grid;grid-template-columns:repeat(3,54px);grid-template-rows:repeat(3,54px);gap:4px">
          <div></div>
          <button class="tk-btn" data-dir="up" style="border-radius:12px;background:#263149;color:#fff;font-size:22px;font-weight:800;border:0">▲</button>
          <div></div>
          <button class="tk-btn" data-dir="left" style="border-radius:12px;background:#263149;color:#fff;font-size:22px;font-weight:800;border:0">◀</button>
          <div style="border-radius:50%;background:#182030"></div>
          <button class="tk-btn" data-dir="right" style="border-radius:12px;background:#263149;color:#fff;font-size:22px;font-weight:800;border:0">▶</button>
          <div></div>
          <button class="tk-btn" data-dir="down" style="border-radius:12px;background:#263149;color:#fff;font-size:22px;font-weight:800;border:0">▼</button>
          <div></div>
        </div>
        <button id="tk-fire" style="width:92px;height:92px;border-radius:50%;background:#ef4b32;color:#fff;font-weight:900;font-size:15px;border:4px solid #ff8f7d;box-shadow:0 8px 20px rgba(239,75,50,.45)">ОГОНЬ</button>
      </div>
    `;

    document.body.appendChild(overlay);

    const cv = overlay.querySelector('#tk-cv');
    const ctx = cv.getContext('2d');
    const hud = overlay.querySelector('#tk-hud');
    const msg = overlay.querySelector('#tk-msg');
    const msgTitle = overlay.querySelector('#tk-msg-title');
    const msgSub = overlay.querySelector('#tk-msg-sub');

    let map, player, enemies, bullets, booms;
    let score = 0, lives = 3, wave = 0, enemiesLeft = 8, spawnTimer = 0, over = false;
    const held = { up: false, down: false, left: false, right: false };

    function cloneMap(w){
      const src = LEVELS[w % LEVELS.length];
      return src.map(r => r.slice());
    }

    function resetLevel(keepScore){
      if (!keepScore){ score = 0; lives = 3; wave = 0; }
      map = cloneMap(wave);
      player = { x: 4 * TILE + 2, y: 12 * TILE + 2, w: 28, h: 28, dir: 'up', speed: 2.1, cd: 0 };
      enemies = [];
      bullets = [];
      booms = [];
      enemiesLeft = 6 + wave * 2;
      spawnTimer = 0.6;
      over = false;
      msg.hidden = true;
      updateHud();
    }

    function updateHud(){
      hud.textContent = `Очки: ${score} · Жизни: ${lives} · Врагов: ${enemiesLeft + enemies.length}`;
    }

    function rectHit(a, b){
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    function hitsWall(r){
      if (r.x < 0 || r.y < 0 || r.x + r.w > SIZE || r.y + r.h > SIZE) return true;
      const x1 = Math.floor(r.x / TILE), x2 = Math.floor((r.x + r.w - 1) / TILE);
      const y1 = Math.floor(r.y / TILE), y2 = Math.floor((r.y + r.h - 1) / TILE);
      for (let gy = y1; gy <= y2; gy++){
        for (let gx = x1; gx <= x2; gx++){
          if (map[gy] && map[gy][gx] > 0) return true;
        }
      }
      return false;
    }

    function fire(t, isPlayer){
      if (t.cd > 0) return;
      t.cd = isPlayer ? 0.35 : 1.05;
      const d = DIRS[t.dir];
      bullets.push({
        x: t.x + t.w / 2 - 3 + d.x * 16,
        y: t.y + t.h / 2 - 3 + d.y * 16,
        w: 6, h: 6,
        vx: d.x * (isPlayer ? 5.2 : 3.6),
        vy: d.y * (isPlayer ? 5.2 : 3.6),
        isPlayer
      });
    }

    function spawnEnemy(){
      if (enemiesLeft <= 0 || enemies.length >= 4) return;
      const xs = [0, 6 * TILE, 12 * TILE];
      const sx = xs[Math.floor(Math.random() * xs.length)] + 2;
      const cand = { x: sx, y: 2, w: 28, h: 28 };
      if (enemies.some(e => rectHit(cand, e)) || rectHit(cand, player)) return;
      enemies.push({ ...cand, dir: 'down', speed: 1.25 + Math.min(0.6, wave * 0.12), cd: 0.9, ai: 0.8 });
      enemiesLeft--;
      updateHud();
    }

    function boom(x, y, big){
      booms.push({ x, y, t: 0, life: big ? 0.45 : 0.25, r: big ? 22 : 11 });
    }

    function endGame(win){
      over = true;
      const reward = Math.max(win ? 40 : 10, Math.floor(score / 10));
      if (win){
        msgTitle.textContent = 'ВОЛНА ПРОЙДЕНА!';
        msgTitle.style.color = '#ffcb2e';
        msgSub.textContent = `Очки: ${score} · Награда: +${reward} винтиков`;
      } else {
        msgTitle.textContent = 'ИГРА ОКОНЧЕНА';
        msgTitle.style.color = '#ef4b32';
        msgSub.textContent = `Очки: ${score} · Награда: +${reward} винтиков`;
      }
      msg.hidden = false;
      onReward(reward, score);
    }

    function step(dt){
      if (over) return;

      // Player move
      const dir = held.up ? 'up' : held.down ? 'down' : held.left ? 'left' : held.right ? 'right' : null;
      if (dir){
        player.dir = dir;
        const d = DIRS[dir];
        const nx = { ...player, x: player.x + d.x * player.speed, y: player.y + d.y * player.speed };
        if (!hitsWall(nx) && !enemies.some(e => rectHit(nx, e))){
          player.x = nx.x; player.y = nx.y;
        }
      }
      if (player.cd > 0) player.cd -= dt;

      // Enemy spawn
      spawnTimer -= dt;
      if (spawnTimer <= 0){ spawnEnemy(); spawnTimer = 2.4; }

      // Enemy AI
      const keys = ['up', 'down', 'left', 'right'];
      for (const e of enemies){
        if (e.cd > 0) e.cd -= dt;
        e.ai -= dt;
        if (e.ai <= 0){
          e.dir = Math.random() < 0.45 ? 'down' : keys[Math.floor(Math.random() * 4)];
          e.ai = 0.6 + Math.random() * 1.1;
        }
        const d = DIRS[e.dir];
        const ne = { ...e, x: e.x + d.x * e.speed, y: e.y + d.y * e.speed };
        if (!hitsWall(ne) && !rectHit(ne, player) && !enemies.some(o => o !== e && rectHit(ne, o))){
          e.x = ne.x; e.y = ne.y;
        } else {
          e.dir = keys[Math.floor(Math.random() * 4)];
        }
        if (Math.random() < 0.025) fire(e, false);
      }

      // Bullets
      for (let i = bullets.length - 1; i >= 0; i--){
        const b = bullets[i];
        b.x += b.vx; b.y += b.vy;
        let dead = false;

        if (b.x < 0 || b.y < 0 || b.x + b.w > SIZE || b.y + b.h > SIZE){
          dead = true;
        } else {
          const gx = Math.floor((b.x + b.w / 2) / TILE);
          const gy = Math.floor((b.y + b.h / 2) / TILE);
          const cell = map[gy] && map[gy][gx];
          if (cell === 1){
            map[gy][gx] = 0; boom(gx * TILE + 16, gy * TILE + 16, false); dead = true;
          } else if (cell === 2){
            boom(b.x, b.y, false); dead = true;
          } else if (cell === 3){
            map[gy][gx] = 0; boom(gx * TILE + 16, gy * TILE + 16, true); dead = true;
            endGame(false);
          }
        }

        if (!dead && b.isPlayer){
          for (let j = enemies.length - 1; j >= 0; j--){
            if (rectHit(b, enemies[j])){
              boom(enemies[j].x + 14, enemies[j].y + 14, true);
              enemies.splice(j, 1);
              score += 100;
              updateHud();
              dead = true;
              break;
            }
          }
        } else if (!dead && !b.isPlayer){
          if (rectHit(b, player)){
            boom(player.x + 14, player.y + 14, true);
            lives--;
            updateHud();
            dead = true;
            if (lives <= 0) endGame(false);
            else { player.x = 4 * TILE + 2; player.y = 12 * TILE + 2; player.dir = 'up'; }
          }
        }

        if (dead) bullets.splice(i, 1);
      }

      // Booms
      for (let i = booms.length - 1; i >= 0; i--){
        booms[i].t += dt;
        if (booms[i].t >= booms[i].life) booms.splice(i, 1);
      }

      if (enemiesLeft === 0 && enemies.length === 0 && !over){
        wave++;
        endGame(true);
      }
    }

    function drawTank(t, body, accent){
      ctx.save();
      ctx.translate(t.x + t.w / 2, t.y + t.h / 2);
      const rot = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[t.dir];
      ctx.rotate(rot);
      // treads
      ctx.fillStyle = accent;
      ctx.fillRect(-13, -13, 6, 26);
      ctx.fillRect(7, -13, 6, 26);
      // hull
      ctx.fillStyle = body;
      ctx.fillRect(-8, -10, 16, 20);
      // turret
      ctx.fillStyle = accent;
      ctx.fillRect(-5, -5, 10, 10);
      // barrel
      ctx.fillStyle = body;
      ctx.fillRect(-2, -16, 4, 14);
      ctx.restore();
    }

    function draw(){
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, SIZE, SIZE);

      for (let gy = 0; gy < GRID; gy++){
        for (let gx = 0; gx < GRID; gx++){
          const c = map[gy][gx];
          const x = gx * TILE, y = gy * TILE;
          if (c === 1){
            ctx.fillStyle = '#c85a27';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#7a2f11';
            ctx.fillRect(x, y + 15, TILE, 2);
            ctx.fillRect(x + 15, y, 2, 16);
            ctx.fillRect(x + 7, y + 16, 2, 16);
            ctx.fillRect(x + 23, y + 16, 2, 16);
          } else if (c === 2){
            ctx.fillStyle = '#aeb6c2';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#6c7584';
            ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
            ctx.fillStyle = '#dbe2ec';
            ctx.fillRect(x + 8, y + 8, TILE - 16, TILE - 16);
          } else if (c === 3){
            ctx.fillStyle = '#2b3446';
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.fillStyle = '#ffcb2e';
            ctx.beginPath();
            ctx.moveTo(x + 16, y + 5);
            ctx.lineTo(x + 27, y + 14);
            ctx.lineTo(x + 22, y + 27);
            ctx.lineTo(x + 10, y + 27);
            ctx.lineTo(x + 5, y + 14);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      drawTank(player, '#ffcb2e', '#b98900');
      for (const e of enemies) drawTank(e, '#ef4b32', '#9e2614');

      ctx.fillStyle = '#fff';
      for (const b of bullets) ctx.fillRect(b.x, b.y, b.w, b.h);

      for (const bm of booms){
        const k = 1 - bm.t / bm.life;
        ctx.fillStyle = `rgba(255, ${Math.floor(140 + k * 100)}, 40, ${k})`;
        ctx.beginPath();
        ctx.arc(bm.x, bm.y, bm.r * (1.2 - k * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    let last = performance.now();
    function loop(now){
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    }

    // Touch controls
    overlay.querySelectorAll('.tk-btn').forEach(btn => {
      const d = btn.dataset.dir;
      const on = e => { e.preventDefault(); held[d] = true; btn.style.background = '#3d4f75'; };
      const off = e => { e.preventDefault(); held[d] = false; btn.style.background = '#263149'; };
      btn.addEventListener('pointerdown', on);
      btn.addEventListener('pointerup', off);
      btn.addEventListener('pointercancel', off);
      btn.addEventListener('pointerleave', off);
    });

    const fireBtn = overlay.querySelector('#tk-fire');
    fireBtn.addEventListener('pointerdown', e => { e.preventDefault(); fire(player, true); });

    const onKeyDown = e => {
      if (e.key === 'ArrowUp' || e.key === 'w') held.up = true;
      if (e.key === 'ArrowDown' || e.key === 's') held.down = true;
      if (e.key === 'ArrowLeft' || e.key === 'a') held.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') held.right = true;
      if (e.key === ' ') { e.preventDefault(); fire(player, true); }
    };
    const onKeyUp = e => {
      if (e.key === 'ArrowUp' || e.key === 'w') held.up = false;
      if (e.key === 'ArrowDown' || e.key === 's') held.down = false;
      if (e.key === 'ArrowLeft' || e.key === 'a') held.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') held.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    function close(){
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      overlay = null;
      onClose();
    }

    overlay.querySelector('#tk-exit').onclick = close;
    overlay.querySelector('#tk-restart').onclick = () => resetLevel(msgTitle.textContent.includes('ВОЛНА'));

    resetLevel(false);
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  window.launchTanksGame = launchTanksGame;
})();
