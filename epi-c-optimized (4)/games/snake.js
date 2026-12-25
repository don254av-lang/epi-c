/* Змейка (Modern Swipe & Drag Edition) — мини-игра для «Эпицентр цифровой техники» */
(function(){
  const GRID = 18;
  const TILE = 20;
  const SIZE = GRID * TILE; // 360x360

  let overlay = null, raf = 0, running = false;

  function vib(ms){
    try {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred('light');
      else if (navigator.vibrate) navigator.vibrate(ms || 10);
    } catch {}
  }

  function launchSnakeGame(opts){
    const onClose = (opts && opts.onClose) || (() => {});
    const onReward = (opts && opts.onReward) || (() => {});
    if (overlay) close();

    overlay = document.createElement('div');
    overlay.id = 'snake-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:999;background:radial-gradient(circle at top,#14302c 0%,#091215 70%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top)) 12px calc(18px + env(safe-area-inset-bottom));font-family:Onest,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none';

    overlay.innerHTML = `
      <div style="width:100%;max-width:420px;display:flex;align-items:center;justify-content:space-between;gap:8px">
        <button id="sn-exit" style="height:40px;padding:0 14px;border-radius:12px;background:rgba(255,255,255,.1);color:#fff;font-weight:700;font-size:14px;border:1px solid rgba(255,255,255,.12)">← Выход</button>
        <div style="display:flex;gap:8px;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums">
          <span style="background:rgba(255,255,255,.08);padding:6px 12px;border-radius:10px">🍎 <span id="sn-score">0</span></span>
          <span style="background:rgba(255,255,255,.08);padding:6px 12px;border-radius:10px">🏆 <span id="sn-best">0</span></span>
        </div>
      </div>

      <div id="sn-area" style="position:relative;width:100%;max-width:380px;aspect-ratio:1/1;background:#091519;border:2px solid rgba(74,222,128,.35);border-radius:16px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.65);touch-action:none">
        <canvas id="sn-cv" width="${SIZE}" height="${SIZE}" style="width:100%;height:100%;display:block"></canvas>
        <div id="sn-msg" hidden style="position:absolute;inset:0;background:rgba(6,14,16,.86);backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;text-align:center">
          <div style="font-family:Dela,Arial Black,sans-serif;font-size:26px;color:#4ade80">ИГРА ОКОНЧЕНА</div>
          <div id="sn-msg-sub" style="font-size:15px;color:#d6e0ee;white-space:pre-line"></div>
          <button id="sn-restart" style="min-height:48px;padding:12px 24px;border-radius:14px;background:#4ade80;color:#082012;font-weight:800;font-size:16px;border:0">Играть снова</button>
        </div>
      </div>

      <div style="text-align:center;font-size:14px;color:#9fc7b8;font-weight:600;padding-bottom:6px">
        Веди пальцем или делай свайпы по экрану, чтобы управлять змейкой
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

    let snake, dir, nextDir, apple, gold, score, timer, over, lastTime, clock = 0;

    function placeFood(isGold){
      for (let i = 0; i < 200; i++){
        const x = Math.floor(Math.random() * GRID);
        const y = Math.floor(Math.random() * GRID);
        if (!snake.some(s => s.x === x && s.y === y) && (!apple || apple.x !== x || apple.y !== y)){
          if (isGold) gold = { x, y, life: 7 };
          else apple = { x, y };
          return;
        }
      }
    }

    function reset(){
      snake = [{ x: 9, y: 9 }, { x: 8, y: 9 }, { x: 7, y: 9 }];
      dir = { x: 1, y: 0 };
      nextDir = { x: 1, y: 0 };
      score = 0; timer = 0; over = false; gold = null; apple = null;
      placeFood(false);
      scoreEl.textContent = '0';
      msg.hidden = true;
    }

    function setDir(dx, dy){
      if (dx === -dir.x && dy === -dir.y) return;
      nextDir = { x: dx, y: dy };
    }

    function step(dt){
      clock += dt;
      if (over) return;
      if (gold){ gold.life -= dt; if (gold.life <= 0) gold = null; }

      const speed = Math.max(0.085, 0.17 - score * 0.0022);
      timer += dt;
      if (timer < speed) return;
      timer = 0;

      dir = nextDir;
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

      if (apple && head.x === apple.x && head.y === apple.y){
        score += 1;
        scoreEl.textContent = score;
        vib(10);
        placeFood(false);
        if (!gold && Math.random() < 0.25) placeFood(true);
      } else if (gold && head.x === gold.x && head.y === gold.y){
        score += 3;
        scoreEl.textContent = score;
        gold = null;
        vib(18);
      } else {
        snake.pop();
      }
    }

    function draw(){
      ctx.fillStyle = '#091519';
      ctx.fillRect(0, 0, SIZE, SIZE);

      // Subtle grid
      ctx.strokeStyle = 'rgba(74,222,128,0.06)';
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID; i++){
        ctx.beginPath(); ctx.moveTo(i * TILE, 0); ctx.lineTo(i * TILE, SIZE); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * TILE); ctx.lineTo(SIZE, i * TILE); ctx.stroke();
      }

      // Red apple
      if (apple){
        const ax = apple.x * TILE + TILE / 2, ay = apple.y * TILE + TILE / 2;
        const pulse = 1 + Math.sin(clock * 6) * 0.08;
        ctx.fillStyle = 'rgba(239,68,68,0.28)';
        ctx.beginPath(); ctx.arc(ax, ay, 11 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(ax, ay, 7.5 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(ax - 2.5, ay - 2.5, 2.2, 0, Math.PI * 2); ctx.fill();
      }

      // Gold bonus apple
      if (gold){
        const gx = gold.x * TILE + TILE / 2, gy = gold.y * TILE + TILE / 2;
        const pulse = 1 + Math.sin(clock * 10) * 0.12;
        ctx.fillStyle = 'rgba(250,204,21,0.3)';
        ctx.beginPath(); ctx.arc(gx, gy, 12 * pulse, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(gx, gy, 8 * pulse, 0, Math.PI * 2); ctx.fill();
      }

      // Snake
      for (let i = snake.length - 1; i >= 0; i--){
        const s = snake[i];
        const x = s.x * TILE + 1.5, y = s.y * TILE + 1.5, w = TILE - 3;
        ctx.fillStyle = i === 0 ? '#86efac' : (i % 2 === 0 ? '#22c55e' : '#16a34a');
        ctx.beginPath();
        ctx.roundRect(x, y, w, w, i === 0 ? 7 : 5);
        ctx.fill();
        if (i === 0){
          ctx.fillStyle = '#052e16';
          ctx.beginPath(); ctx.arc(x + w/2 + dir.x*3 - dir.y*3, y + w/2 + dir.y*3 + dir.x*3, 2, 0, Math.PI*2); ctx.fill();
          ctx.beginPath(); ctx.arc(x + w/2 + dir.x*3 + dir.y*3, y + w/2 + dir.y*3 - dir.x*3, 2, 0, Math.PI*2); ctx.fill();
        }
      }
    }

    function loop(now){
      if (!running) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    }

    // Swipe / drag finger anywhere on the overlay
    let sx = 0, sy = 0, tracking = false;
    const onDown = e => { sx = e.clientX; sy = e.clientY; tracking = true; };
    const onMove = e => {
      if (!tracking) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.hypot(dx, dy) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
      else setDir(0, dy > 0 ? 1 : -1);
      sx = e.clientX; sy = e.clientY;
    };
    const onUp = () => { tracking = false; };
    overlay.addEventListener('pointerdown', onDown);
    overlay.addEventListener('pointermove', onMove);
    overlay.addEventListener('pointerup', onUp);
    overlay.addEventListener('pointercancel', onUp);

    const onKey = e => {
      if (e.key === 'ArrowUp' || e.key === 'w') setDir(0, -1);
      else if (e.key === 'ArrowDown' || e.key === 's') setDir(0, 1);
      else if (e.key === 'ArrowLeft' || e.key === 'a') setDir(-1, 0);
      else if (e.key === 'ArrowRight' || e.key === 'd') setDir(1, 0);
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
