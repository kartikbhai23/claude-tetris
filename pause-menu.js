'use strict';

// ---- Menú de pausa ----
// Se carga ANTES de game.js: game.js usa getStartLevel(), openPauseMenu() y
// closePauseMenu() durante init(). A su vez, aquí solo se llama a funciones de
// game.js (togglePause, init) desde handlers, cuando ya están definidas.

const MIN_START_LEVEL = 1;
const MAX_START_LEVEL = 15;
const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyX']);

const pauseMenu = document.getElementById('pause-menu');
const pmResumeBtn = document.getElementById('pm-resume');
const pmRestartBtn = document.getElementById('pm-restart');
const pmControlsBtn = document.getElementById('pm-controls-btn');
const pmControls = document.getElementById('pm-controls');
const pmLevelSelect = document.getElementById('pm-start-level');

const heldKeys = new Set();    // teclas de juego mantenidas ahora mismo
const blockedKeys = new Set(); // teclas a descartar hasta su keyup

function loadStartLevel() {
  try {
    const n = parseInt(localStorage.getItem('startLevel'), 10);
    return n >= MIN_START_LEVEL && n <= MAX_START_LEVEL ? n : MIN_START_LEVEL;
  } catch { return MIN_START_LEVEL; }
}

let startLevel = loadStartLevel();

// Nivel con el que empezará la próxima partida (lo lee init()).
function getStartLevel() {
  return startLevel;
}

function openPauseMenu() {
  pauseMenu.classList.remove('hidden');
  pmResumeBtn.focus(); // Enter reanuda; Tab navega por el menú
}

// Mantiene el foco de Tab dentro del menú mientras está abierto (aria-modal)
function trapMenuFocus(e) {
  const items = [pmResumeBtn, pmRestartBtn, pmControlsBtn, pmLevelSelect];
  const i = items.indexOf(document.activeElement);
  const n = i === -1 ? 0 : (i + (e.shiftKey ? -1 : 1) + items.length) % items.length;
  e.preventDefault();
  items[n].focus();
}

function closePauseMenu() {
  pauseMenu.classList.add('hidden');
  // Evita movimientos accidentales: la tecla mantenida al cerrar se ignora hasta su keyup
  heldKeys.forEach(k => blockedKeys.add(k));
  // Evita que Space reactive el botón enfocado al volver al juego
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}

for (let n = MIN_START_LEVEL; n <= MAX_START_LEVEL; n++) {
  const opt = document.createElement('option');
  opt.value = String(n);
  opt.textContent = String(n);
  pmLevelSelect.appendChild(opt);
}
pmLevelSelect.value = String(startLevel);

pmLevelSelect.addEventListener('change', () => {
  startLevel = parseInt(pmLevelSelect.value, 10);
  try { localStorage.setItem('startLevel', String(startLevel)); } catch {}
});

pmResumeBtn.addEventListener('click', () => { if (paused) togglePause(); });
pmRestartBtn.addEventListener('click', () => init());

pmControlsBtn.addEventListener('click', () => {
  const show = pmControls.hidden;
  pmControls.hidden = !show;
  pmControlsBtn.setAttribute('aria-expanded', String(show));
  pmControlsBtn.textContent = show ? 'Ocultar controles' : 'Ver controles';
});

// Fase de captura en window: corre antes que el handler de teclado de game.js
window.addEventListener('keydown', e => {
  if (e.code === 'Tab' && !pauseMenu.classList.contains('hidden')) { trapMenuFocus(e); return; }
  if (!GAME_KEYS.has(e.code)) return;
  heldKeys.add(e.code);
  if (blockedKeys.has(e.code)) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}, true);

window.addEventListener('keyup', e => {
  heldKeys.delete(e.code);
  blockedKeys.delete(e.code);
}, true);

window.addEventListener('blur', () => {
  heldKeys.clear();
  blockedKeys.clear();
});
