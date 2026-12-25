/* Змейка: Эпицентр (Modern Tech Edition) — мини-игра для «Эпицентр цифровой техники» */
(function(){
  const GRID = 16;
  const TILE = 24;
  const SIZE = GRID * TILE; // 384x384

  let overlay = null, raf = 0, running = false;

  function vib(ms){
    try {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
      else if (navigator.vibrate) navigator.vibrate(ms || 10);
    } catch {}
  }

  function rrect(g, x, y, w, h, r){
    const rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  const GADGETS = [
    { id: 'phone',  pts: 1, color: '#38bdf8', label: '+1' },
    { id: 'phones', pts: 1, color: '#c084fc', label: '+1' },
    { id: 'laptop', pts: 2, color: '#4ade80', label: '+2' },
    { id: 'watch',  pts: 2, color: '#fb923c', label: '+2' },
    { id: 'pad',    pts: 3, color: '#facc15', label: '+3', bonus: true },
  ];

  function drawGadget(g, item, cx, cy, clock){
    const pulse = 1 + Math.sin(clock * (item.bonus ? 8 : 5)) * 0.08;
    g.save();
    g.translate(cx, cy);
    g.scale(pulse, pulse);

    // Ambient glow
    const rad = g.createRadialGradient(0, 0, 2, 0, 0, 14);
    rad.addColorStop(0, item.color + '66');
    rad.addColorStop(1, item.color + '00');
    g.fillStyle = rad;
    g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); g.fill();

    if (item.id === 'phone'){
      // Smartphone
      g.fillStyle = '#1e293b';
      rrect(g, -6, -9.5, 12, 19, 2.5); g.fill();
      g.strokeStyle = '#94a3b8'; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = '#38bdf8';
      rrect(g, -4.5, -7.5, 9, 14, 1.2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.65)';
      g.fillRect(-3.5, -6, 3, 1.5);
      g.fillStyle = '#0f172a';
      g.fillRect(-2, -7.2, 4, 1);
    } else if (item.id === 'phones'){
      // Wireless Headphones
      g.strokeStyle = '#c084fc'; g.lineWidth = 2.6; g.lineCap = 'round';
      g.beginPath(); g.arc(0, -1, 7, Math.PI, 0); g.stroke();
      g.fillStyle = '#f3e8ff';
      rrect(g, -9, -1.5, 4.5, 8.5, 2); g.fill();
      rrect(g, 4.5, -1.5, 4.5, 8.5, 2); g.fill();
      g.fillStyle = '#a855f7';
      rrect(g, -8.2, 0, 2.8, 5.5, 1.2); g.fill();
      rrect(g, 5.4, 0, 2.8, 5.5, 1.2); g.fill();
    } else if (item.id === 'laptop'){
      // Ultrabook Laptop
      g.fillStyle = '#cbd5e1';
      rrect(g, -8, -7, 16, 10.5, 1.6); g.fill();
      g.fillStyle = '#10b981';
      rrect(g, -6.5, -5.5, 13, 7.5, 0.8); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.fillRect(-5, -4, 4, 1.5);
      g.fillStyle = '#94a3b8';
      rrect(g, -10.5, 4, 21, 3, 1.2); g.fill();
    } else if (item.id === 'watch'){
      // Smartwatch
      g.fillStyle = '#475569';
      rrect(g, -3.5, -10, 7, 20, 2); g.fill();
      g.fillStyle = '#1e293b';
      rrect(g, -6, -6, 12, 12, 3.2); g.fill();
      g.strokeStyle = '#fb923c'; g.lineWidth = 1.4; g.stroke();
      g.strokeStyle = '#fed7aa'; g.lineWidth = 1.3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -3.2); g.moveTo(0, 0); g.lineTo(2.4, 1); g.stroke();
    } else if (item.id === 'pad'){
      // Golden Gamepad bonus
      g.fillStyle = '#facc15';
      rrect(g, -9.5, -5.5, 19, 11, 5); g.fill();
      g.fillStyle = '#1e293b';
      g.fillRect(-6, -1, 5, 2); g.fillRect(-4.5, -2.5, 2, 5);
      g.fillStyle = '#ef4444';
      g.beginPath(); g.arc(4.5, -1.5, 1.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#38bdf8';
      g.beginPath(); g.arc(6.5, 1.2, 1.4, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  function launchSnakeGame(opts){
    const onClose = (opts && opts.onClose) || (() => {});
    const onReward = (opts && opts.onReward) || (() => {});
    if (overlay) close();

    overlay = document.createElement('div');
    overlay.id = 'snake-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:999;background:radial-gradient(circle at 50% 0%,#14333d 0%,#08111a 68%,#050911 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 10px calc(14px + env(safe-area-inset-bottom));font-family:Onest,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none';

    overlay.innerHTML = `
      <div style="width:100%;max-width:420px;display:flex;align-items:center;justify-content:space-between;gap:8px">
        <button id="sn-exit" style="height:40px;padding:0 14px;border-radius:12px;background:rgba(255,255,255,.1);color:#fff;font-weight:700;font-size:14px;border:1px solid rgba(255,255,255,.14)">← Выход</button>
        <div style="display:flex;gap:6px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums">
          <span style="background:rgba(255,255,255,.08);padding:6px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.08)">⭐ <span id="sn-score">0</span></span>
          <span style="background:rgba(255,255,255,.08);padding:6px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.08)">🏆 <span id="sn-best">0</span></span>
        </div>
      </div>

      <div id="sn-area" style="position:relative;width:100%;max-width:392px;aspect-ratio:1/1;background:#0a1622;border:2px solid rgba(56,189,248,.35);border-radius:18px;overflow:hidden;box-shadow:0 22px 54px rgba(0,0,0,.68);touch-action:none">
        <canvas id="sn-cv" width="${SIZE}" height="${SIZE}" style="width:100%;height:100%;display:block"></canvas>
        <div id="sn-msg" hidden style="position:absolute;inset:0;background:rgba(6,14,22,.88);backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;text-align:center">
          <div style="font-family:Dela,Arial Black,sans-serif;font-size:25px;color:#38bdf8">ИГРА ОКОНЧЕНА</div>
          <div id="sn-msg-sub" style="font-size:15px;color:#d6e0ee;white-space:pre-line;line-height:1.45"></div>
          <button id="sn-restart" style="min-height:48px;padding:12px 26px;border-radius:14px;background:linear-gradient(180deg,#4ade80,#16a34a);color:#052e16;font-weight:800;font-size:16px;border:0;box-shadow:0 8px 20px rgba(74,222,128,.35)">Играть снова</button>
        </div>
      </div>

      <div style="width:100%;max-width:360px;display:flex;flex-direction:column;align-items:center;gap:6px">
        <div style="display:grid;grid-template-columns:repeat(3,56px);grid-template-rows:repeat(2,44px);gap:6px">
          <div></div>
          <button class="sn-arr" data-d="0,-1" style="border-radius:12px;background:rgba(255,255,255,.09);color:#e2f0ff;font-size:18px;border:1px solid rgba(255,255,255,.12)">▲</button>
          <div></div>
          <button class="sn-arr" data-d="-1,0" style="border-radius:12px;background:rgba(255,255,255,.09);color:#e2f0ff;font-size:18px;border:1px solid rgba(255,255,255,.12)">◀</button>
          <button class="sn-arr" data-d="0,1"  style="border-radius:12px;background:rgba(255,255,255,.09);color:#e2f0ff;font-size:18px;border:1px solid rgba(255,255,255,.12)">▼</button>
          <button class="sn-arr" data-d="1,0"  style="border-radius:12px;background:rgba(255,255,255,.09);color:#e2f0ff;font-size:18px;border:1px solid rgba(255,255,255,.12)">▶</button>
        </div>
        <div style="font-size:12px;color:#8cb3c7;font-weight:600">Свайпай, веди пальцем по экрану или жми стрелки</div>
      </div>
    `;

    document.body.appendChild(overlay);
    const cv = overlay.querySelector('#sn-cv');
    const ctx = cv.getContext('2d');
    const scoreEl = overlay.querySelector('#sn-score');
    const bestEl = overlay.querySelector('#sn-best');
    const msg = overlay.querySelector('#sn-msg');
    const msgSub = overlay.querySelector('#sn-msg-sub');

    let best = Number(localStorage.getItem('epic_snake_best') || 0);
    bestEl.textContent = best;

    let snake, prevSnake, dir, dirQueue, items, particles, popups, score, timer, over, lastTime, clock = 0;

    function spawnItem(forceBonus){
      for (let i = 0; i < 200; i++){
        const x = Math.floor(Math.random() * GRID);
        const y = Math.floor(Math.random() * GRID);
        if (snake.some(s => s.x === x && s.y === y)) continue;
        if (items.some(it => it.x === x && it.y === y)) continue;
        const pool = forceBonus ? [GADGETS[4]] : GADGETS.slice(0, 4);
        const tpl = pool[Math.floor(Math.random() * pool.length)];
        items.push({ ...tpl, x, y, life: tpl.bonus ? 8 : 0 });
        return;
      }
    }

    function reset(){
      snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
      prevSnake = snake.map(s => ({ ...s }));
      dir = { x: 1, y: 0 };
      dirQueue = [];
      items = [];
      particles = [];
      popups = [];
      score = 0; timer = 0; over = false;
      spawnItem(false);
      spawnItem(false);
      scoreEl.textContent = '0';
      msg.hidden = true;
    }

    function queueDir(dx, dy){
      const last = dirQueue.length ? dirQueue[dirQueue.length - 1] : dir;
      if (dx === last.x && dy === last.y) return;
      if (dx === -last.x && dy === -last.y) return;
      if (dirQueue.length < 3) dirQueue.push({ x: dx, y: dy });
    }

    function burst(cx, cy, color){
      for (let i = 0; i < 12; i++){
        const a = Math.random() * Math.PI * 2;
        const spd = 1 + Math.random() * 2.6;
        particles.push({ x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, t: 0, life: 0.42, r: 2.5 + Math.random() * 2.5, color });
      }
    }

    function step(dt){
      clock += dt;

      for (let i = particles.length - 1; i >= 0; i--){
        const p = particles[i]; p.t += dt; p.x += p.vx; p.y += p.vy; p.vx *= 0.93; p.vy *= 0.93;
        if (p.t >= p.life) particles.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--){
        popups[i].t += dt; popups[i].y -= dt * 28;
        if (popups[i].t >= popups[i].life) popups.splice(i, 1);
      }

      if (over) return;

      for (let i = items.length - 1; i >= 0; i--){
        if (items[i].life > 0){
          items[i].life -= dt;
          if (items[i].life <= 0) items.splice(i, 1);
        }
      }

      const speed = Math.max(0.11, 0.19 - score * 0.002);
      timer += dt;
      if (timer < speed) return;
      timer -= speed;

      prevSnake = snake.map(s => ({ ...s }));
      if (dirQueue.length) dir = dirQueue.shift();
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

      if (head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID || snake.some(s => s.x === head.x && s.y === head.y)){
        over = true;
        if (score > best){ best = score; localStorage.setItem('epic_snake_best', String(best)); bestEl.textContent = best; }
        const reward = Math.max(5, score * 2);
        msgSub.textContent = `Счёт: ${score}\nРекорд: ${best}\nНаграда: +${reward} винтиков`;
        msg.hidden = false;
        vib(24);
        onReward(reward, score);
        return;
      }

      snake.unshift(head);

      const hitIdx = items.findIndex(it => it.x === head.x && it.y === head.y);
      if (hitIdx >= 0){
        const got = items[hitIdx];
        items.splice(hitIdx, 1);
        score += got.pts;
        scoreEl.textContent = score;
        const cx = head.x * TILE + TILE / 2, cy = head.y * TILE + TILE / 2;
        burst(cx, cy, got.color);
        popups.push({ x: cx, y: cy - 10, text: got.label, color: got.color, t: 0, life: 0.7 });
        vib(got.bonus ? 18 : 10);
        if (items.filter(it => !it.bonus).length < 2) spawnItem(false);
        if (!items.some(it => it.bonus) && Math.random() < 0.25) spawnItem(true);
      } else {
        snake.pop();
      }
    }

    function draw(){
      // Deep tech background
      const bg = ctx.createLinearGradient(0, 0, 0, SIZE);
      bg.addColorStop(0, '#0d1e2e');
      bg.addColorStop(1, '#08121b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, SIZE, SIZE);

      ctx.strokeStyle = 'rgba(56,189,248,0.06)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++){
        ctx.beginPath(); ctx.moveTo(i * TILE, 0); ctx.lineTo(i * TILE, SIZE); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * TILE); ctx.lineTo(SIZE, i * TILE); ctx.stroke();
      }

      // Draw electronics gadgets
      for (const it of items){
        drawGadget(ctx, it, it.x * TILE + TILE / 2, it.y * TILE + TILE / 2, clock);
      }

      // Draw smooth connected snake body
      if (snake.length > 1){
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(34,197,94,0.28)';
        ctx.lineWidth = TILE - 1;
        ctx.beginPath();
        ctx.moveTo(snake[0].x * TILE + TILE / 2, snake[0].y * TILE + TILE / 2);
        for (let i = 1; i < snake.length; i++){
          ctx.lineTo(snake[i].x * TILE + TILE / 2, snake[i].y * TILE + TILE / 2);
        }
        ctx.stroke();

        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = TILE - 6;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(134,239,172,0.55)';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Head
      const h = snake[0];
      const hx = h.x * TILE + TILE / 2, hy = h.y * TILE + TILE / 2;
      ctx.fillStyle = '#86efac';
      ctx.beginPath(); ctx.arc(hx, hy, TILE * 0.44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#052e16';
      ctx.beginPath(); ctx.arc(hx + dir.x * 4 - dir.y * 4, hy + dir.y * 4 + dir.x * 4, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hx + dir.x * 4 + dir.y * 4, hy + dir.y * 4 - dir.x * 4, 2.2, 0, Math.PI * 2); ctx.fill();

      // Particles
      for (const p of particles){
        const k = 1 - p.t / p.life;
        ctx.globalAlpha = Math.max(0, k);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * k, 0, Math.PI * 2); ctx.fill();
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
    }

    function loop(now){
      if (!running) return;
      try {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        step(dt);
        draw();
      } catch (err) { console.error('Snake error:', err); }
      raf = requestAnimationFrame(loop);
    }

    // Swipe / drag finger anywhere
    let sx = 0, sy = 0, tracking = false;
    overlay.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      sx = e.clientX; sy = e.clientY; tracking = true;
    });
    overlay.addEventListener('pointermove', e => {
      if (!tracking) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.hypot(dx, dy) < 16) return;
      if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 1 : -1, 0);
      else queueDir(0, dy > 0 ? 1 : -1);
      sx = e.clientX; sy = e.clientY;
    });
    overlay.addEventListener('pointerup', () => { tracking = false; });
    overlay.addEventListener('pointercancel', () => { tracking = false; });

    overlay.querySelectorAll('.sn-arr').forEach(btn => {
      const [dx, dy] = btn.dataset.d.split(',').map(Number);
      btn.addEventListener('pointerdown', e => { e.preventDefault(); queueDir(dx, dy); vib(6); });
    });

    const onKey = e => {
      if (e.key === 'ArrowUp' || e.key === 'w') queueDir(0, -1);
      else if (e.key === 'ArrowDown' || e.key === 's') queueDir(0, 1);
      else if (e.key === 'ArrowLeft' || e.key === 'a') queueDir(-1, 0);
      else if (e.key === 'ArrowRight' || e.key === 'd') queueDir(1, 0);
    };
    window.addEventListener('keydown', onKey);

    function close(){
      running = false; cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      overlay = null; onClose();
    }

    overlay.querySelector('#sn-exit').onclick = close;
    overlay.querySelector('#sn-restart').onclick = reset;

    reset();
    running = true;
    lastTime = performance.now();
    raf = requestAnimationFrame(loop);
  }

  window.launchSnakeGame = launchSnakeGame;
})();
