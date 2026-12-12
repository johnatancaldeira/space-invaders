// Space Invaders — jogo de nave simples, estilo o clássico dos anos 80.
// Feito por Johnatan Souza. HTML Canvas + JavaScript puro, sem dependências.

(function () {
  'use strict';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = canvas.width;   // 960
  var H = canvas.height;  // 540

  var startScreen = document.getElementById('startScreen');
  var overScreen = document.getElementById('overScreen');
  var overTitle = document.getElementById('overTitle');
  var finalScoreEl = document.getElementById('finalScore');
  var newRecordEl = document.getElementById('newRecord');
  var scoreEl = document.getElementById('score');
  var hiEl = document.getElementById('hi');
  var livesEl = document.getElementById('lives');
  var levelEl = document.getElementById('level');
  var soundStateEl = document.getElementById('soundState');

  var state = 'start'; // start | playing | over
  var score = 0;
  var hi = parseInt(localStorage.getItem('invaders-hi') || '0', 10) || 0;
  var lives = 3;
  var level = 1;
  var frame = 0;
  var soundOn = true;
  var audioCtx = null;

  var player = { x: W / 2 - 25, y: H - 50, w: 50, h: 30, speed: 7, cooldown: 0 };
  var bullets = [];        // tiros do jogador
  var enemyBullets = [];   // tiros dos alienígenas
  var aliens = [];
  var alienDir = 1;
  var alienStep = 0;
  var stars = [];
  var keys = {};

  hiEl.textContent = hi;

  // Estrelas do fundo
  for (var s = 0; s < 90; s++) {
    stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + 0.4, tw: Math.random() * Math.PI * 2 });
  }

  // ---------- Som (WebAudio, sem arquivos) ----------
  function beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol || 0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(); osc.stop(audioCtx.currentTime + dur);
    } catch (e) { /* sem som neste navegador */ }
  }
  function sfxShoot() { beep(880, 0.08, 'square', 0.04); }
  function sfxHit() { beep(220, 0.12, 'sawtooth', 0.06); }
  function sfxExplode() { beep(110, 0.3, 'sawtooth', 0.08); }
  function sfxWin() { beep(523, 0.12); setTimeout(function () { beep(659, 0.12); }, 120); setTimeout(function () { beep(784, 0.2); }, 240); }

  // ---------- Controles ----------
  function startGame() {
    state = 'playing';
    score = 0; lives = 3; level = 1;
    bullets = []; enemyBullets = [];
    player.x = W / 2 - 25;
    buildAliens();
    startScreen.classList.add('hidden');
    overScreen.classList.add('hidden');
    newRecordEl.textContent = '';
    scoreEl.textContent = '0';
    levelEl.textContent = '1';
    updateLives();
  }

  function shoot() {
    if (state !== 'playing' || player.cooldown > 0) return;
    bullets.push({ x: player.x + player.w / 2 - 3, y: player.y - 10, w: 6, h: 14, speed: 10 });
    player.cooldown = 14;
    sfxShoot();
  }

  document.getElementById('startBtn').addEventListener('click', startGame);
  document.getElementById('restartBtn').addEventListener('click', startGame);
  document.getElementById('fireBtn').addEventListener('click', shoot);

  window.addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (e.code === 'Space') { e.preventDefault(); shoot(); }
    if (e.code === 'Enter' && state !== 'playing') startGame();
    if (e.code === 'KeyM') {
      soundOn = !soundOn;
      soundStateEl.textContent = soundOn ? 'ligado' : 'desligado';
    }
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });

  // Toque: arrastar move a nave, tocar no botão ATIRAR atira
  var touchX = null;
  canvas.addEventListener('touchstart', function (e) {
    e.preventDefault();
    touchX = e.touches[0].clientX;
    if (state !== 'playing') startGame();
  }, { passive: false });
  canvas.addEventListener('touchmove', function (e) {
    e.preventDefault();
    if (touchX === null) return;
    var rect = canvas.getBoundingClientRect();
    var x = (e.touches[0].clientX - rect.left) * (W / rect.width);
    player.x = Math.max(0, Math.min(W - player.w, x - player.w / 2));
  }, { passive: false });
  canvas.addEventListener('touchend', function () { touchX = null; });

  // ---------- Alienígenas ----------
  function buildAliens() {
    aliens = [];
    var rows = 4, cols = 8;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        aliens.push({
          x: 90 + c * 95, y: 60 + r * 52,
          w: 44, h: 32, alive: true,
          row: r, anim: Math.random() * Math.PI * 2
        });
      }
    }
    alienDir = 1;
    alienStep = 0;
  }

  function alienSpeed() {
    // quanto menos alienígenas, mais rápidos eles ficam
    var alive = aliens.filter(function (a) { return a.alive; }).length;
    var base = 0.55 + level * 0.12;
    return base + (32 - alive) * 0.03;
  }

  function updateAliens() {
    alienStep += alienSpeed();
    if (alienStep < 1) return;
    alienStep = 0;
    var hitEdge = false;
    aliens.forEach(function (a) {
      if (!a.alive) return;
      a.x += 8 * alienDir;
      if (a.x <= 10 || a.x + a.w >= W - 10) hitEdge = true;
    });
    if (hitEdge) {
      alienDir *= -1;
      aliens.forEach(function (a) {
        if (a.alive) a.y += 18;
      });
    }
    // alienígenas chegaram ao chão = fim de jogo
    aliens.forEach(function (a) {
      if (a.alive && a.y + a.h >= player.y - 4) gameOver(false);
    });
    // tiros inimigos aleatórios
    var alive = aliens.filter(function (a) { return a.alive; });
    if (alive.length && Math.random() < 0.02 + level * 0.004) {
      var shooter = alive[Math.floor(Math.random() * alive.length)];
      enemyBullets.push({ x: shooter.x + shooter.w / 2 - 3, y: shooter.y + shooter.h, w: 6, h: 14, speed: 4 + level * 0.3 });
    }
  }

  function updateLives() {
    livesEl.textContent = '❤️'.repeat(Math.max(0, lives)) || '💀';
  }

  function gameOver(won) {
    if (state !== 'playing') return;
    state = 'over';
    if (won) { sfxWin(); overTitle.textContent = '🏆 Você venceu!'; }
    else { sfxExplode(); overTitle.textContent = '💥 Fim de jogo!'; }
    var isRecord = score > hi;
    if (isRecord) {
      hi = score;
      localStorage.setItem('invaders-hi', String(hi));
      hiEl.textContent = hi;
      newRecordEl.textContent = '🏆 Novo recorde!';
    }
    finalScoreEl.textContent = 'Pontuação: ' + score + '  •  Fase: ' + level +
      (hi > 0 ? '  •  Recorde: ' + hi : '');
    overScreen.classList.remove('hidden');
  }

  // ---------- Atualização ----------
  function update() {
    frame++;

    // Jogador
    if (keys['ArrowLeft'] || keys['KeyA']) player.x -= player.speed;
    if (keys['ArrowRight'] || keys['KeyD']) player.x += player.speed;
    player.x = Math.max(0, Math.min(W - player.w, player.x));
    if (player.cooldown > 0) player.cooldown--;

    updateAliens();

    // Tiros do jogador
    for (var i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i];
      b.y -= b.speed;
      if (b.y < -20) { bullets.splice(i, 1); continue; }
      for (var j = 0; j < aliens.length; j++) {
        var a = aliens[j];
        if (!a.alive) continue;
        if (b.x < a.x + a.w && b.x + b.w > a.x && b.y < a.y + a.h && b.y + b.h > a.y) {
          a.alive = false;
          bullets.splice(i, 1);
          score += (4 - a.row) * 10; // fileiras de cima valem mais
          scoreEl.textContent = score;
          sfxHit();
          break;
        }
      }
    }

    // Tiros inimigos
    for (var k = enemyBullets.length - 1; k >= 0; k--) {
      var eb = enemyBullets[k];
      eb.y += eb.speed;
      if (eb.y > H) { enemyBullets.splice(k, 1); continue; }
      if (eb.x < player.x + player.w && eb.x + eb.w > player.x &&
          eb.y < player.y + player.h && eb.y + eb.h > player.y) {
        enemyBullets.splice(k, 1);
        lives--;
        updateLives();
        sfxExplode();
        if (lives <= 0) { gameOver(false); return; }
        // breve invencibilidade: limpa os tiros inimigos
        enemyBullets = [];
      }
    }

    // Fase concluída: próxima fase, mais rápida
    var remaining = aliens.filter(function (a) { return a.alive; }).length;
    if (remaining === 0) {
      level++;
      levelEl.textContent = level;
      score += 100;
      scoreEl.textContent = score;
      buildAliens();
    }
  }

  // ---------- Desenho ----------
  function drawStars() {
    stars.forEach(function (st) {
      var alpha = 0.4 + 0.6 * Math.abs(Math.sin(frame * 0.02 + st.tw));
      ctx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawPlayer() {
    // nave
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(player.x + player.w / 2, player.y);
    ctx.lineTo(player.x + player.w, player.y + player.h);
    ctx.lineTo(player.x + player.w * 0.72, player.y + player.h - 8);
    ctx.lineTo(player.x + player.w * 0.28, player.y + player.h - 8);
    ctx.lineTo(player.x, player.y + player.h);
    ctx.closePath(); ctx.fill();
    // cabine
    ctx.fillStyle = '#bbf7d0';
    ctx.beginPath();
    ctx.arc(player.x + player.w / 2, player.y + 14, 6, 0, Math.PI * 2);
    ctx.fill();
    // chama do motor
    var flame = 8 + Math.sin(frame * 0.5) * 4;
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(player.x + player.w / 2 - 5, player.y + player.h);
    ctx.lineTo(player.x + player.w / 2 + 5, player.y + player.h);
    ctx.lineTo(player.x + player.w / 2, player.y + player.h + flame);
    ctx.closePath(); ctx.fill();
  }

  function drawAlien(a) {
    var colors = ['#f472b6', '#a78bfa', '#38bdf8', '#4ade80'];
    var wiggle = Math.sin(frame * 0.08 + a.anim) * 3;
    ctx.fillStyle = colors[a.row % colors.length];
    // corpo
    ctx.fillRect(a.x + 6, a.y + 8, a.w - 12, a.h - 12);
    // antenas
    ctx.fillRect(a.x + 10, a.y, 3, 8);
    ctx.fillRect(a.x + a.w - 13, a.y, 3, 8);
    // olhos
    ctx.fillStyle = '#fff';
    ctx.fillRect(a.x + 12, a.y + 14, 7, 7);
    ctx.fillRect(a.x + a.w - 19, a.y + 14, 7, 7);
    ctx.fillStyle = '#050510';
    ctx.fillRect(a.x + 14, a.y + 16, 3, 3);
    ctx.fillRect(a.x + a.w - 17, a.y + 16, 3, 3);
    // perninhas
    ctx.fillStyle = colors[a.row % colors.length];
    ctx.fillRect(a.x + 8, a.y + a.h - 4, 6, 6 + wiggle * 0.3);
    ctx.fillRect(a.x + a.w - 14, a.y + a.h - 4, 6, 6 - wiggle * 0.3);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawStars();
    // linha do chão
    ctx.strokeStyle = 'rgba(74,222,128,.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H - 14);
    ctx.lineTo(W, H - 14);
    ctx.stroke();
    aliens.forEach(function (a) { if (a.alive) drawAlien(a); });
    bullets.forEach(function (b) {
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(b.x, b.y, b.w, b.h);
    });
    enemyBullets.forEach(function (b) {
      ctx.fillStyle = '#f87171';
      ctx.fillRect(b.x, b.y, b.w, b.h);
    });
    drawPlayer();
    if (state === 'playing') {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('PONTOS ' + score, W - 16, 28);
      ctx.textAlign = 'left';
    }
  }

  function loop() {
    if (state === 'playing') update();
    draw();
    requestAnimationFrame(loop);
  }

  draw();
  requestAnimationFrame(loop);
})();
