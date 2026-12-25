/* Танчики (Modern Arcade Edition) — мини-игра для «Эпицентр цифровой техники» */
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
    overlay.style.cssText = 'position:fixed;inset:0;z-index:999;background:radial-gradient(circle at top,#1a2438 0%,#0b101b 70%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 10px calc(14px + env(safe-area-inset-bottom));font-family:Onest,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none';

    overlay.innerHTML = `
      <div style="width:100%;max-width:440px;display:flex;align-items:center;justify-content:space-between;gap:8px">
        <button id="tk-exit" style="height:40px;padding:0 14px;border-radius:12px;background:rgba(255,255,255,.1);color:#fff;font-weight:700;font-size:14px;border:1px solid rgba(255,255,255,.12)">← Выход</button>
        <div id="tk-hud" style="display:flex;gap:8px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums">
          <span style="background:rgba(255,255,255,.08);padding:6px 10px;border-radius:10px">⭐ <span id="tk-score">0</span></span>
          <span style="background:rgba(255,255,255,.08);padding:6px 10px;border-radius:10px">❤️ <span id="tk-lives">3</span></span>
          <span style="background:rgba(255,255,255,.08);padding:6px 10px;border-radius:10px">🎯 <span id="tk-enemies">6</span></span>
        </div>
      </div>

      <div style="position:relative;width:100%;max-width:420px;aspect-ratio:1/1;background:#0d1320;border:2px solid #2e3c59;border-radius:14px;overflow:hidden;box-shadow:0 18px 44px rgba(0,0,0,.65),inset 0 0 0 1px rgba(255,255,255,.06)">
        <canvas id="tk-cv" width="${SIZE}" height="${SIZE}" style="width:100%;height:100%;display:block"></canvas>
        <div id="tk-msg" hidden style="position:absolute;inset:0;background:rgba(8,12,20,.86);backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:22px;text-align:center">
          <div id="tk-msg-title" style="font-family:Dela,Arial Black,sans-serif;font-size:28px;color:#ffcb2e">ВОЛНА ПРОЙДЕНА!</div>
          <div id="tk-msg-sub" style="font-size:15px;color:#d6e0ee;line-height:1.4"></div>
          <button id="tk-restart" style="min-height:50px;padding:12px 26px;border-radius:14px;background:linear-gradient(180deg,#ffdb58,#f2b705);color:#1b2436;font-weight:800;font-size:16px;border:0;box-shadow:0 8px 20px rgba(255,203,46,.35)">Играть дальше</button>
        </div>
      </div>

      <div style="width:100%;max-width:420px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 8px">
        <div id="tk-dpad" style="position:relative;width:168px;height:168px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.08),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.12);display:grid;place-items:center;touch-action:none">
          <div data-ind="up"    style="position:absolute;top:10px;left:50%;transform:translateX(-50%);width:48px;height:48px;border-radius:14px;background:#1e2940;display:grid;place-items:center;font-size:18px;color:#cfd9ec;transition:background .08s,transform .08s">▲</div>
          <div data-ind="down"  style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);width:48px;height:48px;border-radius:14px;background:#1e2940;display:grid;place-items:center;font-size:18px;color:#cfd9ec;transition:background .08s,transform .08s">▼</div>
          <div data-ind="left"  style="position:absolute;left:10px;top:50%;transform:translateY(-50%);width:48px;height:48px;border-radius:14px;background:#1e2940;display:grid;place-items:center;font-size:18px;color:#cfd9ec;transition:background .08s,transform .08s">◀</div>
          <div data-ind="right" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);width:48px;height:48px;border-radius:14px;background:#1e2940;display:grid;place-items:center;font-size:18px;color:#cfd9ec;transition:background .08s,transform .08s">▶</div>
          <div style="width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.08)"></div>
        </div>
        <button id="tk-fire" style="width:104px;height:104px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#ff8a75,#ef4b32 55%,#b82a16 100%);color:#fff;font-weight:900;font-size:15px;letter-spacing:.04em;border:3px solid rgba(255,200,190,.5);box-shadow:0 10px 26px rgba(239,75,50,.48);transition:transform .07s">ОГОНЬ</button>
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
    let shake = 0;
    let activeDir = null;
    let firingHeld = false;
    const keysHeld = { up: false, down: false, left: false, right: false };

    function cloneMap(w){
      return LEVELS[w % LEVELS.length].map(r => r.slice());
    }

    function resetLevel(keepScore){
      if (!keepScore){ score = 0; lives = 3; wave = 0; }
      map = cloneMap(wave);
      player = { x: 4 * TILE + 2, y: 12 * TILE + 2, w: 28, h: 28, dir: 'up', speed: 2.25, cd: 0, tread: 0, recoil: 0, flash: 0 };
      enemies = [];
      bullets = [];
      particles = [];
      popups = [];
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
      t.cd = isPlayer ? 0.30 : 1.55;
      t.recoil = 4;
      t.flash = 0.08;
      const d = DIRS[t.dir];
      bullets.push({
        x: t.x + t.w / 2 - 3 + d.x * 16,
        y: t.y + t.h / 2 - 3 + d.y * 16,
        w: 6, h: 6,
        vx: d.x * (isPlayer ? 5.6 : 3.0),
        vy: d.y * (isPlayer ? 5.6 : 3.0),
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
        // Пониженная, комфортная скорость противников
        speed: 0.72 + Math.min(0.45, wave * 0.06),
        cd: 1.4,
        ai: 1.0,
        tread: 0,
        recoil: 0,
        flash: 0
      });
      enemiesLeft--;
      updateHud();
    }

    function spawnExplosion(x, y, big){
      if (big) shake = Math.max(shake, 6);
      const count = big ? 18 : 7;
      for (let i = 0; i < count; i++){
        const ang = Math.random() * Math.PI * 2;
        const spd = (big ? 1.2 : 0.7) + Math.random() * (big ? 2.8 : 1.6);
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          t: 0,
          life: (big ? 0.35 : 0.2) + Math.random() * 0.22,
          r: (big ? 4 : 2.5) + Math.random() * (big ? 4 : 2),
          color: i % 3 === 0 ? '#fff5cc' : (i % 2 === 0 ? '#ffae2b' : '#ef4b32')
        });
      }
      if (big){
        particles.push({ x, y, vx: 0, vy: 0, t: 0, life: 0.32, r: 8, ring: true, color: '#ffcb2e' });
      }
    }

    function addPopup(x, y, text, color){
      popups.push({ x, y, text, color: color || '#ffcb2e', t: 0, life: 0.75 });
    }

    function endGame(win){
      over = true;
      const reward = Math.max(win ? 40 : 10, Math.floor(score / 10));
      if (win){
        msgTitle.textContent = 'ВОЛНА ПРОЙДЕНА!';
        msgTitle.style.color = '#ffcb2e';
        msgSub.textContent = `Очки: ${score}\nНаграда: +${reward} винтиков`;
      } else {
        msgTitle.textContent = 'ИГРА ОКОНЧЕНА';
        msgTitle.style.color = '#ef4b32';
        msgSub.textContent = `Очки: ${score}\nНаграда: +${reward} винтиков`;
      }
      msg.hidden = false;
      onReward(reward, score);
    }

    function currentDir(){
      return activeDir || (keysHeld.up ? 'up' : keysHeld.down ? 'down' : keysHeld.left ? 'left' : keysHeld.right ? 'right' : null);
    }

    function step(dt){
      if (shake > 0) shake = Math.max(0, shake - dt * 28);
      if (over) return;

      // Player move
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
      if (player.recoil > 0) player.recoil = Math.max(0, player.recoil - dt * 20);
      if (player.flash > 0) player.flash = Math.max(0, player.flash - dt);

      if (firingHeld) fire(player, true);

      // Enemy spawn
      spawnTimer -= dt;
      if (spawnTimer <= 0){ spawnEnemy(); spawnTimer = 3.0; }

      // Enemy AI (slower & smoother)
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
        if (Math.random() < 0.012) fire(e, false);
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
              addPopup(ex, ey - 8, '+100', '#ffcb2e');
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

      // Particles
      for (let i = particles.length - 1; i >= 0; i--){
        const p = particles[i];
        p.t += dt;
        if (!p.ring){ p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.94; }
        if (p.t >= p.life) particles.splice(i, 1);
      }

      // Popups
      for (let i = popups.length - 1; i >= 0; i--){
        popups[i].t += dt;
        popups[i].y -= dt * 26;
        if (popups[i].t >= popups[i].life) popups.splice(i, 1);
      }

      if (enemiesLeft === 0 && enemies.length === 0 && !over){
        wave++;
        endGame(true);
      }
    }

    function drawTank(t, isPlayer){
      ctx.save();
      ctx.translate(t.x + t.w / 2, t.y + t.h / 2);
      ctx.rotate(DIRS[t.dir].rot);

      // Soft shadow
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(-13, -11, 26, 26);

      // Treads with animation
      const off = Math.floor(t.tread) % 4;
      ctx.fillStyle = '#1b2230';
      ctx.fillRect(-13, -13, 6, 26);
      ctx.fillRect(7, -13, 6, 26);
      ctx.fillStyle = '#47546e';
      for (let y = -12 + off; y < 12; y += 5){
        ctx.fillRect(-13, y, 6, 2);
        ctx.fillRect(7, y, 6, 2);
      }

      // Hull gradient
      const hg = ctx.createLinearGradient(-9, -10, 9, 10);
      if (isPlayer){ hg.addColorStop(0, '#ffe36b'); hg.addColorStop(1, '#c89200'); }
      else { hg.addColorStop(0, '#ff6e57'); hg.addColorStop(1, '#9e2614'); }
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.roundRect(-8, -10, 16, 20, 3);
      ctx.fill();

      // Barrel with recoil
      const rec = t.recoil || 0;
      ctx.fillStyle = isPlayer ? '#e6ad00' : '#b8301b';
      ctx.fillRect(-2, -17 + rec, 4, 14);
      ctx.fillStyle = '#eef4ff';
      ctx.fillRect(-2.5, -18 + rec, 5, 2);

      // Muzzle flash
      if (t.flash > 0){
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.arc(0, -19 + rec, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Turret
      ctx.fillStyle = isPlayer ? '#9c6e00' : '#6e190d';
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isPlayer ? '#ffdb4d' : '#ff5e45';
      ctx.beginPath();
      ctx.arc(-1, -1, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    function drawBrick(x, y){
      ctx.fillStyle = '#8c3515';
      ctx.fillRect(x, y, TILE, TILE);
      const colors = ['#cf5d2b', '#ba4e20'];
      for (let row = 0; row < 4; row++){
        const shift = (row % 2) * 8;
        for (let col = -1; col < 3; col++){
          const bx = x + col * 16 + shift;
          const by = y + row * 8;
          const rx = Math.max(x, bx + 1);
          const rw = Math.min(x + TILE, bx + 15) - rx;
          if (rw <= 0) continue;
          ctx.fillStyle = colors[(row + col + 4) % 2];
          ctx.fillRect(rx, by + 1, rw, 6);
          ctx.fillStyle = 'rgba(255,210,170,0.22)';
          ctx.fillRect(rx, by + 1, rw, 1.5);
        }
      }
    }

    function drawSteel(x, y){
      const g = ctx.createLinearGradient(x, y, x + TILE, y + TILE);
      g.addColorStop(0, '#cfd8e6');
      g.addColorStop(1, '#5d687d');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = '#8e9ab0';
      ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
      ctx.fillStyle = '#dce4f0';
      ctx.fillRect(x + 6, y + 6, TILE - 12, 2);
      // Rivets
      ctx.fillStyle = '#384152';
      for (const [rx, ry] of [[5,5],[27,5],[5,27],[27,27]]){
        ctx.beginPath(); ctx.arc(x + rx, y + ry, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    function drawEagle(x, y){
      ctx.fillStyle = '#1b2436';
      ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
      ctx.strokeStyle = 'rgba(255,203,46,0.55)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = '#ffcb2e';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 5);
      ctx.lineTo(x + 27, y + 13);
      ctx.lineTo(x + 22, y + 27);
      ctx.lineTo(x + 10, y + 27);
      ctx.lineTo(x + 5, y + 13);
      ctx.closePath();
      ctx.fill();
    }

    function draw(){
      ctx.save();
      if (shake > 0){
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // Arena floor + subtle tactical grid
      ctx.fillStyle = '#0d1320';
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++){
        ctx.beginPath(); ctx.moveTo(i * TILE, 0); ctx.lineTo(i * TILE, SIZE); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * TILE); ctx.lineTo(SIZE, i * TILE); ctx.stroke();
      }

      for (let gy = 0; gy < GRID; gy++){
        for (let gx = 0; gx < GRID; gx++){
          const c = map[gy][gx];
          if (c === 1) drawBrick(gx * TILE, gy * TILE);
          else if (c === 2) drawSteel(gx * TILE, gy * TILE);
          else if (c === 3) drawEagle(gx * TILE, gy * TILE);
        }
      }

      drawTank(player, true);
      for (const e of enemies) drawTank(e, false);

      // Glowing bullets
      for (const b of bullets){
        ctx.fillStyle = b.isPlayer ? '#ffe57f' : '#ff7b66';
        ctx.beginPath();
        ctx.arc(b.x + 3, b.y + 3, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(b.x + 3, b.y + 3, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particles
      for (const p of particles){
        const k = 1 - p.t / p.life;
        ctx.globalAlpha = Math.max(0, k);
        if (p.ring){
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3 * k;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r + (1 - k) * 26, 0, Math.PI * 2);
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
      ctx.font = 'bold 14px Onest, sans-serif';
      ctx.textAlign = 'center';
      for (const pop of popups){
        ctx.globalAlpha = Math.max(0, 1 - pop.t / pop.life);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;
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

    // Highlight D-pad indicator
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

    // Smooth drag-to-steer D-pad
    function pickDir(e){
      const r = dpad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      if (Math.hypot(dx, dy) < 14) return null;
      return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    }
    let padPointer = null;
    dpad.addEventListener('pointerdown', e => {
      e.preventDefault();
      padPointer = e.pointerId;
      try { dpad.setPointerCapture(e.pointerId); } catch {}
      activeDir = pickDir(e);
      highlightPad(activeDir);
    });
    dpad.addEventListener('pointermove', e => {
      if (padPointer !== e.pointerId) return;
      activeDir = pickDir(e);
      highlightPad(activeDir);
    });
    const endPad = e => {
      if (padPointer !== e.pointerId) return;
      padPointer = null;
      activeDir = null;
      highlightPad(null);
    };
    dpad.addEventListener('pointerup', endPad);
    dpad.addEventListener('pointercancel', endPad);

    // Hold-to-autofire button
    fireBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      firingHeld = true;
      fireBtn.style.transform = 'scale(0.92)';
      fire(player, true);
    });
    const endFire = () => { firingHeld = false; fireBtn.style.transform = 'scale(1)'; };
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
