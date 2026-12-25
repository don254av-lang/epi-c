/* Танчики 3D Edition (2.5D Extruded Arcade) — мини-игра для «Эпицентр цифровой техники» */
(function(){
  const GRID = 13;
  const TILE = 32;
  const DEPTH = 13; // высота 3D-стен
  const SIZE = GRID * TILE; // 416x416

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
    up:    { x: 0,  y: -1, rot: 0 },
    right: { x: 1,  y: 0,  rot: Math.PI / 2 },
    down:  { x: 0,  y: 1,  rot: Math.PI },
    left:  { x: -1, y: 0,  rot: -Math.PI / 2 },
  };

  let overlay = null;
  let raf = 0;
  let running = false;

  function vib(ms){
    try {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
      else if (navigator.vibrate) navigator.vibrate(ms || 12);
    } catch {}
  }

  function launchTanksGame(opts){
    const onClose = (opts && opts.onClose) || (() => {});
    const onReward = (opts && opts.onReward) || (() => {});

    if (overlay) close();

    overlay = document.createElement('div');
    overlay.id = 'tanks-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:999;background:radial-gradient(circle at 50% -10%,#253452 0%,#0b101b 65%,#06090f 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 10px calc(14px + env(safe-area-inset-bottom));font-family:Onest,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none';

    overlay.innerHTML = `
      <div style="width:100%;max-width:440px;display:flex;align-items:center;justify-content:space-between;gap:8px">
        <button id="tk-exit" style="height:40px;padding:0 14px;border-radius:12px;background:rgba(255,255,255,.1);color:#fff;font-weight:700;font-size:14px;border:1px solid rgba(255,255,255,.14)">← Выход</button>
        <div style="display:flex;gap:6px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums">
          <span style="background:rgba(255,255,255,.09);padding:6px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.08)">⭐ <span id="tk-score">0</span></span>
          <span style="background:rgba(255,255,255,.09);padding:6px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.08)">❤️ <span id="tk-lives">3</span></span>
          <span style="background:rgba(255,255,255,.09);padding:6px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.08)">🎯 <span id="tk-enemies">6</span></span>
        </div>
      </div>

      <div style="position:relative;width:100%;max-width:420px;aspect-ratio:1/1;background:#121826;border:2px solid #3c4d70;border-radius:16px;overflow:hidden;box-shadow:0 22px 54px rgba(0,0,0,.72),inset 0 0 0 1px rgba(255,255,255,.08)">
        <canvas id="tk-cv" width="${SIZE}" height="${SIZE}" style="width:100%;height:100%;display:block"></canvas>
        <div id="tk-msg" hidden style="position:absolute;inset:0;background:rgba(6,10,18,.86);backdrop-filter:blur(7px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:22px;text-align:center">
          <div id="tk-msg-title" style="font-family:Dela,Arial Black,sans-serif;font-size:28px;color:#ffcb2e">ВОЛНА ПРОЙДЕНА!</div>
          <div id="tk-msg-sub" style="font-size:15px;color:#d6e0ee;line-height:1.45;white-space:pre-line"></div>
          <button id="tk-restart" style="min-height:50px;padding:12px 26px;border-radius:14px;background:linear-gradient(180deg,#ffe066,#f2b705);color:#1b2436;font-weight:800;font-size:16px;border:0;box-shadow:0 8px 24px rgba(255,203,46,.38)">Играть дальше</button>
        </div>
      </div>

      <div style="width:100%;max-width:420px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 8px">
        <div id="tk-dpad" style="position:relative;width:168px;height:168px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.1),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 4px 12px rgba(0,0,0,.4);display:grid;place-items:center;touch-action:none">
          <div data-ind="up"    style="position:absolute;top:10px;left:50%;transform:translateX(-50%);width:48px;height:48px;border-radius:14px;background:#1e2940;display:grid;place-items:center;font-size:18px;color:#cfd9ec;box-shadow:0 3px 0 #101726;transition:background .07s,transform .07s">▲</div>
          <div data-ind="down"  style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);width:48px;height:48px;border-radius:14px;background:#1e2940;display:grid;place-items:center;font-size:18px;color:#cfd9ec;box-shadow:0 3px 0 #101726;transition:background .07s,transform .07s">▼</div>
          <div data-ind="left"  style="position:absolute;left:10px;top:50%;transform:translateY(-50%);width:48px;height:48px;border-radius:14px;background:#1e2940;display:grid;place-items:center;font-size:18px;color:#cfd9ec;box-shadow:0 3px 0 #101726;transition:background .07s,transform .07s">◀</div>
          <div data-ind="right" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);width:48px;height:48px;border-radius:14px;background:#1e2940;display:grid;place-items:center;font-size:18px;color:#cfd9ec;box-shadow:0 3px 0 #101726;transition:background .07s,transform .07s">▶</div>
          <div style="width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.1)"></div>
        </div>
        <button id="tk-fire" style="width:106px;height:106px;border-radius:50%;background:radial-gradient(circle at 32% 28%,#ff9a85,#ef4b32 52%,#9e1f0e 100%);color:#fff;font-weight:900;font-size:15px;letter-spacing:.05em;border:3px solid rgba(255,210,200,.55);box-shadow:0 8px 0 #6e1408,0 16px 32px rgba(239,75,50,.48);transition:transform .06s,box-shadow .06s">ОГОНЬ</button>
      </div>
    `;

    document.body.appendChild(overlay);

    const cv = overlay.querySelector('#tk-cv');
    const ctx = cv.getContext('2d');
    const scoreEl = overlay.querySelector('#tk-score');
    const livesEl = overlay.querySelector('#tk-lives');
    const enemiesEl = overlay.querySelector('#tk-enemies');
    const msg = overlay.querySelector('#tk-msg');
    const msgTitle = overlay.querySelector('#tk-msg-title');
    const msgSub = overlay.querySelector('#tk-msg-sub');
    const dpad = overlay.querySelector('#tk-dpad');
    const fireBtn = overlay.querySelector('#tk-fire');

    let map, player, enemies, bullets, particles, popups;
    let score = 0, lives = 3, wave = 0, enemiesLeft = 6, spawnTimer = 0, over = false;
    let shake = 0, clock = 0;
    let activeDir = null;
    let firingHeld = false;
    const keysHeld = { up: false, down: false, left: false, right: false };

    function cloneMap(w){ return LEVELS[w % LEVELS.length].map(r => r.slice()); }

    function resetLevel(keepScore){
      if (!keepScore){ score = 0; lives = 3; wave = 0; }
      map = cloneMap(wave);
      player = { x: 4 * TILE + 2, y: 12 * TILE + 2, w: 28, h: 28, dir: 'up', speed: 2.25, cd: 0, tread: 0, recoil: 0, flash: 0 };
      enemies = []; bullets = []; particles = []; popups = [];
      enemiesLeft = 6 + wave * 2;
      spawnTimer = 0.7;
      over = false;
      msg.hidden = true;
      updateHud();
    }

    function updateHud(){
      scoreEl.textContent = score;
      livesEl.textContent = lives;
      enemiesEl.textContent = enemiesLeft + enemies.length;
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
      t.cd = isPlayer ? 0.30 : 1.65;
      t.recoil = 5;
      t.flash = 0.09;
      const d = DIRS[t.dir];
      bullets.push({
        x: t.x + t.w / 2 - 3 + d.x * 17,
        y: t.y + t.h / 2 - 3 + d.y * 17,
        w: 6, h: 6,
        vx: d.x * (isPlayer ? 5.8 : 2.9),
        vy: d.y * (isPlayer ? 5.8 : 2.9),
        trail: [],
        isPlayer
      });
      if (isPlayer) vib(8);
    }

    function spawnEnemy(){
      if (enemiesLeft <= 0 || enemies.length >= 4) return;
      const xs = [0, 6 * TILE, 12 * TILE];
      const sx = xs[Math.floor(Math.random() * xs.length)] + 2;
      const cand = { x: sx, y: 2, w: 28, h: 28 };
      if (enemies.some(e => rectHit(cand, e)) || rectHit(cand, player)) return;
      enemies.push({
        ...cand,
        dir: 'down',
        speed: 0.72 + Math.min(0.45, wave * 0.06),
        cd: 1.5, ai: 1.1, tread: 0, recoil: 0, flash: 0
      });
      enemiesLeft--;
      updateHud();
    }

    function spawnExplosion(x, y, big){
      if (big) shake = Math.max(shake, 7);
      const count = big ? 20 : 8;
      for (let i = 0; i < count; i++){
        const ang = Math.random() * Math.PI * 2;
        const spd = (big ? 1.1 : 0.7) + Math.random() * (big ? 2.9 : 1.6);
        const smoke = big && i > count - 6;
        particles.push({
          x, y: y - 4,
          vx: Math.cos(ang) * spd * (smoke ? 0.45 : 1),
          vy: Math.sin(ang) * spd * (smoke ? 0.45 : 1) - (smoke ? 0.8 : 0),
          t: 0,
          life: (smoke ? 0.75 : (big ? 0.38 : 0.22)) + Math.random() * 0.2,
          r: (smoke ? 8 : (big ? 4 : 2.5)) + Math.random() * 3,
          color: smoke ? '#3a4252' : (i % 3 === 0 ? '#fff6d1' : (i % 2 === 0 ? '#ffab2e' : '#ef4b32'))
        });
      }
      if (big){
        particles.push({ x, y: y - 4, vx: 0, vy: 0, t: 0, life: 0.36, r: 6, ring: true, color: '#ffcb2e' });
      }
    }

    function addPopup(x, y, text, color){
      popups.push({ x, y: y - 14, text, color: color || '#ffcb2e', t: 0, life: 0.8 });
    }

    function endGame(win){
      over = true;
      const reward = Math.max(win ? 40 : 10, Math.floor(score / 10));
      msgTitle.textContent = win ? 'ВОЛНА ПРОЙДЕНА!' : 'ИГРА ОКОНЧЕНА';
      msgTitle.style.color = win ? '#ffcb2e' : '#ef4b32';
      msgSub.textContent = `Очки: ${score}\nНаграда: +${reward} винтиков`;
      msg.hidden = false;
      onReward(reward, score);
    }

    function currentDir(){
      return activeDir || (keysHeld.up ? 'up' : keysHeld.down ? 'down' : keysHeld.left ? 'left' : keysHeld.right ? 'right' : null);
    }

    function step(dt){
      clock += dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 28);
      if (over) return;

      const dir = currentDir();
      if (dir){
        player.dir = dir;
        const d = DIRS[dir];
        const nx = { ...player, x: player.x + d.x * player.speed, y: player.y + d.y * player.speed };
        if (!hitsWall(nx) && !enemies.some(e => rectHit(nx, e))){
          player.x = nx.x; player.y = nx.y;
          player.tread += dt * 16;
        }
      }
      if (player.cd > 0) player.cd -= dt;
      if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 22);
      if (player.flash > 0) player.flash = Math.max(0, player.flash - dt);
      if (firingHeld) fire(player, true);

      spawnTimer -= dt;
      if (spawnTimer <= 0){ spawnEnemy(); spawnTimer = 3.0; }

      const allDirs = ['up', 'down', 'left', 'right'];
      for (const e of enemies){
        if (e.cd > 0) e.cd -= dt;
        if (e.recoil > 0) e.recoil = Math.max(0, e.recoil - dt * 18);
        if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);
        e.ai -= dt;
        if (e.ai <= 0){
          e.dir = Math.random() < 0.45 ? 'down' : allDirs[Math.floor(Math.random() * 4)];
          e.ai = 1.1 + Math.random() * 1.4;
        }
        const d = DIRS[e.dir];
        const ne = { ...e, x: e.x + d.x * e.speed, y: e.y + d.y * e.speed };
        if (!hitsWall(ne) && !rectHit(ne, player) && !enemies.some(o => o !== e && rectHit(ne, o))){
          e.x = ne.x; e.y = ne.y;
          e.tread += dt * 10;
        } else {
          e.dir = allDirs[Math.floor(Math.random() * 4)];
        }
        if (Math.random() < 0.011) fire(e, false);
      }

      for (let i = bullets.length - 1; i >= 0; i--){
        const b = bullets[i];
        b.trail.push({ x: b.x + 3, y: b.y + 3 });
        if (b.trail.length > 5) b.trail.shift();
        b.x += b.vx; b.y += b.vy;
        let dead = false;

        if (b.x < 0 || b.y < 0 || b.x + b.w > SIZE || b.y + b.h > SIZE){
          dead = true;
        } else {
          const gx = Math.floor((b.x + b.w / 2) / TILE);
          const gy = Math.floor((b.y + b.h / 2) / TILE);
          const cell = map[gy] && map[gy][gx];
          if (cell === 1){
            map[gy][gx] = 0; spawnExplosion(gx * TILE + 16, gy * TILE + 16, false); dead = true;
          } else if (cell === 2){
            spawnExplosion(b.x, b.y, false); dead = true;
          } else if (cell === 3){
            map[gy][gx] = 0; spawnExplosion(gx * TILE + 16, gy * TILE + 16, true); dead = true;
            endGame(false);
          }
        }

        if (!dead && b.isPlayer){
          for (let j = enemies.length - 1; j >= 0; j--){
            if (rectHit(b, enemies[j])){
              const ex = enemies[j].x + 14, ey = enemies[j].y + 14;
              spawnExplosion(ex, ey, true);
              addPopup(ex, ey, '+100', '#ffcb2e');
              enemies.splice(j, 1);
              score += 100;
              updateHud();
              vib(16);
              dead = true;
              break;
            }
          }
        } else if (!dead && !b.isPlayer){
          if (rectHit(b, player)){
            spawnExplosion(player.x + 14, player.y + 14, true);
            lives--;
            updateHud();
            vib(25);
            dead = true;
            if (lives <= 0) endGame(false);
            else { player.x = 4 * TILE + 2; player.y = 12 * TILE + 2; player.dir = 'up'; }
          }
        }

        if (dead) bullets.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i--){
        const p = particles[i];
        p.t += dt;
        if (!p.ring){ p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.94; }
        if (p.t >= p.life) particles.splice(i, 1);
      }

      for (let i = popups.length - 1; i >= 0; i--){
        popups[i].t += dt;
        popups[i].y -= dt * 28;
        if (popups[i].t >= popups[i].life) popups.splice(i, 1);
      }

      if (enemiesLeft === 0 && enemies.length === 0 && !over){
        wave++;
        endGame(true);
      }
    }

    /* ───── 2.5D / 3D ОТРИСОВКА ───── */
    function drawBrick3D(x, y){
      // Ground cast shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(x + 4, y + 6, TILE, TILE);

      // Front vertical wall face
      ctx.fillStyle = '#73290e';
      ctx.fillRect(x, y + TILE - DEPTH, TILE, DEPTH);
      ctx.fillStyle = '#993a17';
      ctx.fillRect(x + 1, y + TILE - DEPTH + 2, 14, 4);
      ctx.fillRect(x + 17, y + TILE - DEPTH + 2, 14, 4);
      ctx.fillRect(x + 8, y + TILE - DEPTH + 8, 16, 4);

      // Top face (extruded upward)
      const ty = y - DEPTH;
      ctx.fillStyle = '#a6401a';
      ctx.fillRect(x, ty, TILE, TILE);
      for (let r = 0; r < 4; r++){
        const sh = (r % 2) * 8;
        for (let c = -1; c < 3; c++){
          const bx = x + c * 16 + sh;
          const by = ty + r * 8;
          const rx = Math.max(x, bx + 1);
          const rw = Math.min(x + TILE, bx + 15) - rx;
          if (rw <= 0) continue;
          ctx.fillStyle = (r + c) % 2 ? '#e06c38' : '#cc5a27';
          ctx.fillRect(rx, by + 1, rw, 6);
          ctx.fillStyle = 'rgba(255,225,190,0.28)';
          ctx.fillRect(rx, by + 1, rw, 1.5);
        }
      }
      // Top bevel highlight
      ctx.fillStyle = 'rgba(255,240,220,0.22)';
      ctx.fillRect(x, ty, TILE, 2);
    }

    function drawSteel3D(x, y){
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(x + 5, y + 7, TILE, TILE);

      // Front metallic face
      const fg = ctx.createLinearGradient(x, y + TILE - DEPTH, x, y + TILE);
      fg.addColorStop(0, '#6a768d');
      fg.addColorStop(1, '#394152');
      ctx.fillStyle = fg;
      ctx.fillRect(x, y + TILE - DEPTH, TILE, DEPTH);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x + 2, y + TILE - DEPTH + 2, TILE - 4, 2);

      // Top steel plate
      const ty = y - DEPTH;
      const tg = ctx.createLinearGradient(x, ty, x + TILE, ty + TILE);
      tg.addColorStop(0, '#e3ebf7');
      tg.addColorStop(0.5, '#9aa8bf');
      tg.addColorStop(1, '#647189');
      ctx.fillStyle = tg;
      ctx.fillRect(x, ty, TILE, TILE);

      ctx.fillStyle = '#b4c0d4';
      ctx.fillRect(x + 5, ty + 5, TILE - 10, TILE - 10);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 5.5, ty + 5.5, TILE - 11, TILE - 11);

      // Rivets
      ctx.fillStyle = '#3b4457';
      for (const [rx, ry] of [[4,4],[28,4],[4,28],[28,28]]){
        ctx.beginPath(); ctx.arc(x + rx, ty + ry, 1.6, 0, Math.PI * 2); ctx.fill();
      }
    }

    function drawEagle3D(x, y){
      // Glowing shield pulse
      const pulse = 0.5 + 0.5 * Math.sin(clock * 4);
      ctx.fillStyle = `rgba(255,203,46,${0.12 + pulse * 0.12})`;
      ctx.beginPath(); ctx.arc(x + 16, y + 12, 18 + pulse * 3, 0, Math.PI * 2); ctx.fill();

      // Pedestal front
      ctx.fillStyle = '#242f46';
      ctx.fillRect(x + 2, y + TILE - 8, TILE - 4, 8);
      // Pedestal top
      ctx.fillStyle = '#344466';
      ctx.fillRect(x + 2, y - 6, TILE - 4, TILE - 2);
      ctx.strokeStyle = '#ffcb2e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 3, y - 5, TILE - 6, TILE - 4);

      // Golden emblem
      ctx.fillStyle = '#ffdb4d';
      ctx.beginPath();
      ctx.moveTo(x + 16, y - 2);
      ctx.lineTo(x + 26, y + 6);
      ctx.lineTo(x + 22, y + 19);
      ctx.lineTo(x + 10, y + 19);
      ctx.lineTo(x + 6, y + 6);
      ctx.closePath();
      ctx.fill();
    }

    function drawTank3D(t, isPlayer){
      const cx = t.x + t.w / 2;
      const cy = t.y + t.h / 2;
      const rot = DIRS[t.dir].rot;

      // Ground cast shadow
      ctx.save();
      ctx.translate(cx + 4, cy + 6);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.beginPath(); ctx.roundRect(-13, -13, 26, 26, 4); ctx.fill();
      ctx.restore();

      // Layered chassis (bottom -> mid -> top) for 3D extrusion
      const off = Math.floor(t.tread) % 4;
      for (let layer = 0; layer < 4; layer++){
        const ly = cy - layer * 2.4;
        ctx.save();
        ctx.translate(cx, ly);
        ctx.rotate(rot);

        if (layer === 0 || layer === 1){
          // Treads
          ctx.fillStyle = layer === 0 ? '#111622' : '#252e42';
          ctx.fillRect(-13, -13, 6, 26);
          ctx.fillRect(7, -13, 6, 26);
          if (layer === 1){
            ctx.fillStyle = '#526180';
            for (let y = -12 + off; y < 12; y += 5){
              ctx.fillRect(-13, y, 6, 2);
              ctx.fillRect(7, y, 6, 2);
            }
          }
        }

        // Hull
        if (isPlayer){
          ctx.fillStyle = ['#8a6200','#b88500','#e6af00','#ffe066'][layer];
        } else {
          ctx.fillStyle = ['#591208','#8c2212','#c93822','#ff6e57'][layer];
        }
        ctx.beginPath();
        ctx.roundRect(-8.5, -10.5, 17, 21, 3.5);
        ctx.fill();

        ctx.restore();
      }

      // Elevated Turret & Cannon
      ctx.save();
      ctx.translate(cx, cy - 10);
      ctx.rotate(rot);

      const rec = t.recoil || 0;
      // Barrel shadow + tube
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-2, -16 + rec + 2, 4, 14);
      ctx.fillStyle = isPlayer ? '#f0bc14' : '#d64129';
      ctx.fillRect(-2.4, -18 + rec, 4.8, 15);
      // Highlight along barrel
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(-1.2, -18 + rec, 1.4, 14);
      // Muzzle brake
      ctx.fillStyle = '#222b3d';
      ctx.fillRect(-3.4, -20 + rec, 6.8, 3);

      // Muzzle flash
      if (t.flash > 0){
        ctx.fillStyle = '#fff5c2';
        ctx.beginPath(); ctx.arc(0, -23 + rec, 6.5, 0, Math.PI * 2); ctx.fill();
      }

      // 3D turret dome
      const dg = ctx.createRadialGradient(-2, -2, 1, 0, 0, 7.5);
      if (isPlayer){ dg.addColorStop(0, '#fff2b0'); dg.addColorStop(0.55, '#e8b300'); dg.addColorStop(1, '#7d5900'); }
      else { dg.addColorStop(0, '#ffb0a3'); dg.addColorStop(0.55, '#e0422b'); dg.addColorStop(1, '#631409'); }
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();

      // Hatch highlight
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(-2, -2, 2.2, 0, Math.PI * 2); ctx.fill();

      ctx.restore();
    }

    function draw(){
      ctx.save();
      if (shake > 0){
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // 3D Concrete Arena Floor
      const bg = ctx.createLinearGradient(0, 0, 0, SIZE);
      bg.addColorStop(0, '#182236');
      bg.addColorStop(1, '#0e1421');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, SIZE, SIZE);

      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++){
        ctx.beginPath(); ctx.moveTo(i * TILE, 0); ctx.lineTo(i * TILE, SIZE); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * TILE); ctx.lineTo(SIZE, i * TILE); ctx.stroke();
      }

      // Collect drawables sorted back-to-front by Y (painter's algorithm!)
      const items = [];
      for (let gy = 0; gy < GRID; gy++){
        for (let gx = 0; gx < GRID; gx++){
          const c = map[gy][gx];
          if (c > 0) items.push({ y: (gy + 1) * TILE, type: c, x: gx * TILE, py: gy * TILE });
        }
      }
      items.push({ y: player.y + player.h, type: 'player', obj: player });
      for (const e of enemies) items.push({ y: e.y + e.h, type: 'enemy', obj: e });
      items.sort((a, b) => a.y - b.y);

      for (const it of items){
        if (it.type === 1) drawBrick3D(it.x, it.py);
        else if (it.type === 2) drawSteel3D(it.x, it.py);
        else if (it.type === 3) drawEagle3D(it.x, it.py);
        else if (it.type === 'player') drawTank3D(it.obj, true);
        else if (it.type === 'enemy') drawTank3D(it.obj, false);
      }

      // Glowing tracer shells with trails
      for (const b of bullets){
        if (b.trail.length > 1){
          ctx.strokeStyle = b.isPlayer ? 'rgba(255,220,100,0.45)' : 'rgba(255,110,90,0.45)';
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(b.trail[0].x, b.trail[0].y - 8);
          for (let i = 1; i < b.trail.length; i++) ctx.lineTo(b.trail[i].x, b.trail[i].y - 8);
          ctx.stroke();
        }
        ctx.fillStyle = b.isPlayer ? '#ffe57f' : '#ff7b66';
        ctx.beginPath(); ctx.arc(b.x + 3, b.y - 5, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(b.x + 3, b.y - 5, 2.1, 0, Math.PI * 2); ctx.fill();
      }

      // 3D particles & shockwaves
      for (const p of particles){
        const k = 1 - p.t / p.life;
        ctx.globalAlpha = Math.max(0, k);
        if (p.ring){
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3.5 * k;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r + (1 - k) * 28, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * k + 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Floating score popups
      ctx.font = 'bold 15px Onest, sans-serif';
      ctx.textAlign = 'center';
      for (const pop of popups){
        ctx.globalAlpha = Math.max(0, 1 - pop.t / pop.life);
        ctx.fillStyle = '#000';
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      // Subtle ambient vignette for cinematic depth
      const vig = ctx.createRadialGradient(SIZE/2, SIZE/2, SIZE*0.32, SIZE/2, SIZE/2, SIZE*0.72);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, SIZE, SIZE);

      ctx.restore();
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

    function highlightPad(dir){
      dpad.querySelectorAll('[data-ind]').forEach(el => {
        const on = el.dataset.ind === dir;
        el.style.background = on ? '#ffcb2e' : '#1e2940';
        el.style.color = on ? '#1b2436' : '#cfd9ec';
        el.style.transform = el.dataset.ind === 'up' || el.dataset.ind === 'down'
          ? `translateX(-50%) scale(${on ? 1.08 : 1})`
          : `translateY(-50%) scale(${on ? 1.08 : 1})`;
      });
    }

    function pickDir(e){
      const r = dpad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < 14) return null;
      return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    }
    let padPointer = null;
    dpad.addEventListener('pointerdown', e => {
      e.preventDefault(); padPointer = e.pointerId;
      try { dpad.setPointerCapture(e.pointerId); } catch {}
      activeDir = pickDir(e); highlightPad(activeDir);
    });
    dpad.addEventListener('pointermove', e => {
      if (padPointer !== e.pointerId) return;
      activeDir = pickDir(e); highlightPad(activeDir);
    });
    const endPad = e => {
      if (padPointer !== e.pointerId) return;
      padPointer = null; activeDir = null; highlightPad(null);
    };
    dpad.addEventListener('pointerup', endPad);
    dpad.addEventListener('pointercancel', endPad);

    fireBtn.addEventListener('pointerdown', e => {
      e.preventDefault(); firingHeld = true;
      fireBtn.style.transform = 'translateY(4px) scale(0.95)';
      fireBtn.style.boxShadow = '0 4px 0 #6e1408,0 10px 20px rgba(239,75,50,.45)';
      fire(player, true);
    });
    const endFire = () => {
      firingHeld = false;
      fireBtn.style.transform = 'translateY(0) scale(1)';
      fireBtn.style.boxShadow = '0 8px 0 #6e1408,0 16px 32px rgba(239,75,50,.48)';
    };
    fireBtn.addEventListener('pointerup', endFire);
    fireBtn.addEventListener('pointercancel', endFire);
    fireBtn.addEventListener('pointerleave', endFire);

    const onKeyDown = e => {
      if (e.key === 'ArrowUp' || e.key === 'w') keysHeld.up = true;
      if (e.key === 'ArrowDown' || e.key === 's') keysHeld.down = true;
      if (e.key === 'ArrowLeft' || e.key === 'a') keysHeld.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') keysHeld.right = true;
      if (e.key === ' ') { e.preventDefault(); firingHeld = true; fire(player, true); }
    };
    const onKeyUp = e => {
      if (e.key === 'ArrowUp' || e.key === 'w') keysHeld.up = false;
      if (e.key === 'ArrowDown' || e.key === 's') keysHeld.down = false;
      if (e.key === 'ArrowLeft' || e.key === 'a') keysHeld.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') keysHeld.right = false;
      if (e.key === ' ') firingHeld = false;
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
