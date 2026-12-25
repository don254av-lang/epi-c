/* Тетрис (Modern Neon Glass Edition) — мини-игра для «Эпицентр цифровой техники» */
(function(){
  const COLS = 10, ROWS = 20, CELL = 24;
  const W = COLS * CELL, H = ROWS * CELL;

  const SHAPES = [
    { m: [[1,1,1,1]], c: '#38bdf8', glow: '#0ea5e9' },         // I
    { m: [[1,1],[1,1]], c: '#facc15', glow: '#eab308' },       // O
    { m: [[0,1,0],[1,1,1]], c: '#c084fc', glow: '#a855f7' },   // T
    { m: [[1,0,0],[1,1,1]], c: '#fb923c', glow: '#f97316' },   // L
    { m: [[0,0,1],[1,1,1]], c: '#60a5fa', glow: '#3b82f6' },   // J
    { m: [[0,1,1],[1,1,0]], c: '#4ade80', glow: '#22c55e' },   // S
    { m: [[1,1,0],[0,1,1]], c: '#f87171', glow: '#ef4444' },   // Z
  ];

  const MODES = [
    { id: 'classic', label: 'Классика',  startLvl: 1, goalLines: 0 },
    { id: 'sprint',  label: 'Спринт 20', startLvl: 2, goalLines: 20 },
    { id: 'extreme', label: 'Экстрим',   startLvl: 6, goalLines: 0 },
  ];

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

  function launchTetrisGame(opts){
    const onClose = (opts && opts.onClose) || (() => {});
    const onReward = (opts && opts.onReward) || (() => {});
    if (overlay) close();

    let mode = MODES[0];
    let board, piece, nextPiece, score, lines, level, dropTimer, lastTime, over, particles, popups;

    overlay = document.createElement('div');
    overlay.id = 'tetris-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:999;background:radial-gradient(circle at 50% -10%,#25315c 0%,#0b101d 68%,#060911 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 10px calc(12px + env(safe-area-inset-bottom));font-family:Onest,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none';

    overlay.innerHTML = `
      <div style="width:100%;max-width:420px;display:flex;align-items:center;justify-content:space-between;gap:8px">
        <button id="tt-exit" style="height:38px;padding:0 12px;border-radius:10px;background:rgba(255,255,255,.1);color:#fff;font-weight:700;font-size:14px;border:1px solid rgba(255,255,255,.12)">← Выход</button>
        <div style="display:flex;gap:6px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums">
          <span style="background:rgba(255,255,255,.08);padding:5px 9px;border-radius:9px">⭐ <span id="tt-score">0</span></span>
          <span style="background:rgba(255,255,255,.08);padding:5px 9px;border-radius:9px">≡ <span id="tt-lines">0</span></span>
          <span style="background:rgba(255,255,255,.08);padding:5px 9px;border-radius:9px">Ур. <span id="tt-lvl">1</span></span>
        </div>
      </div>

      <div id="tt-modes" style="width:100%;max-width:340px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:2px 0"></div>

      <div style="position:relative;display:flex;align-items:flex-start;gap:10px">
        <div style="position:relative;border:2px solid rgba(192,132,252,.35);border-radius:14px;overflow:hidden;background:#090d1a;box-shadow:0 20px 44px rgba(0,0,0,.65)">
          <canvas id="tt-cv" width="${W}" height="${H}" style="height:min(58dvh,440px);width:auto;max-width:64vw;display:block;touch-action:none"></canvas>
          <div id="tt-msg" hidden style="position:absolute;inset:0;background:rgba(8,12,22,.88);backdrop-filter:blur(6px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px;text-align:center">
            <div id="tt-msg-title" style="font-family:Dela,Arial Black,sans-serif;font-size:22px;color:#ffcb2e">ИГРА ОКОНЧЕНА</div>
            <div id="tt-msg-sub" style="font-size:14px;color:#d6e0ee;white-space:pre-line"></div>
            <button id="tt-restart" style="min-height:44px;padding:10px 22px;border-radius:12px;background:#ffcb2e;color:#1b2436;font-weight:800;font-size:15px;border:0">Ещё раз</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;align-items:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:10px 8px">
          <span style="font-size:11px;font-weight:700;color:#9fb0cc;text-transform:uppercase">Далее</span>
          <canvas id="tt-next" width="76" height="76" style="display:block"></canvas>
        </div>
      </div>

      <div style="width:100%;max-width:360px;display:grid;grid-template-columns:repeat(5,1fr);gap:8px;padding-top:2px">
        <button class="tt-ctl" data-a="left"  style="height:54px;border-radius:14px;background:#1e2942;color:#fff;font-size:20px;font-weight:800;border:1px solid rgba(255,255,255,.12)">◀</button>
        <button class="tt-ctl" data-a="rot"   style="height:54px;border-radius:14px;background:#2e3d68;color:#ffcb2e;font-size:22px;font-weight:800;border:1px solid rgba(255,203,46,.35)">↻</button>
        <button class="tt-ctl" data-a="down"  style="height:54px;border-radius:14px;background:#1e2942;color:#fff;font-size:20px;font-weight:800;border:1px solid rgba(255,255,255,.12)">▼</button>
        <button class="tt-ctl" data-a="drop"  style="height:54px;border-radius:14px;background:linear-gradient(180deg,#ff6f57,#dc2626);color:#fff;font-size:19px;font-weight:800;border:0">⏬</button>
        <button class="tt-ctl" data-a="right" style="height:54px;border-radius:14px;background:#1e2942;color:#fff;font-size:20px;font-weight:800;border:1px solid rgba(255,255,255,.12)">▶</button>
      </div>
    `;

    document.body.appendChild(overlay);
    const cv = overlay.querySelector('#tt-cv');
    const ctx = cv.getContext('2d');
    const ncv = overlay.querySelector('#tt-next');
    const nctx = ncv.getContext('2d');
    const scoreEl = overlay.querySelector('#tt-score');
    const linesEl = overlay.querySelector('#tt-lines');
    const lvlEl = overlay.querySelector('#tt-lvl');
    const modesBox = overlay.querySelector('#tt-modes');
    const msg = overlay.querySelector('#tt-msg');
    const msgTitle = overlay.querySelector('#tt-msg-title');
    const msgSub = overlay.querySelector('#tt-msg-sub');

    function renderModes(){
      modesBox.innerHTML = '';
      MODES.forEach(m => {
        const b = document.createElement('button');
        const active = m.id === mode.id;
        b.textContent = m.label;
        b.style.cssText = `height:34px;border-radius:10px;font-size:12px;font-weight:700;border:1px solid ${active ? '#ffcb2e' : 'rgba(255,255,255,.14)'};background:${active ? '#ffcb2e' : 'rgba(255,255,255,.07)'};color:${active ? '#1b2436' : '#dbe5f4'}`;
        b.onclick = () => { mode = m; renderModes(); reset(); };
        modesBox.appendChild(b);
      });
    }

    function randPiece(){
      const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      return { m: s.m.map(r => r.slice()), c: s.c, glow: s.glow, x: Math.floor((COLS - s.m[0].length) / 2), y: 0 };
    }

    function reset(){
      board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
      particles = [];
      popups = [];
      piece = randPiece();
      nextPiece = randPiece();
      score = 0; lines = 0; level = mode.startLvl;
      dropTimer = 0; over = false;
      msg.hidden = true;
      updateHud(); drawNext();
    }

    function updateHud(){
      scoreEl.textContent = score;
      linesEl.textContent = mode.goalLines ? `${lines}/${mode.goalLines}` : lines;
      lvlEl.textContent = level;
    }

    function collide(p, ox, oy, nm){
      const m = nm || p.m;
      for (let r = 0; r < m.length; r++){
        for (let c = 0; c < m[r].length; c++){
          if (!m[r][c]) continue;
          const x = p.x + c + ox, y = p.y + r + oy;
          if (x < 0 || x >= COLS || y >= ROWS) return true;
          if (y >= 0 && board[y][x]) return true;
        }
      }
      return false;
    }

    function rotateMat(m){
      return m[0].map((_, i) => m.map(row => row[i]).reverse());
    }

    function spawnLineBurst(rowY){
      for (let c = 0; c < COLS; c++){
        const col = board[rowY][c] || '#38bdf8';
        for (let i = 0; i < 2; i++){
          particles.push({
            x: c * CELL + CELL / 2,
            y: rowY * CELL + CELL / 2,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.8) * 3.5,
            t: 0, life: 0.45, r: 3 + Math.random() * 2, color: col
          });
        }
      }
    }

    function merge(){
      piece.m.forEach((row, r) => row.forEach((v, c) => {
        if (v && piece.y + r >= 0) board[piece.y + r][piece.x + c] = piece.c;
      }));
      let cleared = 0;
      let firstClearedY = 10;
      for (let r = ROWS - 1; r >= 0; r--){
        if (board[r].every(Boolean)){
          if (!cleared) firstClearedY = r;
          spawnLineBurst(r);
          board.splice(r, 1);
          board.unshift(Array(COLS).fill(null));
          cleared++; r++;
        }
      }
      if (cleared){
        const pts = [0, 100, 300, 500, 800][cleared] * level;
        lines += cleared;
        score += pts;
        level = Math.max(mode.startLvl, 1 + Math.floor(lines / 8));
        popups.push({ x: W / 2, y: firstClearedY * CELL, text: cleared >= 4 ? `ТЕТРИС! +${pts}` : `+${pts}`, color: '#ffcb2e', t: 0, life: 0.9 });
        vib(18);
        if (mode.goalLines && lines >= mode.goalLines){ finish(true); return; }
      }
      piece = nextPiece;
      nextPiece = randPiece();
      drawNext();
      updateHud();
      if (collide(piece, 0, 0)) finish(false);
    }

    function finish(win){
      over = true;
      const reward = Math.max(win ? 40 : 8, Math.floor(score / 80));
      msgTitle.textContent = win ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА';
      msgTitle.style.color = win ? '#ffcb2e' : '#f87171';
      msgSub.textContent = `Очки: ${score}\nЛиний: ${lines}\nНаграда: +${reward} винтиков`;
      msg.hidden = false;
      onReward(reward, score);
    }

    function act(a){
      if (over) return;
      if (a === 'left' && !collide(piece, -1, 0)) piece.x--;
      else if (a === 'right' && !collide(piece, 1, 0)) piece.x++;
      else if (a === 'down'){
        if (!collide(piece, 0, 1)) { piece.y++; score += 1; updateHud(); }
        else merge();
      } else if (a === 'rot'){
        const rm = rotateMat(piece.m);
        if (!collide(piece, 0, 0, rm)) piece.m = rm;
        else if (!collide(piece, -1, 0, rm)){ piece.x--; piece.m = rm; }
        else if (!collide(piece, 1, 0, rm)){ piece.x++; piece.m = rm; }
        vib(8);
      } else if (a === 'drop'){
        let d = 0;
        while (!collide(piece, 0, 1)){ piece.y++; d++; }
        score += d * 2;
        vib(14);
        merge();
      }
    }

    function drawCell(g, x, y, s, color, ghost){
      if (ghost){
        g.strokeStyle = color;
        g.globalAlpha = 0.3;
        g.lineWidth = 1.5;
        rrect(g, x * s + 2, y * s + 2, s - 4, s - 4, 4);
        g.stroke();
        g.globalAlpha = 1;
        return;
      }
      g.fillStyle = color;
      rrect(g, x * s + 1.5, y * s + 1.5, s - 3, s - 3, 5);
      g.fill();
      // Glossy top highlight
      g.fillStyle = 'rgba(255,255,255,0.38)';
      rrect(g, x * s + 3.5, y * s + 3, s - 7, 4, 2);
      g.fill();
      // Subtle bottom shade
      g.fillStyle = 'rgba(0,0,0,0.2)';
      g.fillRect(x * s + 3, y * s + s - 4.5, s - 6, 2.5);
    }

    function drawNext(){
      nctx.clearRect(0, 0, 76, 76);
      const m = nextPiece.m, s = 16;
      const ox = (76 - m[0].length * s) / 2 / s;
      const oy = (76 - m.length * s) / 2 / s;
      m.forEach((row, r) => row.forEach((v, c) => {
        if (v) drawCell(nctx, ox + c, oy + r, s, nextPiece.c, false);
      }));
    }

    function draw(){
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0e1528');
      bg.addColorStop(1, '#080c17');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1;
      for (let x = 1; x < COLS; x++){ ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, H); ctx.stroke(); }
      for (let y = 1; y < ROWS; y++){ ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(W, y * CELL); ctx.stroke(); }

      board.forEach((row, r) => row.forEach((c, col) => {
        if (c) drawCell(ctx, col, r, CELL, c, false);
      }));

      // Ghost piece
      let gy = piece.y;
      while (!collide({ ...piece, y: gy }, 0, 1)) gy++;
      piece.m.forEach((row, r) => row.forEach((v, c) => {
        if (v) drawCell(ctx, piece.x + c, gy + r, CELL, piece.c, true);
      }));

      // Active piece
      piece.m.forEach((row, r) => row.forEach((v, c) => {
        if (v) drawCell(ctx, piece.x + c, piece.y + r, CELL, piece.c, false);
      }));

      // Particles
      for (const p of particles){
        const k = 1 - p.t / p.life;
        ctx.globalAlpha = Math.max(0, k);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * k, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Popups
      ctx.font = 'bold 16px Onest, sans-serif';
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

        for (let i = particles.length - 1; i >= 0; i--){
          const p = particles[i]; p.t += dt; p.x += p.vx; p.y += p.vy; p.vy += 0.12;
          if (p.t >= p.life) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--){
          popups[i].t += dt; popups[i].y -= dt * 32;
          if (popups[i].t >= popups[i].life) popups.splice(i, 1);
        }

        if (!over){
          const interval = Math.max(0.09, 0.72 - (level - 1) * 0.065);
          dropTimer += dt;
          if (dropTimer >= interval){ dropTimer = 0; act('down'); }
        }
        draw();
      } catch (err) { console.error('Tetris error:', err); }
      raf = requestAnimationFrame(loop);
    }

    // Touch controls (buttons)
    overlay.querySelectorAll('.tt-ctl').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); act(b.dataset.a); });
    });

    // Swipe gestures on board
    let sx = 0, sy = 0, moved = false;
    cv.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; moved = false; });
    cv.addEventListener('pointermove', e => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 22){
        act(dx > 0 ? 'right' : 'left');
        sx = e.clientX; moved = true;
      } else if (dy > 44){
        act('drop');
        sy = e.clientY; moved = true;
      }
    });
    cv.addEventListener('pointerup', () => { if (!moved) act('rot'); });

    const onKey = e => {
      if (e.key === 'ArrowLeft') act('left');
      else if (e.key === 'ArrowRight') act('right');
      else if (e.key === 'ArrowDown') act('down');
      else if (e.key === 'ArrowUp') act('rot');
      else if (e.key === ' ') { e.preventDefault(); act('drop'); }
    };
    window.addEventListener('keydown', onKey);

    function close(){
      running = false; cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      overlay = null; onClose();
    }

    overlay.querySelector('#tt-exit').onclick = close;
    overlay.querySelector('#tt-restart').onclick = reset;

    renderModes();
    reset();
    running = true;
    lastTime = performance.now();
    raf = requestAnimationFrame(loop);
  }

  window.launchTetrisGame = launchTetrisGame;
})();
