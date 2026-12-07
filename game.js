(() => {
  'use strict';

  const W = 400, H = 700;
  const TAU = Math.PI * 2;
  const BASE_H = 151.5;

  const stage = document.getElementById('stage');
  const canvas = document.getElementById('game');
  let ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestChip = document.getElementById('bestChip');
  const coinChip = document.getElementById('coinChip');
  const coinCountEl = document.getElementById('coinCount');
  const finalCoinsEl = document.getElementById('finalCoins');
  const startScreen = document.getElementById('startScreen');
  const overScreen = document.getElementById('overScreen');
  const finalScoreEl = document.getElementById('finalScore');
  const bestLineEl = document.getElementById('bestLine');
  const menuBestEl = document.getElementById('menuBest');
  const muteBtn = document.getElementById('muteBtn');
  const soundWaves = document.getElementById('soundWaves');
  const muteLine = document.getElementById('muteLine');
  const shopScreen = document.getElementById('shopScreen');
  const shopCoinsEl = document.getElementById('shopCoins');
  const shopBtn = document.getElementById('shopBtn');
  const overMenuBtn = document.getElementById('overMenuBtn');
  const shopCloseBtn = document.getElementById('shopCloseBtn');
  const finalTotalEl = document.getElementById('finalTotal');
  const charCards = {
    dima: document.getElementById('cardDima'),
    ksusha: document.getElementById('cardKsusha'),
    ruslan: document.getElementById('cardRuslan')
  };
  const charBtns = {
    dima: document.getElementById('btnDima'),
    ksusha: document.getElementById('btnKsusha'),
    ruslan: document.getElementById('btnRuslan')
  };
  const charPreviews = {
    dima: document.getElementById('previewDima'),
    ksusha: document.getElementById('previewKsusha'),
    ruslan: document.getElementById('previewRuslan')
  };
  const unlockLine = document.getElementById('unlockLine');

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mod = (n, m) => ((n % m) + m) % m;

  function rr(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    ctx.lineTo(x + rad, y + h);
    ctx.arcTo(x, y + h, x, y + h - rad, rad);
    ctx.lineTo(x, y + rad);
    ctx.arcTo(x, y, x + rad, y, rad);
    ctx.closePath();
  }

  function fit() {
    const s = Math.min(window.innerWidth / (W + 30), window.innerHeight / (H + 30));
    stage.style.transform = 'scale(' + s + ')';
    const res = Math.min(3, Math.max(1, s) * (window.devicePixelRatio || 1));
    canvas.width = Math.round(W * res);
    canvas.height = Math.round(H * res);
    ctx.setTransform(res, 0, 0, res, 0, 0);
  }
  window.addEventListener('resize', fit);
  fit();

  // ---------- storage / sound ----------
  let audioCtx = null;
  let muted = false;
  let best = 0;
  let totalCoins = 0;
  let ownedChars = { dima: true, ksusha: false, ruslan: false };
  let selectedChar = 'dima';
  try { muted = localStorage.getItem('dj_muted') === '1'; } catch (e) {}
  try { best = parseInt(localStorage.getItem('dj_best') || '0', 10) || 0; } catch (e) {}
  try { totalCoins = parseInt(localStorage.getItem('dj_coins') || '0', 10) || 0; } catch (e) {}
  try {
    const savedOwned = JSON.parse(localStorage.getItem('dj_owned') || 'null');
    if (savedOwned && typeof savedOwned === 'object') {
      ownedChars.dima = true;
      ownedChars.ksusha = !!savedOwned.ksusha;
      ownedChars.ruslan = !!savedOwned.ruslan;
    }
  } catch (e) {}
  try {
    const savedChar = localStorage.getItem('dj_char');
    if (savedChar === 'dima' || savedChar === 'ksusha' || savedChar === 'ruslan') selectedChar = savedChar;
  } catch (e) {}
  if (best >= 7500 && !ownedChars.ruslan) {
    ownedChars.ruslan = true;
    saveProgress();
  }
  if (!ownedChars[selectedChar]) selectedChar = 'dima';

  const PRICES = { dima: 0, ksusha: 50 };

  function saveProgress() {
    try { localStorage.setItem('dj_coins', String(totalCoins)); } catch (e) {}
    try { localStorage.setItem('dj_owned', JSON.stringify(ownedChars)); } catch (e) {}
    try { localStorage.setItem('dj_char', selectedChar); } catch (e) {}
  }

  function ensureAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted || !audioCtx) return;
    const t0 = audioCtx.currentTime + (delay || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  const playJump = () => tone(300, 0.13, 'sine', 0.05, 560);
  const playSpring = () => { tone(380, 0.28, 'triangle', 0.07, 1300); tone(760, 0.18, 'sine', 0.03, 1600, 0.03); };
  const playBreak = () => tone(160, 0.18, 'sawtooth', 0.045, 70);
  const playCoin = () => { tone(1046, 0.07, 'triangle', 0.05); tone(1568, 0.16, 'triangle', 0.045, null, 0.07); };
  const playUnlock = () => { tone(659, 0.12, 'triangle', 0.06); tone(880, 0.12, 'triangle', 0.06, null, 0.12); tone(1319, 0.28, 'triangle', 0.06, null, 0.24); };
  const playGameOver = () => { tone(420, 0.18, 'sine', 0.05, 330); tone(330, 0.2, 'sine', 0.05, 260, 0.16); tone(260, 0.34, 'sine', 0.05, 150, 0.34); };

  function updateMuteUI() {
    muteLine.style.display = muted ? '' : 'none';
    soundWaves.style.opacity = muted ? 0.25 : 1;
    muteBtn.setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук');
  }

  // ---------- state ----------
  const GRAVITY = 2350;
  const JUMP_V = -1010;
  const SPRING_V = -1790;
  const MOVE_SPEED = 395;
  const MAX_FALL = 1550;
  const PLAYER_W = 40;
  const PLAYER_VISUAL_H = 94;

  let state = 'menu';
  let shopReturn = 'menu';
  let ruslanUnlockedNow = false;
  let time = 0;
  let lastTime = performance.now();
  let camY = 0;
  let shake = 0;
  let platforms = [];
  let menuPlatforms = [];
  let particles = [];
  let coins = [];
  let score = 0;
  let coinsCollected = 0;
  let runStartBest = 0;
  let maxClimb = 0;
  let startFeetY = 0;
  let lastScoreShown = -1;
  let lastBestShown = -1;
  let lastCoinsShown = -1;
  let coinCooldown = 0;

  const player = {
    x: W / 2, y: H - 150, vx: 0, vy: 0,
    tilt: 0, squash: 0,
    blinkT: 2.4, blinkDur: 0, blinkAmt: 0
  };

  const keys = { left: false, right: false };
  const pointers = new Map();
  let touchDir = 0;

  // ---------- platforms ----------
  function makePlatform(x, y, type, opts) {
    opts = opts || {};
    const w = opts.w || (type === 'break' ? 58 : type === 'move' ? 70 : 68);
    return {
      x: x, y: y, w: w, h: 14, type: type,
      baseX: x,
      amp: opts.amp || 0,
      speed: opts.speed || 1.2,
      phase: opts.phase || 0,
      spring: !!opts.spring,
      springAnim: 0,
      broken: false, dx: 0, dy: 0, dvx: 0, dvy: 0, rot: 0, alpha: 1
    };
  }

  function spawnNextPlatform(y, prevCenter, diff) {
    let type = 'normal';
    const r = Math.random();
    const moveCh = 0.10 + 0.18 * diff;
    const breakCh = 0.07 + 0.18 * diff;
    if (r < moveCh) type = 'move';
    else if (r < moveCh + breakCh) type = 'break';

    const w = type === 'break' ? 58 : type === 'move' ? 70 : 68;
    let center = prevCenter + rand(-175, 175);
    center = clamp(center, w / 2 + 10, W - w / 2 - 10);
    const x = center - w / 2;

    if (type === 'move') {
      const amp = clamp(rand(30, 65), 0, Math.min(x - 6, W - x - w - 6));
      return makePlatform(x, y, type, { w: w, amp: amp, speed: rand(0.9, 1.9), phase: rand(0, TAU) });
    }
    return makePlatform(x, y, type, { w: w, spring: type === 'normal' && Math.random() < 0.09 });
  }

  // ---------- coins ----------
  function makeCoin(x, y) {
    return { x: x, y: y, phase: rand(0, TAU) };
  }

  function ensureCoin() {
    if (coins.length || coinCooldown > 0) return;
    const cands = [];
    for (const p of platforms) {
      if (p.broken) continue;
      const sy = p.y - camY;
      if (sy < 70 || sy > H - 70) continue;
      const cx = p.x + p.w / 2;
      const cy = p.y - 36;
      if (Math.abs(cx - player.x) < 60 && Math.abs(cy - player.y) < 100) continue;
      cands.push({ x: cx, y: cy });
    }
    if (!cands.length) return;
    const c = cands[(Math.random() * cands.length) | 0];
    coins.push(makeCoin(clamp(c.x, 16, W - 16), c.y));
  }

  function reset() {
    platforms = [];
    particles = [];
    coins = [];
    coinsCollected = 0;
    lastCoinsShown = -1;
    coinCooldown = 0;
    camY = 0;
    shake = 0;
    score = 0;
    maxClimb = 0;
    runStartBest = best;
    lastScoreShown = -1;
    lastBestShown = -1;
    ruslanUnlockedNow = false;

    player.x = W / 2;
    player.y = H - 150;
    player.vx = 0;
    player.vy = 0;
    player.tilt = 0;
    player.squash = 0;
    player.blinkT = 2.4;
    player.blinkDur = 0;
    player.blinkAmt = 0;

    const base = makePlatform(W / 2 - 42, H - 100, 'normal', { w: 84 });
    platforms.push(base);
    startFeetY = base.y;

    let y = base.y;
    let prevCenter = W / 2;
    for (let i = 0; i < 7; i++) {
      y -= rand(70, 100);
      const p = spawnNextPlatform(y, prevCenter, 0);
      platforms.push(p);
      prevCenter = p.baseX + p.w / 2;
    }
    updateScoreHUD(true);
    updateCoinHUD(true);
    updateMenuBest();
    ensureCoin();
  }

  function initMenu() {
    menuPlatforms = [
      makePlatform(W / 2 - 46, H * 0.78, 'normal', { w: 92 }),
      makePlatform(28, H * 0.60, 'move', { w: 64, amp: 22, speed: 1.1, phase: 0 }),
      makePlatform(300, H * 0.56, 'normal', { w: 66, spring: true })
    ];
    player.x = W / 2;
    player.y = menuPlatforms[0].y;
    player.vx = 0;
    player.vy = 0;
    player.tilt = 0;
    player.squash = 0.02;
    player.blinkT = 2.2;
    player.blinkDur = 0;
    player.blinkAmt = 0;
  }

  function updateMenuBest() {
    menuBestEl.textContent = best > 0 ? 'Лучший результат: ' + best : '';
  }

  function updateScoreHUD(force) {
    if (score !== lastScoreShown || force) {
      scoreEl.textContent = score;
      lastScoreShown = score;
    }
    if (best !== lastBestShown || force) {
      bestChip.textContent = 'Рекорд: ' + best;
      lastBestShown = best;
    }
  }

  function updateCoinHUD(force) {
    if (totalCoins !== lastCoinsShown || force) {
      coinCountEl.textContent = totalCoins;
      lastCoinsShown = totalCoins;
    }
  }

  // ---------- particles ----------
  function spawnDust(x, y) {
    for (let i = 0; i < 6; i++) {
      const life = 0.35;
      particles.push({
        x: x + rand(-14, 14), y: y + rand(-2, 2),
        vx: rand(-70, 70), vy: rand(-50, 5),
        life: life, maxLife: life,
        size: rand(2, 4.5),
        color: '185,180,170',
        gravity: 260, shape: 'circle', rot: 0, vr: 0
      });
    }
  }

  const SPARK_COLORS = ['255,215,94', '255,138,92', '122,215,255', '184,255,122', '255,120,180'];
  function spawnSparkles(x, y) {
    for (let i = 0; i < 14; i++) {
      const a = rand(0, TAU), sp = rand(80, 260);
      const life = rand(0.4, 0.7);
      particles.push({
        x: x, y: y - 6,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80,
        life: life, maxLife: life,
        size: rand(2, 4.5),
        color: SPARK_COLORS[(Math.random() * SPARK_COLORS.length) | 0],
        gravity: 500, shape: 'star', rot: rand(0, TAU), vr: rand(-8, 8)
      });
    }
  }

  function spawnDebris(p) {
    for (let i = 0; i < 9; i++) {
      const life = rand(0.5, 0.9);
      particles.push({
        x: p.x + rand(0, p.w), y: p.y + rand(0, p.h),
        vx: rand(-130, 130), vy: rand(-280, -60),
        life: life, maxLife: life,
        size: rand(3, 7),
        color: '217,154,78',
        gravity: 1500, shape: 'rect', rot: rand(0, TAU), vr: rand(-10, 10)
      });
    }
  }

  function spawnCoinBurst(x, y) {
    for (let i = 0; i < 8; i++) {
      const a = rand(0, TAU), sp = rand(60, 180);
      const life = rand(0.35, 0.55);
      particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: life, maxLife: life,
        size: rand(1.8, 3.5),
        color: '255,199,64',
        gravity: 420, shape: 'star', rot: rand(0, TAU), vr: rand(-8, 8)
      });
    }
    const life = 0.7;
    particles.push({
      x: x, y: y - 8,
      vx: 0, vy: -46,
      life: life, maxLife: life,
      size: 17,
      color: '214,150,26',
      gravity: 0, shape: 'text', text: '+1', rot: 0, vr: 0
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const q = particles[i];
      q.life -= dt;
      if (q.life <= 0) { particles.splice(i, 1); continue; }
      q.vy += q.gravity * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (q.vr) q.rot += q.vr * dt;
    }
  }

  // ---------- input ----------
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.left = true; e.preventDefault(); }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.right = true; e.preventDefault(); }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (e.target instanceof Element && e.target.closest('button')) return;
      if (state === 'menu' || state === 'over') { e.preventDefault(); startGame(); }
    }
    if (e.code === 'Escape' && state === 'shop') { e.preventDefault(); closeShop(); }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  });

  function pointerDir(e) {
    const rect = canvas.getBoundingClientRect();
    return (e.clientX - rect.left) < rect.width / 2 ? -1 : 1;
  }
  function updateTouchDir() {
    let d = 0;
    for (const v of pointers.values()) d = v;
    touchDir = d;
  }

  stage.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Element && e.target.closest('button')) return;
    if (state !== 'play') return;
    e.preventDefault();
    pointers.set(e.pointerId, pointerDir(e));
    updateTouchDir();
  });
  window.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, pointerDir(e));
    updateTouchDir();
  });
  window.addEventListener('pointerup', (e) => { pointers.delete(e.pointerId); updateTouchDir(); });
  window.addEventListener('pointercancel', (e) => { pointers.delete(e.pointerId); updateTouchDir(); });
  stage.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- game logic ----------
  function updateBlink(dt) {
    if (player.blinkDur > 0) {
      player.blinkDur -= dt;
      player.blinkAmt = Math.sin(clamp(player.blinkDur / 0.14, 0, 1) * Math.PI);
      if (player.blinkDur <= 0) player.blinkAmt = 0;
    } else {
      player.blinkT -= dt;
      if (player.blinkT <= 0) {
        player.blinkT = rand(2.4, 5.5);
        player.blinkDur = 0.14;
      }
    }
  }

  function breakPlatform(p) {
    p.broken = true;
    p.dvx = rand(-40, 40);
    p.dvy = 60;
    spawnDebris(p);
    playBreak();
    shake = Math.min(8, shake + 3);
  }

  function generatePlatforms() {
    if (!platforms.length) return;
    let top = platforms[0];
    for (const p of platforms) if (p.y < top.y) top = p;
    const diff = Math.min(1, maxClimb / 9000);
    while (top.y > camY - 160) {
      const gap = rand(72, 100) + diff * 16;
      const y = top.y - gap;
      const p = spawnNextPlatform(y, top.baseX + top.w / 2, diff);
      platforms.push(p);
      top = p;
    }
  }

  function updatePlay(dt) {
    for (const p of platforms) {
      if (p.type === 'move' && !p.broken) {
        p.x = p.baseX + Math.sin(time * p.speed + p.phase) * p.amp;
      }
      if (p.springAnim > 0) p.springAnim = Math.max(0, p.springAnim - dt * 4);
      if (p.broken) {
        p.dvy += 1600 * dt;
        p.dx += p.dvx * dt;
        p.dy += p.dvy * dt;
        p.rot += dt * 6;
        p.alpha -= dt * 1.1;
      }
    }

    let dir = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
    if (dir === 0) dir = touchDir;
    const target = dir * MOVE_SPEED;
    player.vx += (target - player.vx) * Math.min(1, dt * 14);
    player.x += player.vx * dt;

    const half = PLAYER_W / 2;
    if (player.x < -half) player.x = W + half;
    else if (player.x > W + half) player.x = -half;

    player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt);
    const prevY = player.y;
    player.y += player.vy * dt;

    if (player.vy > 0) {
      let land = null;
      for (const p of platforms) {
        if (p.broken) continue;
        if (prevY <= p.y + 1 && player.y >= p.y && player.x > p.x - 10 && player.x < p.x + p.w + 10) {
          if (!land || p.y < land.y) land = p;
        }
      }
      if (land) {
        player.y = land.y - (land.spring ? 14 : 0);
        player.vy = land.spring ? SPRING_V : JUMP_V;
        player.squash = land.spring ? 0.30 : 0.22;
        if (land.spring) {
          land.springAnim = 1;
          playSpring();
          spawnSparkles(player.x, player.y);
        } else {
          playJump();
          spawnDust(player.x, player.y);
        }
        if (land.type === 'break') breakPlatform(land);
      }
    }

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      if (c.y - camY > H + 30) { coins.splice(i, 1); continue; }
      const nx = clamp(c.x, player.x - 18, player.x + 18);
      const ny = clamp(c.y, player.y - 58, player.y);
      const dx = c.x - nx;
      const dy = c.y - ny;
      if (dx * dx + dy * dy < 289) {
        coins.splice(i, 1);
        coinsCollected++;
        totalCoins++;
        saveProgress();
        coinCooldown = 0.5;
        updateCoinHUD(false);
        playCoin();
        spawnCoinBurst(c.x, c.y);
      }
    }

    const targetCam = player.y - H * 0.42;
    if (targetCam < camY) camY = targetCam;

    const climbed = Math.max(0, startFeetY - player.y);
    if (climbed > maxClimb) maxClimb = climbed;
    const mult = selectedChar === 'ksusha' ? 2 : selectedChar === 'ruslan' ? 10 : 1;
    score = Math.floor(maxClimb / 10) * mult;
    if (score > best) best = score;
    if (!ownedChars.ruslan && best >= 7500) {
      ownedChars.ruslan = true;
      ruslanUnlockedNow = true;
      saveProgress();
      playUnlock();
    }
    updateScoreHUD(false);

    generatePlatforms();
    platforms = platforms.filter((p) => p.y - camY < H + 240 && p.alpha > 0);

    if (coinCooldown > 0) coinCooldown -= dt;
    ensureCoin();

    updateBlink(dt);

    const tiltTarget = clamp(player.vx / 430, -1, 1) * 0.16;
    player.tilt += (tiltTarget - player.tilt) * Math.min(1, dt * 10);
    player.squash += (0 - player.squash) * Math.min(1, dt * 8);

    if (shake > 0) shake = Math.max(0, shake - dt * 30);

    if (player.y - camY > H + 120) gameOver();
  }

  function updateMenu(dt) {
    updateBlink(dt);
    player.squash = 0.02 + Math.sin(time * 2.1) * 0.012;
    player.tilt = Math.sin(time * 0.9) * 0.03;
    for (const p of menuPlatforms) {
      if (p.type === 'move') p.x = p.baseX + Math.sin(time * p.speed + p.phase) * p.amp;
      if (p.spring) p.springAnim = 0.15 + 0.15 * Math.sin(time * 1.6);
    }
  }

  // ---------- flow ----------
  function startGame() {
    ensureAudio();
    reset();
    state = 'play';
    startScreen.classList.add('hidden');
    overScreen.classList.add('hidden');
    shopScreen.classList.add('hidden');
    scoreEl.classList.remove('hidden');
    bestChip.classList.remove('hidden');
    coinChip.classList.remove('hidden');
    updateScoreHUD(true);
    updateCoinHUD(true);
    lastTime = performance.now();
  }

  function gameOver() {
    state = 'over';
    const isRecord = score > runStartBest && score > 0;
    if (score > best) best = score;
    try { localStorage.setItem('dj_best', String(best)); } catch (e) {}
    finalScoreEl.textContent = score;
    finalCoinsEl.textContent = coinsCollected;
    finalTotalEl.textContent = totalCoins;
    bestLineEl.textContent = isRecord ? 'Новый рекорд!' : 'Рекорд: ' + best;
    bestLineEl.classList.toggle('record', isRecord);
    unlockLine.classList.toggle('hidden', !ruslanUnlockedNow);
    bestChip.textContent = 'Рекорд: ' + best;
    saveProgress();
    scoreEl.classList.add('hidden');
    bestChip.classList.add('hidden');
    coinChip.classList.add('hidden');
    overScreen.classList.remove('hidden');
    updateMenuBest();
    playGameOver();
    if (navigator.vibrate) navigator.vibrate(120);
  }

  function goToMenu() {
    state = 'menu';
    overScreen.classList.add('hidden');
    shopScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
    coinChip.classList.remove('hidden');
    updateCoinHUD(true);
    updateMenuBest();
    initMenu();
  }

  // ---------- shop ----------
  function updateShopUI() {
    shopCoinsEl.textContent = totalCoins;
    for (const key in charBtns) {
      const card = charCards[key];
      const btn = charBtns[key];
      card.classList.toggle('selected', selectedChar === key);
      btn.classList.remove('owned', 'selected', 'locked');
      if (selectedChar === key) {
        btn.textContent = 'Выбран';
        btn.disabled = true;
        btn.classList.add('selected');
      } else if (ownedChars[key]) {
        btn.textContent = 'Выбрать';
        btn.disabled = false;
        btn.classList.add('owned');
      } else if (key === 'ruslan') {
        btn.textContent = '7500 очков';
        btn.disabled = true;
        btn.classList.add('locked');
      } else {
        btn.innerHTML = PRICES[key] + ' <span class="coin-ico small"></span>';
        btn.disabled = totalCoins < PRICES[key];
        if (btn.disabled) btn.classList.add('locked');
      }
    }
  }

  function renderShopPreviews() {
    for (const key in charPreviews) {
      const cv = charPreviews[key];
      const pctx = cv.getContext('2d');
      pctx.setTransform(1, 0, 0, 1, 0, 0);
      pctx.clearRect(0, 0, cv.width, cv.height);
      pctx.setTransform(2, 0, 0, 2, 0, 0);
      const saved = ctx;
      ctx = pctx;
      rr(9, 102, 70, 7, 3.5);
      ctx.fillStyle = '#4cb83e';
      ctx.fill();
      drawCharacter(44, 102, 0.6, {
        t: time, blink: player.blinkAmt, idle: true, character: key
      });
      ctx = saved;
    }
  }

  function openShop(from) {
    ensureAudio();
    shopReturn = from;
    state = 'shop';
    startScreen.classList.add('hidden');
    overScreen.classList.add('hidden');
    coinChip.classList.add('hidden');
    shopScreen.classList.remove('hidden');
    updateShopUI();
  }

  function closeShop() {
    shopScreen.classList.add('hidden');
    if (shopReturn === 'over') {
      state = 'over';
      overScreen.classList.remove('hidden');
    } else {
      state = 'menu';
      startScreen.classList.remove('hidden');
      coinChip.classList.remove('hidden');
      updateCoinHUD(true);
      initMenu();
    }
  }

  function handleCharClick(key) {
    if (key === 'ruslan' && !ownedChars.ruslan) return;
    if (!ownedChars[key]) {
      if (totalCoins < PRICES[key]) return;
      totalCoins -= PRICES[key];
      ownedChars[key] = true;
      selectedChar = key;
      saveProgress();
      playCoin();
      updateCoinHUD(true);
    } else {
      if (selectedChar === key) return;
      selectedChar = key;
      saveProgress();
      playJump();
    }
    finalTotalEl.textContent = totalCoins;
    updateShopUI();
  }

  document.getElementById('playBtn').addEventListener('click', startGame);
  document.getElementById('retryBtn').addEventListener('click', startGame);
  shopBtn.addEventListener('click', () => openShop('menu'));
  overMenuBtn.addEventListener('click', goToMenu);
  shopCloseBtn.addEventListener('click', closeShop);
  charBtns.dima.addEventListener('click', () => handleCharClick('dima'));
  charBtns.ksusha.addEventListener('click', () => handleCharClick('ksusha'));
  charBtns.ruslan.addEventListener('click', () => handleCharClick('ruslan'));

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    try { localStorage.setItem('dj_muted', muted ? '1' : '0'); } catch (e) {}
    updateMuteUI();
    ensureAudio();
    if (!muted) playJump();
  });

  document.addEventListener('visibilitychange', () => {
    lastTime = performance.now();
    if (document.hidden) {
      keys.left = false;
      keys.right = false;
      pointers.clear();
      touchDir = 0;
    }
  });

  // ---------- drawing helpers ----------
  const clouds = [
    { x: 55, y: 90, s: 1.0, a: 0.05 },
    { x: 315, y: 230, s: 1.35, a: 0.04 },
    { x: 120, y: 400, s: 0.85, a: 0.055 },
    { x: 340, y: 540, s: 1.1, a: 0.035 },
    { x: 40, y: 650, s: 1.25, a: 0.045 }
  ];

  function drawCloud(x, y, s, a) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(233,240,229,' + a + ')';
    ctx.beginPath();
    ctx.arc(-22, 0, 16, 0, TAU);
    ctx.arc(0, -8, 22, 0, TAU);
    ctx.arc(24, 0, 15, 0, TAU);
    ctx.arc(4, 8, 18, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawStar(x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const ox = Math.cos(a) * r, oy = Math.sin(a) * r;
      const mx = Math.cos(a + Math.PI / 4) * r * 0.28, my = Math.sin(a + Math.PI / 4) * r * 0.28;
      if (i === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
      ctx.lineTo(mx, my);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCoin(x, y, t, scale) {
    const spin = Math.cos(t * 3.1);
    const sx = Math.max(0.14, Math.abs(spin));
    const bob = Math.sin(t * 2.3) * 2.2;
    const sc = scale || 1;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(sx * sc, sc);
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, TAU);
    ctx.fillStyle = 'rgba(255,214,90,.16)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, TAU);
    const g = ctx.createRadialGradient(-3, -4, 1.5, 0, 0, 11);
    g.addColorStop(0, '#fff2a8');
    g.addColorStop(0.45, '#ffd34d');
    g.addColorStop(0.8, '#f0ac26');
    g.addColorStop(1, '#d18f16');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#b87a14';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.strokeStyle = 'rgba(184,122,20,.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(184,122,20,.78)';
    drawStar(0, 0.5, 4.2, 0);
    ctx.beginPath();
    ctx.ellipse(-3, -3.8, 3, 1.8, -0.6, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.fill();
    ctx.restore();
  }

  function drawCoins() {
    for (const c of coins) {
      const y = c.y - camY;
      if (y < -40 || y > H + 40) continue;
      drawCoin(c.x, y, time + c.phase, 1);
    }
  }

  function drawBackground() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#375742');
    g.addColorStop(0.55, '#2d4a37');
    g.addColorStop(1, '#243c2c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const v = ctx.createRadialGradient(W / 2, H * 0.42, 140, W / 2, H * 0.5, 470);
    v.addColorStop(0, 'rgba(255,255,255,.035)');
    v.addColorStop(1, 'rgba(0,0,0,.22)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);

    const gs = 34;
    const offY = mod(-camY * 0.55, gs);
    ctx.strokeStyle = 'rgba(228,238,223,.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0.5; x <= W; x += gs) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = -gs; y <= H + gs; y += gs) {
      const yy = y + offY;
      ctx.moveTo(0, yy);
      ctx.lineTo(W, yy);
    }
    ctx.stroke();

    for (const c of clouds) {
      const sy = mod(c.y + (-camY) * 0.32, H + 260) - 130;
      drawCloud(c.x, sy, c.s, c.a);
    }
  }

  function drawParticles() {
    for (const q of particles) {
      const a = Math.max(0, q.life / q.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(' + q.color + ',1)';
      const y = q.y - camY;
      if (q.shape === 'rect') {
        ctx.save();
        ctx.translate(q.x, y);
        ctx.rotate(q.rot);
        ctx.fillRect(-q.size / 2, -q.size / 2, q.size, q.size * 0.7);
        ctx.restore();
      } else if (q.shape === 'star') {
        drawStar(q.x, y, q.size * (0.5 + a * 0.5) * 1.6, q.rot);
      } else if (q.shape === 'text') {
        ctx.save();
        ctx.font = '700 ' + q.size + 'px "Comic Sans MS", "Segoe Print", cursive';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(q.text, q.x, y);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(q.x, y, q.size * a + 0.5, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawPlatform(p) {
    let x = p.x, y = p.y - camY;
    const w = p.w, h = p.h;
    if (p.broken) { x += p.dx; y += p.dy; }
    if (y < -80 || y > H + 80) return;

    ctx.save();
    if (p.broken) {
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(p.rot);
      ctx.translate(-w / 2, -h / 2);
      x = 0;
      y = 0;
    }

    let topC, botC, lineC, hlC;
    if (p.type === 'move') { topC = '#8fd9ff'; botC = '#3ba7e6'; lineC = '#2b7ba8'; hlC = '#d9f4ff'; }
    else if (p.type === 'break') { topC = '#f0c078'; botC = '#cf8f45'; lineC = '#9a6424'; hlC = '#ffe2b0'; }
    else { topC = '#9fe376'; botC = '#4cb83e'; lineC = '#2e7d2a'; hlC = '#dcffc0'; }

    rr(x, y, w, h, 7);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, topC);
    g.addColorStop(1, botC);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = lineC;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 7, y + 3.5);
    ctx.lineTo(x + w - 7, y + 3.5);
    ctx.strokeStyle = hlC;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (p.type === 'break' && !p.broken) {
      ctx.strokeStyle = 'rgba(130,80,25,.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.35, y + 1);
      ctx.lineTo(x + w * 0.45, y + 6);
      ctx.lineTo(x + w * 0.38, y + 10);
      ctx.moveTo(x + w * 0.6, y + 1);
      ctx.lineTo(x + w * 0.55, y + 7);
      ctx.stroke();
    }

    if (p.spring && !p.broken) {
      const cx = x + w / 2;
      const squash = p.springAnim || 0;
      const coilH = 15 * (1 - squash * 0.55);
      const coilTop = y - coilH;
      ctx.strokeStyle = '#8e8e99';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      const coils = 4;
      ctx.moveTo(cx - 6, y);
      for (let i = 1; i <= coils; i++) {
        const t = i / coils;
        ctx.lineTo(cx + (i % 2 === 0 ? -6 : 6), y - coilH * t);
      }
      ctx.stroke();
      rr(cx - 10, coilTop - 5, 20, 7, 3.5);
      ctx.fillStyle = '#ff6b6b';
      ctx.fill();
      ctx.strokeStyle = '#c43f3f';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 6, coilTop - 2);
      ctx.lineTo(cx + 6, coilTop - 2);
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMenuDecor() {
    const spots = [
      [70, 150, 0.0], [330, 330, 1.3], [60, 480, 2.1],
      [300, 620, 0.7], [200, 260, 1.7], [350, 180, 2.6]
    ];
    for (const sp of spots) {
      const a = 0.10 + 0.10 * (0.5 + 0.5 * Math.sin(time * 1.8 + sp[2]));
      ctx.fillStyle = 'rgba(238,244,233,' + a + ')';
      drawStar(sp[0], sp[1], 7, time * 0.4 + sp[2]);
    }
  }

  // ---------- character ----------
  const KNIT_OUTLINE = '#5c5954';

  function drawEar(side, wob) {
    ctx.save();
    ctx.translate(side * 27, -136);
    ctx.rotate(wob * side);
    ctx.beginPath();
    ctx.arc(0, 0, 15.5, 0, TAU);
    const g = ctx.createRadialGradient(-4, -6, 2, 0, 0, 17);
    g.addColorStop(0, '#a3a09b');
    g.addColorStop(1, '#7b7873');
    ctx.fillStyle = g;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(side * 0.5, 1, 9, 0, TAU);
    ctx.fillStyle = '#6d6a65';
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,67,62,.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(side * 0.5, 1, 8.6, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = 'rgba(52,50,46,.4)';
    ctx.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(side * 0.5 + i * 3.3, -9);
      ctx.quadraticCurveTo(side * 0.5 + i * 3.7, 1, side * 0.5 + i * 3.3, 11);
      ctx.stroke();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(0, 0, 15.5, 0, TAU);
    ctx.strokeStyle = KNIT_OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-4, -5, 10.5, Math.PI * 1.02, Math.PI * 1.42);
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
  }

  function drawEye(x, y, blink) {
    const open = 1 - blink;
    ctx.save();
    ctx.translate(x, y);
    if (open < 0.16) {
      ctx.beginPath();
      ctx.moveTo(-7.5, 1.5);
      ctx.quadraticCurveTo(0, 6.5, 7.5, 1.5);
      ctx.strokeStyle = '#3a241b';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8.5, -1);
      ctx.quadraticCurveTo(-6.5, 3, -4, 4.5);
      ctx.strokeStyle = 'rgba(169,90,79,.75)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.scale(1, open);

    ctx.beginPath();
    ctx.ellipse(0, 0, 8.3, 9.1, 0, 0, TAU);
    const ig = ctx.createRadialGradient(-2.6, -3.4, 1.2, 0, 0, 10);
    ig.addColorStop(0, '#7d5440');
    ig.addColorStop(0.5, '#43281c');
    ig.addColorStop(1, '#1c0f09');
    ctx.fillStyle = ig;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 0, 8.6, 9.4, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.strokeStyle = '#a4584a';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-2.9, -3.6, 3.0, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2.8, 3.1, 1.55, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1.3, -5.7, 1.0, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 2.6, 5.4, 5.0, 0, Math.PI * 0.18, Math.PI * 0.82);
    ctx.strokeStyle = 'rgba(255,190,160,.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawLeg(side, rot) {
    ctx.save();
    ctx.translate(side * 7.5, -38);
    ctx.rotate(rot);
    rr(-6, 0, 12, 32, 5.5);
    const g = ctx.createLinearGradient(0, 0, 0, 32);
    g.addColorStop(0, '#1e1e26');
    g.addColorStop(1, '#131319');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#0e0e12';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(side * 2.5, 32, 11.5, 5.5, 0, 0, TAU);
    ctx.fillStyle = '#0c0c10';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * 2.5 - 2, 30.5, 5.5, 2, 0, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fill();
    ctx.restore();
  }

  function drawTorso() {
    ctx.beginPath();
    ctx.moveTo(-17, -66);
    ctx.quadraticCurveTo(-20, -66, -20.5, -60);
    ctx.lineTo(-16, -43);
    ctx.quadraticCurveTo(-15.5, -37, -9, -37);
    ctx.lineTo(9, -37);
    ctx.quadraticCurveTo(15.5, -37, 16, -43);
    ctx.lineTo(20.5, -60);
    ctx.quadraticCurveTo(20, -66, 17, -66);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -68, 0, -36);
    g.addColorStop(0, '#303038');
    g.addColorStop(1, '#191920');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#111116';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-8.5, -66.5);
    ctx.lineTo(8.5, -66.5);
    ctx.lineTo(4, -55);
    ctx.lineTo(0, -50);
    ctx.lineTo(-4, -55);
    ctx.closePath();
    ctx.fillStyle = '#f1eee7';
    ctx.fill();

    ctx.fillStyle = '#e6e2d9';
    ctx.beginPath();
    ctx.moveTo(-8.5, -66.5);
    ctx.lineTo(-2.4, -62.5);
    ctx.lineTo(-8, -57);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8.5, -66.5);
    ctx.lineTo(2.4, -62.5);
    ctx.lineTo(8, -57);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0b0b0f';
    ctx.beginPath();
    ctx.moveTo(-2.8, -63.5);
    ctx.lineTo(2.8, -63.5);
    ctx.lineTo(3.6, -59.2);
    ctx.lineTo(-3.6, -59.2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-3.4, -58.2);
    ctx.lineTo(3.4, -58.2);
    ctx.lineTo(2.4, -50.5);
    ctx.lineTo(0, -46.5);
    ctx.lineTo(-2.4, -50.5);
    ctx.closePath();
    ctx.fillStyle = '#0e0e13';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-1.4, -57.5);
    ctx.lineTo(0.2, -57.5);
    ctx.lineTo(-0.4, -50);
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,.09)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-17.5, -64.5);
    ctx.lineTo(-6.5, -49);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(17.5, -64.5);
    ctx.lineTo(6.5, -49);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0.8, -45.5, 1.1, 0, TAU);
    ctx.fillStyle = '#4a4a55';
    ctx.fill();
  }

  function drawArm(side, lift) {
    ctx.save();
    ctx.translate(side * 18, -62);
    ctx.rotate(-side * (0.1 + lift));
    rr(-4.6, 0, 9.2, 23, 4.6);
    const g = ctx.createLinearGradient(0, 0, 0, 23);
    g.addColorStop(0, '#282830');
    g.addColorStop(1, '#17171d');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#101015';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    rr(-4.9, 18.5, 9.8, 4.8, 2.2);
    ctx.fillStyle = '#0f0f14';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 26, 4.3, 0, TAU);
    ctx.fillStyle = '#f3cdb8';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,70,50,.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawHead(t, earWob, blink, idle) {
    drawEar(-1, earWob);
    drawEar(1, -earWob);

    ctx.beginPath();
    ctx.ellipse(0, -102, 35, 41, 0, 0, TAU);
    const hg = ctx.createRadialGradient(-11, -120, 5, 0, -102, 54);
    hg.addColorStop(0, '#a5a29c');
    hg.addColorStop(0.55, '#8f8c86');
    hg.addColorStop(1, '#777470');
    ctx.fillStyle = hg;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -102, 35, 41, 0, 0, TAU);
    ctx.clip();

    for (let i = -4; i <= 4; i++) {
      const xb = i * 7.4;
      ctx.beginPath();
      ctx.moveTo(xb * 0.55, -143);
      ctx.quadraticCurveTo(xb * 1.28, -102, xb * 0.78, -61);
      ctx.strokeStyle = 'rgba(72,69,64,.42)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xb * 0.55 + 2.1, -143);
      ctx.quadraticCurveTo(xb * 1.28 + 2.1, -102, xb * 0.78 + 2.1, -61);
      ctx.strokeStyle = 'rgba(255,255,255,.09)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.lineWidth = 1.2;
    for (let row = 0; row < 7; row++) {
      const yy = -138 + row * 12;
      ctx.beginPath();
      ctx.moveTo(-32, yy);
      ctx.quadraticCurveTo(0, yy + 4.5, 32, yy);
      ctx.stroke();
    }

    const sh = ctx.createLinearGradient(0, -82, 0, -60);
    sh.addColorStop(0, 'rgba(45,42,38,0)');
    sh.addColorStop(1, 'rgba(45,42,38,.4)');
    ctx.fillStyle = sh;
    ctx.fillRect(-38, -84, 76, 25);

    ctx.beginPath();
    ctx.moveTo(-26, -68);
    ctx.quadraticCurveTo(0, -60, 26, -68);
    ctx.strokeStyle = 'rgba(70,67,62,.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.ellipse(0, -102, 35, 41, 0, 0, TAU);
    ctx.strokeStyle = KNIT_OUTLINE;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    const fy = -102, fw = 56, fh = 27;
    rr(-fw / 2, fy - fh / 2, fw, fh, fh / 2);
    const fg = ctx.createLinearGradient(0, fy - fh / 2, 0, fy + fh / 2);
    fg.addColorStop(0, '#efc6b1');
    fg.addColorStop(0.55, '#f7d9c7');
    fg.addColorStop(1, '#f1cdb9');
    ctx.fillStyle = fg;
    ctx.fill();

    ctx.save();
    rr(-fw / 2, fy - fh / 2, fw, fh, fh / 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(150,90,70,.16)';
    ctx.fillRect(-fw / 2, fy - fh / 2, fw, 4.5);
    const bl = ctx.createRadialGradient(-19, fy + 5.5, 1, -19, fy + 5.5, 9);
    bl.addColorStop(0, 'rgba(238,140,130,.32)');
    bl.addColorStop(1, 'rgba(238,140,130,0)');
    ctx.fillStyle = bl;
    ctx.beginPath();
    ctx.arc(-19, fy + 5.5, 9, 0, TAU);
    ctx.fill();
    const br = ctx.createRadialGradient(19, fy + 5.5, 1, 19, fy + 5.5, 9);
    br.addColorStop(0, 'rgba(238,140,130,.32)');
    br.addColorStop(1, 'rgba(238,140,130,0)');
    ctx.fillStyle = br;
    ctx.beginPath();
    ctx.arc(19, fy + 5.5, 9, 0, TAU);
    ctx.fill();
    ctx.restore();

    rr(-fw / 2, fy - fh / 2, fw, fh, fh / 2);
    ctx.strokeStyle = '#5f5c57';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    drawEye(-13.5, fy + 0.5, blink);
    drawEye(13.5, fy + 0.5, blink);

    ctx.strokeStyle = 'rgba(78,60,52,.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-19.5, fy - 11.5);
    ctx.quadraticCurveTo(-15, fy - 13.2, -8.5, fy - 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(19.5, fy - 11.5);
    ctx.quadraticCurveTo(15, fy - 13.2, 8.5, fy - 12);
    ctx.stroke();
  }

  // ---------- Ксюша ----------
  const KS_HAIR_HI = '#f8e6ab';
  const KS_HAIR = '#ecc86c';
  const KS_HAIR_SH = '#d3a63f';

  function drawKsushaBackHair(t) {
    const sway = Math.sin(t * 1.7) * 0.8;
    ctx.save();
    ctx.translate(sway, 0);
    const g = ctx.createLinearGradient(0, -156, 0, -48);
    g.addColorStop(0, KS_HAIR_HI);
    g.addColorStop(0.5, KS_HAIR);
    g.addColorStop(1, KS_HAIR_SH);
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.ellipse(0, -112, 45, 44, 0, 0, TAU);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-44, -116);
    ctx.bezierCurveTo(-48, -94, -45, -66, -38, -52);
    ctx.quadraticCurveTo(-33, -44, -22, -48);
    ctx.quadraticCurveTo(-10, -53, 0, -53);
    ctx.quadraticCurveTo(10, -53, 22, -48);
    ctx.quadraticCurveTo(33, -44, 38, -52);
    ctx.bezierCurveTo(45, -66, 48, -94, 44, -116);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawKsushaFrontHair(t) {
    const sway = Math.sin(t * 1.7) * 0.5;
    ctx.save();
    ctx.translate(sway, 0);
    const g = ctx.createLinearGradient(0, -150, 0, -84);
    g.addColorStop(0, KS_HAIR_HI);
    g.addColorStop(0.6, KS_HAIR);
    g.addColorStop(1, KS_HAIR_SH);
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.moveTo(-33, -118);
    ctx.bezierCurveTo(-40, -136, -26, -150, 0, -150);
    ctx.bezierCurveTo(26, -150, 40, -136, 33, -118);
    ctx.bezierCurveTo(29, -127, 22, -128, 15, -124);
    ctx.bezierCurveTo(9, -132, 5, -135, 0, -135);
    ctx.bezierCurveTo(-5, -135, -9, -132, -15, -124);
    ctx.bezierCurveTo(-22, -128, -29, -127, -33, -118);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-32, -126);
    ctx.bezierCurveTo(-40, -114, -40, -98, -34, -86);
    ctx.bezierCurveTo(-31, -90, -30, -102, -28, -118);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(32, -126);
    ctx.bezierCurveTo(40, -114, 40, -98, 34, -86);
    ctx.bezierCurveTo(31, -90, 30, -102, 28, -118);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(-13, -136, 12, 4.5, -0.45, 0, TAU);
    ctx.fillStyle = 'rgba(255,250,220,.5)';
    ctx.fill();
    ctx.restore();
  }

  function drawKsushaEye(x, y, blink) {
    const open = 1 - blink;
    ctx.save();
    ctx.translate(x, y);
    if (open < 0.16) {
      ctx.strokeStyle = '#4a2c17';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7.5, 0);
      ctx.quadraticCurveTo(0, 4.6, 7.5, 0);
      ctx.stroke();
      const dir = x < 0 ? -1 : 1;
      ctx.beginPath();
      ctx.moveTo(dir * 7.5, 0);
      ctx.lineTo(dir * 10, -2.4);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.scale(1, open);

    ctx.beginPath();
    ctx.ellipse(0, 0, 8.4, 9.6, 0, 0, TAU);
    ctx.fillStyle = '#fffaf2';
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 0.6, 7.7, 8.9, 0, 0, TAU);
    const ig = ctx.createRadialGradient(-2.4, -2.6, 1.2, 0, 0.6, 9.8);
    ig.addColorStop(0, '#a8703c');
    ig.addColorStop(0.45, '#6f451f');
    ig.addColorStop(1, '#2f1a0b');
    ctx.fillStyle = ig;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 0.8, 3.4, 4.6, 0, 0, TAU);
    ctx.fillStyle = 'rgba(30,16,7,.85)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-2.8, -3.2, 2.9, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2.6, 3.2, 1.5, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1.6, -5.4, 1, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, -0.4, 8.6, 9.8, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = '#4a2c17';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    const dir = x < 0 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(dir * 7.4, -3.4);
    ctx.quadraticCurveTo(dir * 10.6, -5.4, dir * 11.4, -7.8);
    ctx.strokeStyle = '#4a2c17';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();
  }

  function drawKsushaHead(t, blink) {
    ctx.beginPath();
    ctx.ellipse(0, -105, 30, 35, 0, 0, TAU);
    const fg = ctx.createRadialGradient(-9, -118, 4, 0, -105, 46);
    fg.addColorStop(0, '#ffe7d6');
    fg.addColorStop(0.6, '#f9d4bf');
    fg.addColorStop(1, '#efc1aa');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(175,115,90,.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    for (const side of [-1, 1]) {
      const bl = ctx.createRadialGradient(side * 19, -93, 1, side * 19, -93, 8.5);
      bl.addColorStop(0, 'rgba(244,150,140,.4)');
      bl.addColorStop(1, 'rgba(244,150,140,0)');
      ctx.fillStyle = bl;
      ctx.beginPath();
      ctx.arc(side * 19, -93, 8.5, 0, TAU);
      ctx.fill();
    }

    ctx.strokeStyle = '#c2914f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-20, -115.5);
    ctx.quadraticCurveTo(-14, -119, -8, -116.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(20, -115.5);
    ctx.quadraticCurveTo(14, -119, 8, -116.5);
    ctx.stroke();

    drawKsushaEye(-13.5, -103, blink);
    drawKsushaEye(13.5, -103, blink);

    ctx.strokeStyle = 'rgba(195,135,110,.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-1.2, -95.5);
    ctx.quadraticCurveTo(0.4, -94, 1.4, -95.5);
    ctx.stroke();

    ctx.strokeStyle = '#b85a52';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4.5, -88.5);
    ctx.quadraticCurveTo(0, -84.5, 4.5, -88.5);
    ctx.stroke();
  }

  function drawKsushaLeg(side, rot) {
    ctx.save();
    ctx.translate(side * 7.5, -40);
    ctx.rotate(rot);

    rr(-5.2, 0, 10.4, 24, 5);
    const g = ctx.createLinearGradient(0, 0, 0, 24);
    g.addColorStop(0, '#f8d7c3');
    g.addColorStop(1, '#efc2aa');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(175,115,90,.3)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    rr(-5.6, 20, 11.2, 16, 4.5);
    const sg = ctx.createLinearGradient(0, 20, 0, 36);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(1, '#e9e5db');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = '#c7c1b4';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(180,172,155,.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5.2, 22.5);
    ctx.lineTo(5.2, 22.5);
    ctx.stroke();

    ctx.fillStyle = '#9a9488';
    ctx.beginPath();
    ctx.arc(side * 1.4, 26.5, 1.15, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * 1.4, 31, 1.15, 0, TAU);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(side * 2.2, 36, 11.5, 5.4, 0, 0, TAU);
    const wg = ctx.createLinearGradient(0, 31, 0, 41.5);
    wg.addColorStop(0, '#ffffff');
    wg.addColorStop(1, '#e6e2d8');
    ctx.fillStyle = wg;
    ctx.fill();
    ctx.strokeStyle = '#b9b3a6';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(side * 2.2, 39.6, 10.6, 2.1, 0, 0, TAU);
    ctx.fillStyle = '#5a6472';
    ctx.fill();

    ctx.strokeStyle = 'rgba(140,135,120,.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(side * 2.2 - 3, 33.6);
    ctx.lineTo(side * 2.2 + 3, 34.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(side * 2.2 - 3, 35.9);
    ctx.lineTo(side * 2.2 + 3, 34.7);
    ctx.stroke();
    ctx.restore();
  }

  function drawKsushaSkirt() {
    ctx.beginPath();
    ctx.moveTo(-14, -48);
    ctx.lineTo(-27, -26);
    ctx.quadraticCurveTo(0, -21.5, 27, -26);
    ctx.lineTo(14, -48);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -48, 0, -22);
    g.addColorStop(0, '#a03448');
    g.addColorStop(1, '#711f30');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#561526';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(60,14,26,.45)';
    ctx.lineWidth = 1.1;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6.2, -47);
      ctx.lineTo(i * 10.4, -24.5);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(-14, -48);
    ctx.quadraticCurveTo(0, -50.5, 14, -48);
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  function drawKsushaNeck() {
    rr(-5.5, -79, 11, 13, 4);
    ctx.fillStyle = '#f3c9b4';
    ctx.fill();
  }

  function drawKsushaTorso() {
    ctx.beginPath();
    ctx.moveTo(-16, -72);
    ctx.quadraticCurveTo(-20, -70, -20, -63);
    ctx.lineTo(-16, -46);
    ctx.quadraticCurveTo(-15, -42, -8, -42);
    ctx.lineTo(8, -42);
    ctx.quadraticCurveTo(15, -42, 16, -46);
    ctx.lineTo(20, -63);
    ctx.quadraticCurveTo(20, -70, 16, -72);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -74, 0, -42);
    g.addColorStop(0, '#37456b');
    g.addColorStop(1, '#202a47');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#17203a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-9.5, -73);
    ctx.lineTo(9.5, -73);
    ctx.lineTo(0, -51);
    ctx.closePath();
    ctx.fillStyle = '#fdfbf5';
    ctx.fill();

    ctx.fillStyle = '#f1eee5';
    ctx.beginPath();
    ctx.moveTo(-9.5, -73);
    ctx.lineTo(-2, -66);
    ctx.lineTo(-10, -60);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9.5, -73);
    ctx.lineTo(2, -66);
    ctx.lineTo(10, -60);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7e1f2d';
    ctx.beginPath();
    ctx.moveTo(-2.6, -67.5);
    ctx.lineTo(2.6, -67.5);
    ctx.lineTo(3.4, -63.5);
    ctx.lineTo(-3.4, -63.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-3.2, -62.8);
    ctx.lineTo(3.2, -62.8);
    ctx.lineTo(2.2, -56);
    ctx.lineTo(0, -52.5);
    ctx.lineTo(-2.2, -56);
    ctx.closePath();
    ctx.fillStyle = '#8f2434';
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,.2)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-0.8, -62);
    ctx.lineTo(0.4, -62);
    ctx.lineTo(-0.2, -56);
    ctx.stroke();

    ctx.strokeStyle = '#f3f0e8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-9.5, -72.5);
    ctx.lineTo(-3.5, -62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9.5, -72.5);
    ctx.lineTo(3.5, -62);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(243,240,232,.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-15.8, -46.5);
    ctx.quadraticCurveTo(0, -43.5, 15.8, -46.5);
    ctx.stroke();
  }

  function drawKsushaArm(side, lift) {
    ctx.save();
    ctx.translate(side * 17.5, -68);
    ctx.rotate(-side * (0.1 + lift));
    rr(-4.6, 0, 9.2, 21, 4.6);
    const g = ctx.createLinearGradient(0, 0, 0, 21);
    g.addColorStop(0, '#33405f');
    g.addColorStop(1, '#212b46');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#18213a';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    rr(-4.9, 17, 9.8, 4.6, 2.2);
    ctx.fillStyle = '#f5f2ea';
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,150,130,.6)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 24.5, 4.2, 0, TAU);
    ctx.fillStyle = '#f6d3bf';
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,110,85,.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawKsushaBody(t, vy, vx, idle, blink) {
    const moveAmt = clamp(Math.abs(vx) / 240, 0, 1);
    const swing = idle ? 0 : Math.sin(t * 12) * 0.14 * moveAmt;
    const lift = idle
      ? 0.06 + Math.sin(t * 2.1) * 0.02
      : clamp(-vy / 1100, 0, 1) * 0.85 + (vy > 0 ? clamp(vy / 3200, 0, 0.3) : 0);

    drawKsushaBackHair(t);
    drawKsushaLeg(-1, swing);
    drawKsushaLeg(1, -swing);
    drawKsushaSkirt();
    drawKsushaNeck();
    drawKsushaTorso();
    drawKsushaArm(-1, lift + swing * 0.6);
    drawKsushaArm(1, lift - swing * 0.6);
    drawKsushaHead(t, blink);
    drawKsushaFrontHair(t);
  }

  // ---------- Руслан ----------
  const RU_HAIR = '#3b2b23';
  const RU_HAIR_HI = '#5a4335';
  const RU_HAIR_SH = '#241813';

  function drawPalmPrint(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.quadraticCurveTo(-1, 0, 0, -3);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + (i - 1.5) * 0.72;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(Math.cos(a) * 3.2, -3 + Math.sin(a) * 3.2, Math.cos(a) * 5.6, -3 + Math.sin(a) * 5.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRuslanLeg(side, rot) {
    ctx.save();
    ctx.translate(side * 7.5, -40);
    ctx.rotate(rot);

    rr(-5.6, 0, 11.2, 32, 4.5);
    const g = ctx.createLinearGradient(0, 0, 0, 32);
    g.addColorStop(0, '#2f3646');
    g.addColorStop(1, '#1e2330');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#151925';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, 29);
    ctx.lineTo(5, 29);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(side * 2.4, 35.5, 11.5, 5.6, 0, 0, TAU);
    const sg = ctx.createLinearGradient(0, 30, 0, 41);
    sg.addColorStop(0, '#5c4534');
    sg.addColorStop(1, '#38281d');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = '#241a12';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(side * 2.4, 39.2, 10.6, 2.1, 0, 0, TAU);
    ctx.fillStyle = '#1d1510';
    ctx.fill();

    ctx.strokeStyle = 'rgba(230,220,205,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(side * 2.4 - 3, 33.4);
    ctx.lineTo(side * 2.4 + 3, 34.6);
    ctx.stroke();
    ctx.restore();
  }

  function drawRuslanNeck() {
    rr(-5.5, -79, 11, 13, 4);
    ctx.fillStyle = '#efc2a9';
    ctx.fill();
  }

  function drawRuslanTorso() {
    ctx.beginPath();
    ctx.moveTo(-17, -72);
    ctx.quadraticCurveTo(-20.5, -70, -20.5, -63);
    ctx.lineTo(-16.5, -44);
    ctx.quadraticCurveTo(-16, -41, -9, -41);
    ctx.lineTo(9, -41);
    ctx.quadraticCurveTo(16, -41, 16.5, -44);
    ctx.lineTo(20.5, -63);
    ctx.quadraticCurveTo(20.5, -70, 17, -72);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -74, 0, -41);
    g.addColorStop(0, '#4a8ac6');
    g.addColorStop(1, '#2f639b');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#234a75';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-7, -73);
    ctx.lineTo(7, -73);
    ctx.lineTo(6, -42);
    ctx.lineTo(-6, -42);
    ctx.closePath();
    ctx.fillStyle = '#f7f5ef';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(3.5, -73);
    ctx.lineTo(7, -73);
    ctx.lineTo(6, -42);
    ctx.lineTo(3, -42);
    ctx.closePath();
    ctx.fillStyle = 'rgba(190,190,180,.25)';
    ctx.fill();

    ctx.fillStyle = '#3d76ad';
    ctx.beginPath();
    ctx.moveTo(-13, -74);
    ctx.lineTo(-2.5, -65);
    ctx.lineTo(-11, -59);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, -74);
    ctx.lineTo(2.5, -65);
    ctx.lineTo(11, -59);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-13, -73.5);
    ctx.lineTo(-3, -65);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(13, -73.5);
    ctx.lineTo(3, -65);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(24,52,82,.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7.5, -73);
    ctx.lineTo(-6.5, -42);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(7.5, -73);
    ctx.lineTo(6.5, -42);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(24,52,82,.55)';
    ctx.beginPath();
    ctx.moveTo(-16, -44);
    ctx.quadraticCurveTo(0, -41.5, 16, -44);
    ctx.stroke();

    drawPalmPrint(-13, -62, 0.85);
    drawPalmPrint(13.5, -57, 0.8);
    drawPalmPrint(-12, -49, 0.7);
    drawPalmPrint(11, -66, 0.6);
    drawPalmPrint(14, -46, 0.55);
    drawPalmPrint(-15, -68, 0.5);
  }

  function drawRuslanArm(side, lift) {
    ctx.save();
    ctx.translate(side * 17.5, -68);
    ctx.rotate(-side * (0.1 + lift));

    rr(-5.4, 0, 10.8, 14, 4.8);
    const g = ctx.createLinearGradient(0, 0, 0, 14);
    g.addColorStop(0, '#4a8ac6');
    g.addColorStop(1, '#2f639b');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#234a75';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawPalmPrint(0, 7, 0.55);

    ctx.strokeStyle = 'rgba(24,52,82,.6)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4.8, 12.5);
    ctx.lineTo(4.8, 12.5);
    ctx.stroke();

    rr(-4.1, 12, 8.2, 11, 4);
    const fg = ctx.createLinearGradient(0, 12, 0, 23);
    fg.addColorStop(0, '#f3c8b1');
    fg.addColorStop(1, '#eab99f');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,110,85,.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (side > 0) {
      rr(-4.5, 17, 9, 4.4, 1.6);
      ctx.fillStyle = '#343a44';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 19.2, 2.5, 0, TAU);
      ctx.fillStyle = '#cdd3da';
      ctx.fill();
      ctx.strokeStyle = '#7d848e';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 19.2);
      ctx.lineTo(0, 17.8);
      ctx.strokeStyle = '#3a3f47';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 26.5, 4.2, 0, TAU);
    ctx.fillStyle = '#f4cbb4';
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,110,85,.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawRuslanEye(x, y, blink) {
    const open = 1 - blink;
    ctx.save();
    ctx.translate(x, y);
    if (open < 0.16) {
      ctx.strokeStyle = '#3a2517';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-7.2, 0);
      ctx.quadraticCurveTo(0, 4.4, 7.2, 0);
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.scale(1, open);

    ctx.beginPath();
    ctx.ellipse(0, 0, 8.3, 9.4, 0, 0, TAU);
    ctx.fillStyle = '#fffaf2';
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 0.6, 7.5, 8.7, 0, 0, TAU);
    const ig = ctx.createRadialGradient(-2.2, -2.4, 1.2, 0, 0.6, 9.6);
    ig.addColorStop(0, '#9a6534');
    ig.addColorStop(0.45, '#63401d');
    ig.addColorStop(1, '#291708');
    ctx.fillStyle = ig;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 0.8, 3.3, 4.5, 0, 0, TAU);
    ctx.fillStyle = 'rgba(25,13,5,.88)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-2.7, -3, 2.8, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2.5, 3.1, 1.4, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1.5, -5.2, 0.95, 0, TAU);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, -0.6, 8.5, 9.6, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.strokeStyle = '#3a2517';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.restore();
  }

  function drawRuslanHead(t, blink) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * 30.5, -103, 5.5, 8, side * 0.12, 0, TAU);
      ctx.fillStyle = '#f2c4ab';
      ctx.fill();
      ctx.strokeStyle = 'rgba(170,110,85,.45)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(side * 30.8, -103, 2.2, 4.2, side * 0.12, 0, TAU);
      ctx.strokeStyle = 'rgba(170,110,85,.4)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.ellipse(0, -104, 30.5, 35, 0, 0, TAU);
    const fg = ctx.createRadialGradient(-9, -118, 4, 0, -104, 46);
    fg.addColorStop(0, '#fbe3d2');
    fg.addColorStop(0.6, '#f6d2bc');
    fg.addColorStop(1, '#eec0a8');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(175,115,90,.3)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -104, 30.5, 35, 0, 0, TAU);
    ctx.clip();
    const bg = ctx.createLinearGradient(0, -96, 0, -72);
    bg.addColorStop(0, 'rgba(58,42,34,0)');
    bg.addColorStop(0.55, 'rgba(58,42,34,.18)');
    bg.addColorStop(1, 'rgba(58,42,34,.5)');
    ctx.fillStyle = bg;
    ctx.fillRect(-32, -98, 64, 32);
    const sb = ctx.createLinearGradient(-31, 0, -19, 0);
    sb.addColorStop(0, 'rgba(58,42,34,.4)');
    sb.addColorStop(1, 'rgba(58,42,34,0)');
    ctx.fillStyle = sb;
    ctx.fillRect(-31, -104, 12, 26);
    const sb2 = ctx.createLinearGradient(31, 0, 19, 0);
    sb2.addColorStop(0, 'rgba(58,42,34,.4)');
    sb2.addColorStop(1, 'rgba(58,42,34,0)');
    ctx.fillStyle = sb2;
    ctx.fillRect(19, -104, 12, 26);
    ctx.restore();

    for (const side of [-1, 1]) {
      const bl = ctx.createRadialGradient(side * 19, -92, 1, side * 19, -92, 8);
      bl.addColorStop(0, 'rgba(240,150,135,.35)');
      bl.addColorStop(1, 'rgba(240,150,135,0)');
      ctx.fillStyle = bl;
      ctx.beginPath();
      ctx.arc(side * 19, -92, 8, 0, TAU);
      ctx.fill();
    }

    ctx.fillStyle = '#2f2118';
    rr(-21, -118.5, 14, 4.2, 2.1);
    ctx.fill();
    rr(7, -118.5, 14, 4.2, 2.1);
    ctx.fill();

    drawRuslanEye(-13.5, -103, blink);
    drawRuslanEye(13.5, -103, blink);

    ctx.strokeStyle = 'rgba(190,130,105,.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-1.3, -95.5);
    ctx.quadraticCurveTo(0.3, -93.6, 1.5, -95.5);
    ctx.stroke();

    ctx.strokeStyle = '#4a3325';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6.5, -88.2);
    ctx.quadraticCurveTo(-3, -90, -0.5, -88.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6.5, -88.2);
    ctx.quadraticCurveTo(3, -90, 0.5, -88.8);
    ctx.stroke();

    ctx.strokeStyle = '#a56350';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -84.5);
    ctx.quadraticCurveTo(0, -81.5, 4, -84.5);
    ctx.stroke();
  }

  function drawRuslanHair(t) {
    const g = ctx.createLinearGradient(0, -158, 0, -108);
    g.addColorStop(0, RU_HAIR_HI);
    g.addColorStop(0.55, RU_HAIR);
    g.addColorStop(1, RU_HAIR_SH);
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.moveTo(-33, -110);
    ctx.quadraticCurveTo(-38, -124, -35, -135);
    ctx.lineTo(-40, -142);
    ctx.quadraticCurveTo(-34, -139, -30, -143);
    ctx.lineTo(-27, -150);
    ctx.quadraticCurveTo(-21, -144, -16, -147);
    ctx.lineTo(-11, -153);
    ctx.quadraticCurveTo(-5, -146, -1, -148);
    ctx.lineTo(4, -154);
    ctx.quadraticCurveTo(9, -146, 13, -147);
    ctx.lineTo(18, -152);
    ctx.quadraticCurveTo(22, -144, 27, -145);
    ctx.lineTo(32, -150);
    ctx.quadraticCurveTo(34, -138, 36, -134);
    ctx.quadraticCurveTo(38, -122, 33, -110);
    ctx.lineTo(27, -126);
    ctx.lineTo(21, -121);
    ctx.lineTo(15, -128);
    ctx.lineTo(9, -121);
    ctx.lineTo(2, -127);
    ctx.lineTo(-4, -121);
    ctx.lineTo(-11, -128);
    ctx.lineTo(-17, -121);
    ctx.lineTo(-24, -127);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-33, -116);
    ctx.lineTo(-30, -94);
    ctx.lineTo(-24, -112);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(33, -116);
    ctx.lineTo(30, -94);
    ctx.lineTo(24, -112);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(150,120,95,.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-24, -140);
    ctx.quadraticCurveTo(-14, -147, -4, -146);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, -144);
    ctx.quadraticCurveTo(20, -141, 26, -133);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-30, -128);
    ctx.quadraticCurveTo(-26, -133, -22, -134);
    ctx.stroke();
  }

  function drawRuslanBody(t, vy, vx, idle, blink) {
    const moveAmt = clamp(Math.abs(vx) / 240, 0, 1);
    const swing = idle ? 0 : Math.sin(t * 12) * 0.14 * moveAmt;
    const lift = idle
      ? 0.06 + Math.sin(t * 2.1) * 0.02
      : clamp(-vy / 1100, 0, 1) * 0.85 + (vy > 0 ? clamp(vy / 3200, 0, 0.3) : 0);

    drawRuslanLeg(-1, swing);
    drawRuslanLeg(1, -swing);
    drawRuslanNeck();
    drawRuslanTorso();
    drawRuslanArm(-1, lift + swing * 0.6);
    drawRuslanArm(1, lift - swing * 0.6);
    drawRuslanHead(t, blink);
    drawRuslanHair(t);
  }

  function drawDimaBody(t, tilt, vy, vx, idle, blink) {
    const earWob = Math.sin(t * 5.5) * 0.035 + tilt * 0.5 + clamp(vy * 0.00005, -0.05, 0.05);
    const moveAmt = clamp(Math.abs(vx) / 240, 0, 1);
    const swing = idle ? 0 : Math.sin(t * 12) * 0.14 * moveAmt;
    const lift = idle
      ? 0.06 + Math.sin(t * 2.1) * 0.02
      : clamp(-vy / 1100, 0, 1) * 0.85 + (vy > 0 ? clamp(vy / 3200, 0, 0.3) : 0);

    drawLeg(-1, swing);
    drawLeg(1, -swing);
    drawTorso();
    drawArm(-1, lift + swing * 0.6);
    drawArm(1, lift - swing * 0.6);
    drawHead(t, earWob, blink, idle);
  }

  function drawCharacter(cx, cy, s, o) {
    const character = o.character || selectedChar;
    const t = o.t || 0;
    const tilt = o.tilt || 0;
    const squash = clamp(o.squash || 0, -0.2, 0.45);
    const blink = clamp(o.blink || 0, 0, 1);
    const vy = o.vy || 0;
    const vx = o.vx || 0;
    const idle = !!o.idle;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.scale(s * (1 + squash * 0.55), s * (1 - squash));
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (character === 'ksusha') {
      drawKsushaBody(t, vy, vx, idle, blink);
    } else if (character === 'ruslan') {
      drawRuslanBody(t, vy, vx, idle, blink);
    } else {
      drawDimaBody(t, tilt, vy, vx, idle, blink);
    }

    ctx.restore();
  }

  // ---------- render ----------
  function render() {
    ctx.save();
    if (shake > 0.2) {
      ctx.translate(rand(-shake, shake) * 0.5, rand(-shake, shake) * 0.5);
    }

    drawBackground();

    if (state === 'menu' || state === 'shop') {
      drawMenuDecor();
      for (const p of menuPlatforms) drawPlatform(p);
      drawCoin(333, H * 0.56 - 52, time, 1.1);
      drawCharacter(player.x, player.y, 0.99, {
        t: time, tilt: player.tilt, squash: player.squash,
        blink: player.blinkAmt, idle: true
      });
    } else {
      for (const p of platforms) drawPlatform(p);
      drawCoins();
      drawParticles();
      const stretch = Math.min(0.09, Math.abs(player.vy) / 12000);
      drawCharacter(player.x, player.y - camY, PLAYER_VISUAL_H / BASE_H, {
        t: time, tilt: player.tilt,
        squash: clamp(player.squash - stretch, -0.14, 0.45),
        blink: player.blinkAmt, vy: player.vy, vx: player.vx
      });
    }
    ctx.restore();
  }

  // ---------- loop ----------
  function frame(now) {
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (!isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.05);
    time += dt;

    if (state === 'play') updatePlay(dt);
    else if (state === 'menu') updateMenu(dt);
    else updateBlink(dt);

    updateParticles(dt);
    render();
    if (state === 'shop') renderShopPreviews();
    requestAnimationFrame(frame);
  }

  // ---------- init ----------
  initMenu();
  updateMuteUI();
  bestChip.textContent = 'Рекорд: ' + best;
  updateMenuBest();
  updateCoinHUD(true);
  updateShopUI();
  requestAnimationFrame(frame);
})();
