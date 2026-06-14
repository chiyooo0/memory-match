/* =====================================================
   MEMORY MATCH — game.js
   Organised into:
     1. Constants & configuration
     2. State management
     3. DOM helpers / screen routing
     4. Game initialisation
     5. Card rendering
     6. Game logic (flip, match, mismatch)
     7. HUD updates (timer, moves, pairs)
     8. Win screen & scoring
     9. Confetti
    10. Event listeners
   ===================================================== */

'use strict';

/* =====================================================
   1. CONSTANTS & CONFIGURATION
   ===================================================== */

/* Image pool — 8 unique images, one per pair slot */
const IMAGE_POOL = [
  '/images/premium_vector-1720571182562-e30ee02a35d5.avif',
  '/images/premium_vector-1719565168808-c964ef8f5b05.avif',
  '/images/premium_vector-1720571182507-a7a3ef8bd8d0.avif',
  '/images/premium_vector-1736403655396-e8aa00b93080.avif',
  '/images/premium_vector-1737109032092-a070cf7bb54d.avif',
  '/images/premium_vector-1720571312460-40d8c1096b96.avif',
  '/images/premium_vector-1736247732938-2a57a67f012f.avif',
  '/images/premium_vector-1722156545430-09e42064fd8b.avif',
];

const DIFFICULTY = {
  easy:   { pairs: 4,  cols: 4, label: 'Easy',   icon: '🌱', timeLimit: 180 },
  medium: { pairs: 6,  cols: 4, label: 'Medium',  icon: '🔥', timeLimit: 240 },
  hard:   { pairs: 8,  cols: 4, label: 'Hard',    icon: '⚡', timeLimit: 300 },
};

/* Delay (ms) before mismatched cards flip back */
const MISMATCH_DELAY = 900;

/* Scoring formula weights */
const SCORE_BASE        = 1000;
const SCORE_TIME_PENALTY  = 2;   // points lost per second
const SCORE_MOVE_PENALTY  = 5;   // points lost per excess move
const SCORE_DIFFICULTY_MULTIPLIER = { easy: 1, medium: 1.5, hard: 2.5 };

/* =====================================================
   2. STATE
   ===================================================== */

const state = {
  difficulty: null,      // 'easy' | 'medium' | 'hard'
  cards: [],             // Array of card data objects
  flipped: [],           // Indices of currently-face-up unmatched cards (max 2)
  matchedPairs: 0,
  totalPairs: 0,
  moves: 0,
  secondsLeft: 0,        // Countdown seconds remaining
  timerInterval: null,
  locked: false,         // True while checking a pair
  gameStarted: false,
};

/* =====================================================
   3. DOM HELPERS / SCREEN ROUTING
   ===================================================== */

const screens = {
  difficulty: document.getElementById('screen-difficulty'),
  game:       document.getElementById('screen-game'),
  win:        document.getElementById('screen-win'),
  lose:       document.getElementById('screen-lose'),
};

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('active', key === name);
  });
}

/* Convenience query shortcuts */
const $  = id => document.getElementById(id);
const el = q  => document.querySelector(q);

/* =====================================================
   4. GAME INITIALISATION
   ===================================================== */

function startGame(level) {
  state.difficulty  = level;
  state.matchedPairs = 0;
  state.moves       = 0;
  state.secondsLeft = DIFFICULTY[level].timeLimit;
  state.flipped     = [];
  state.locked      = false;
  state.gameStarted = false;

  stopTimer();

  const cfg = DIFFICULTY[level];
  state.totalPairs = cfg.pairs;

  // Build shuffled card deck (pairs × 2)
  state.cards = buildDeck(cfg.pairs);

  // Render
  renderGrid(cfg.cols);
  updateHUD();

  $('level-badge').textContent = `${cfg.icon} ${cfg.label}`;

  showScreen('game');
}

/* Create a shuffled array of card data */
function buildDeck(pairs) {
  const images = shuffleArray([...IMAGE_POOL]).slice(0, pairs);

  // Duplicate each image to create a pair, then shuffle
  const deck = shuffleArray(
    images.flatMap((image, idx) => [
      { id: idx * 2,     image, pairId: idx },
      { id: idx * 2 + 1, image, pairId: idx },
    ])
  );

  return deck;
}

/* Fisher-Yates shuffle — returns a new array */
function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* =====================================================
   5. CARD RENDERING
   ===================================================== */

function renderGrid(cols) {
  const grid = $('card-grid');
  grid.innerHTML = '';

  // Medium uses 3 cols for 12 cards (4×3 grid)
  const actualCols = state.difficulty === 'medium' ? 3 : cols;
  grid.dataset.cols = actualCols;
  grid.style.gridTemplateColumns = `repeat(${actualCols}, 1fr)`;

  state.cards.forEach((cardData, index) => {
    const cardEl = createCardElement(cardData, index);
    grid.appendChild(cardEl);
  });
}

function createCardElement(cardData, index) {
  const card = document.createElement('div');
  card.className = 'card';
  card.dataset.index = index;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', 'Memory card');
  card.setAttribute('tabindex', '0');

  card.innerHTML = `
    <div class="card-inner">
      <div class="card-face card-back">
        <div class="card-back-pattern"></div>
        <span class="card-back-icon">✦</span>
      </div>
      <div class="card-face card-front">
        <img src="${cardData.image}" class="card-img" alt="card" draggable="false" />
      </div>
    </div>
  `;

  card.addEventListener('click', () => handleCardClick(index));
  card.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardClick(index);
    }
  });

  return card;
}

function getCardElement(index) {
  return $('card-grid').querySelector(`[data-index="${index}"]`);
}

/* =====================================================
   6. GAME LOGIC
   ===================================================== */

function handleCardClick(index) {
  const cardData = state.cards[index];
  const cardEl   = getCardElement(index);

  // Ignore locked board, already-flipped, or already-matched cards
  if (state.locked)                      return;
  if (state.flipped.includes(index))     return;
  if (cardEl.classList.contains('matched')) return;

  // Start timer on first card tap
  if (!state.gameStarted) {
    state.gameStarted = true;
    startTimer();
  }

  flipCard(index);
  state.flipped.push(index);

  if (state.flipped.length === 2) {
    state.moves++;
    updateHUD();
    checkForMatch();
  }
}

function flipCard(index) {
  getCardElement(index).classList.add('flipped');
}

function unflipCard(index) {
  const el = getCardElement(index);
  el.classList.remove('flipped');
}

function checkForMatch() {
  const [a, b]  = state.flipped;
  const cardA   = state.cards[a];
  const cardB   = state.cards[b];
  const isMatch = cardA.pairId === cardB.pairId;

  if (isMatch) {
    handleMatch(a, b);
  } else {
    handleMismatch(a, b);
  }
}

function handleMatch(indexA, indexB) {
  const elA = getCardElement(indexA);
  const elB = getCardElement(indexB);

  // Small delay so the flip animation completes first
  setTimeout(() => {
    elA.classList.add('matched');
    elB.classList.add('matched');
    elA.classList.remove('flipped');
    elB.classList.remove('flipped');

    state.matchedPairs++;
    state.flipped = [];
    updateHUD();

    if (state.matchedPairs === state.totalPairs) {
      // Short pause, then show win screen
      setTimeout(handleWin, 600);
    }
  }, 300);
}

function handleMismatch(indexA, indexB) {
  const elA = getCardElement(indexA);
  const elB = getCardElement(indexB);

  // Lock the board while cards are showing
  state.locked = true;

  // Show shake after a short viewing window
  setTimeout(() => {
    elA.classList.add('shake');
    elB.classList.add('shake');
  }, MISMATCH_DELAY - 200);

  setTimeout(() => {
    elA.classList.remove('shake');
    elB.classList.remove('shake');
    unflipCard(indexA);
    unflipCard(indexB);
    state.flipped = [];
    state.locked  = false;
  }, MISMATCH_DELAY + 150);
}

/* =====================================================
   7. HUD UPDATES
   ===================================================== */

function updateHUD() {
  $('moves-display').textContent = state.moves;
  $('pairs-display').textContent = `${state.matchedPairs}/${state.totalPairs}`;
  updateTimerDisplay();
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function updateTimerDisplay() {
  const el = $('timer-display');
  el.textContent = formatTime(state.secondsLeft);
  // Turn red when 10 seconds or less remain
  el.classList.toggle('timer-urgent', state.secondsLeft <= 10);
}

function startTimer() {
  stopTimer();
  state.timerInterval = setInterval(() => {
    state.secondsLeft--;
    updateTimerDisplay();
    if (state.secondsLeft <= 0) {
      stopTimer();
      handleTimeUp();
    }
  }, 1000);
}

function stopTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

/* =====================================================
   8. WIN SCREEN & SCORING
   ===================================================== */

function handleWin() {
  stopTimer();

  const timeUsed = DIFFICULTY[state.difficulty].timeLimit - state.secondsLeft;
  const score = calculateScore(timeUsed);
  const stars = calculateStars();

  // Populate win screen
  $('win-level-label').textContent = `${DIFFICULTY[state.difficulty].icon} ${DIFFICULTY[state.difficulty].label} Mode`;
  $('win-time').textContent         = formatTime(timeUsed);
  $('win-moves').textContent        = state.moves;
  $('win-score').textContent        = score.toLocaleString();

  // Reset stars then light them with staggered animation
  const starEls = document.querySelectorAll('.star');
  starEls.forEach(s => s.classList.remove('lit'));

  showScreen('win');

  // Light stars after screen transition
  setTimeout(() => {
    for (let i = 0; i < stars; i++) {
      setTimeout(() => starEls[i]?.classList.add('lit'), i * 220);
    }
  }, 400);

  launchConfetti();
}

function handleTimeUp() {
  state.locked = true;
  $('lose-level-label').textContent = `${DIFFICULTY[state.difficulty].icon} ${DIFFICULTY[state.difficulty].label} Mode`;
  $('lose-pairs').textContent = `${state.matchedPairs} / ${state.totalPairs}`;
  showScreen('lose');
}

function calculateScore(timeUsed) {
  const multiplier    = SCORE_DIFFICULTY_MULTIPLIER[state.difficulty] || 1;
  const minMoves      = state.totalPairs;           // theoretical minimum
  const excessMoves   = Math.max(0, state.moves - minMoves);
  const raw = SCORE_BASE
    - (timeUsed * SCORE_TIME_PENALTY)
    - (excessMoves * SCORE_MOVE_PENALTY);

  return Math.max(0, Math.round(raw * multiplier));
}

function calculateStars() {
  const { pairs } = DIFFICULTY[state.difficulty];
  // Perfect = min moves; 2 stars = up to 30% excess; 1 star = anything else
  const minMoves    = pairs;
  const ratio       = state.moves / minMoves;

  if (ratio <= 1.3) return 3;
  if (ratio <= 2.0) return 2;
  return 1;
}

/* =====================================================
   9. CONFETTI
   ===================================================== */

function launchConfetti() {
  const container  = $('confetti-container');
  container.innerHTML = '';

  const colors = ['#7c3aed','#06b6d4','#10b981','#f59e0b','#ec4899','#c4b5fd','#6ee7b7'];
  const count  = 60;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';

    const color    = colors[Math.floor(Math.random() * colors.length)];
    const left     = Math.random() * 100;
    const duration = 2.5 + Math.random() * 2;
    const delay    = Math.random() * 1.2;
    const width    = 6 + Math.random() * 6;
    const height   = 10 + Math.random() * 10;

    piece.style.cssText = `
      left: ${left}%;
      background: ${color};
      width: ${width}px;
      height: ${height}px;
      animation-duration: ${duration}s;
      animation-delay: ${delay}s;
    `;

    container.appendChild(piece);
  }
}

/* =====================================================
   10. EVENT LISTENERS
   ===================================================== */

// Difficulty selection buttons
document.querySelectorAll('.btn-difficulty').forEach(btn => {
  btn.addEventListener('click', () => {
    const level = btn.dataset.level;
    startGame(level);
  });
});

// Back button — return to difficulty screen
$('btn-back').addEventListener('click', () => {
  stopTimer();
  showScreen('difficulty');
});

// Restart button — replay same difficulty
$('btn-restart').addEventListener('click', () => {
  startGame(state.difficulty);
});

// Win screen: play again (same difficulty)
$('btn-play-again').addEventListener('click', () => {
  startGame(state.difficulty);
});

// Win screen: change level
$('btn-change-level').addEventListener('click', () => {
  showScreen('difficulty');
});

// Lose screen: try again (same difficulty)
$('btn-try-again').addEventListener('click', () => {
  startGame(state.difficulty);
});

// Lose screen: change level
$('btn-lose-change-level').addEventListener('click', () => {
  showScreen('difficulty');
});
