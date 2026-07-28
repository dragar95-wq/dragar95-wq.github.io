(() => {
  'use strict';

  const SIZE = 30;
  const BASE_INTERVAL = 180;
  const SPEEDS = { easy: 0.5, normal: 1, hard: 1.5 };
  const HIGH_SCORE_KEY = 'igdev-snake-high-score';
  const canvas = document.querySelector('#game-board');
  const context = canvas?.getContext('2d');
  if (!canvas || !context) return;

  const scoreElement = document.querySelector('#score');
  const highScoreElement = document.querySelector('#high-score');
  const statusElement = document.querySelector('#game-status');
  const difficultyElement = document.querySelector('#difficulty');
  const startButton = document.querySelector('#start-game');
  const pauseButton = document.querySelector('#pause-game');
  const restartButton = document.querySelector('#restart-game');
  const soundButton = document.querySelector('#sound-game');
  const board = { size: SIZE, cell: canvas.width / SIZE };
  let snake;
  let food;
  let direction;
  let nextDirection;
  let score;
  let timer = null;
  let running = false;
  let paused = false;
  let gameOver = false;
  let soundEnabled = true;
  let audioContext = null;
  let touchStart = null;

  const getHighScore = () => Number.parseInt(localStorage.getItem(HIGH_SCORE_KEY) || '0', 10);
  const setStatus = (message) => { statusElement.textContent = message; };
  const updateScore = () => {
    scoreElement.textContent = String(score);
    highScoreElement.textContent = String(Math.max(getHighScore(), score));
  };

  function resetGame() {
    snake = [{ x: 15, y: 15 }, { x: 14, y: 15 }, { x: 13, y: 15 }];
    direction = { x: 1, y: 0 };
    nextDirection = { ...direction };
    score = 0;
    running = false;
    paused = false;
    gameOver = false;
    clearInterval(timer);
    timer = null;
    food = createFood();
    updateScore();
    draw();
    setStatus('시작 버튼을 눌러 게임을 시작하세요.');
    pauseButton.textContent = '일시정지';
  }

  function createFood() {
    let candidate;
    do {
      candidate = { x: Math.floor(Math.random() * SIZE), y: Math.floor(Math.random() * SIZE) };
    } while (snake?.some((part) => part.x === candidate.x && part.y === candidate.y));
    return candidate;
  }

  function draw() {
    context.fillStyle = '#07100d';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = 'rgba(141, 255, 106, .07)';
    context.lineWidth = 1;
    for (let i = 1; i < SIZE; i += 1) {
      const point = i * board.cell;
      context.beginPath(); context.moveTo(point, 0); context.lineTo(point, canvas.height); context.stroke();
      context.beginPath(); context.moveTo(0, point); context.lineTo(canvas.width, point); context.stroke();
    }
    context.fillStyle = '#ffdf6a';
    context.fillRect(food.x * board.cell + 3, food.y * board.cell + 3, board.cell - 6, board.cell - 6);
    snake.forEach((part, index) => {
      context.fillStyle = index === 0 ? '#e8f5ec' : '#8dff6a';
      context.fillRect(part.x * board.cell + 2, part.y * board.cell + 2, board.cell - 4, board.cell - 4);
    });
  }

  function setDirection(newDirection) {
    if (!running || paused || gameOver) return;
    const isReverse = newDirection.x + direction.x === 0 && newDirection.y + direction.y === 0;
    if (!isReverse) nextDirection = newDirection;
  }

  function tick() {
    direction = nextDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    if (head.x < 0 || head.x >= SIZE || head.y < 0 || head.y >= SIZE) {
      finishGame();
      return;
    }
    snake.unshift(head);
    if (head.x === food.x && head.y === food.y) {
      score += 1;
      const highScore = getHighScore();
      if (score > highScore) localStorage.setItem(HIGH_SCORE_KEY, String(score));
      food = createFood();
      updateScore();
      beep(660, .08);
    } else {
      snake.pop();
    }
    draw();
  }

  function startGame() {
    if (gameOver) resetGame();
    running = true;
    paused = false;
    clearInterval(timer);
    const speed = SPEEDS[difficultyElement.value] || SPEEDS.normal;
    timer = setInterval(tick, BASE_INTERVAL / speed);
    setStatus('진행 중 · 벽에 닿으면 게임 오버');
    pauseButton.textContent = '일시정지';
    beep(440, .06);
  }

  function togglePause() {
    if (!running || gameOver) return;
    paused = !paused;
    setStatus(paused ? '일시정지 중' : '진행 중 · 벽에 닿으면 게임 오버');
    pauseButton.textContent = paused ? '계속하기' : '일시정지';
  }

  function finishGame() {
    running = false;
    gameOver = true;
    clearInterval(timer);
    timer = null;
    setStatus(`게임 오버 · ${score}점 · 재시작할 수 있습니다.`);
    beep(180, .2);
  }

  function beep(frequency, duration) {
    if (!soundEnabled) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.04, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch { /* Audio is optional when browser policy blocks it. */ }
  }

  document.addEventListener('keydown', (event) => {
    const keyMap = { ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 } };
    const newDirection = keyMap[event.key] || keyMap[event.key.toLowerCase()];
    if (newDirection) { event.preventDefault(); setDirection(newDirection); }
    if (event.key === ' ') { event.preventDefault(); togglePause(); }
  });
  document.querySelectorAll('[data-direction]').forEach((button) => button.addEventListener('click', () => {
    const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    setDirection(directions[button.dataset.direction]);
  }));
  canvas.addEventListener('touchstart', (event) => { touchStart = event.changedTouches[0]; }, { passive: true });
  canvas.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.clientX; const dy = touch.clientY - touchStart.clientY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    setDirection(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) });
    touchStart = null;
  }, { passive: true });
  startButton.addEventListener('click', startGame);
  pauseButton.addEventListener('click', togglePause);
  restartButton.addEventListener('click', resetGame);
  soundButton.addEventListener('click', () => { soundEnabled = !soundEnabled; soundButton.textContent = soundEnabled ? '사운드 ON' : '사운드 OFF'; soundButton.setAttribute('aria-pressed', String(soundEnabled)); });
  difficultyElement.addEventListener('change', () => { if (running) startGame(); });
  resetGame();
})();
