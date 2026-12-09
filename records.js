'use strict';

// ---- Tabla de records local (localStorage) ----
// Top 5 de puntuaciones con nombre + mejor combo y líneas máximas históricas.
// Pantalla de inicio (#start-screen) y sección de records del overlay de game over.
const Records = (() => {
  const MAX_RECORDS = 5;
  const NAME_MAX = 12;
  const DEFAULT_NAME = 'Anónimo';
  const KEYS = { records: 'records', bestCombo: 'bestCombo', maxLines: 'maxLines' };

  const startScreen = document.getElementById('start-screen');
  const startList = document.getElementById('start-records');
  const startStats = document.getElementById('start-stats');
  const playBtn = document.getElementById('play-btn');
  const resetBtn = document.getElementById('reset-records-btn');
  const goSection = document.getElementById('overlay-records');
  const goMsg = document.getElementById('records-msg');
  const nameForm = document.getElementById('name-form');
  const nameInput = document.getElementById('name-input');
  const goList = document.getElementById('gameover-records');
  const goStats = document.getElementById('gameover-stats');

  let pending = null;  // partida que entra en el top, a la espera del nombre
  let highlight = -1;  // fila resaltada en la tabla de game over

  // ---- Persistencia ----
  function store(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }

  function loadNumber(key) {
    try {
      const n = Number(localStorage.getItem(key));
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch { return 0; }
  }

  function loadRecords() {
    try {
      const data = JSON.parse(localStorage.getItem(KEYS.records) || '[]');
      if (!Array.isArray(data)) return [];
      return data
        .filter(r => r && Number.isFinite(r.score))
        .map(r => ({
          name: String(r.name || DEFAULT_NAME).slice(0, NAME_MAX),
          score: r.score,
          lines: Number(r.lines) || 0,
          level: Number(r.level) || 1,
          date: String(r.date || ''),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_RECORDS);
    } catch { return []; }
  }

  // Posición (0-based) que ocuparía `score` en la tabla; los empates quedan detrás.
  function rankOf(score, list) {
    const i = list.findIndex(r => r.score < score);
    return i === -1 ? list.length : i;
  }

  function qualifies(score, list) {
    return score > 0 && rankOf(score, list) < MAX_RECORDS;
  }

  // ---- Render (solo textContent: el nombre lo escribe el usuario) ----
  function cell(className, text) {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  }

  function renderTable(listEl, list, hl) {
    listEl.replaceChildren();
    if (!list.length) {
      const li = document.createElement('li');
      li.className = 'records-empty';
      li.textContent = 'Sin records todavía';
      listEl.append(li);
      return;
    }
    list.forEach((r, i) => {
      const li = document.createElement('li');
      if (i === hl) li.classList.add('highlight');
      li.title = `Líneas: ${r.lines} · Nivel: ${r.level}`;
      li.append(
        cell('rec-rank', `${i + 1}.`),
        cell('rec-name', r.name),
        cell('rec-score', r.score.toLocaleString()),
      );
      listEl.append(li);
    });
  }

  function renderAll() {
    const list = loadRecords();
    const stats = `Mejor combo: ${loadNumber(KEYS.bestCombo)} · Líneas máx.: ${loadNumber(KEYS.maxLines)}`;
    renderTable(startList, list, -1);
    renderTable(goList, list, highlight);
    startStats.textContent = stats;
    goStats.textContent = stats;
  }

  // ---- Game over ----
  function onGameOver(result) {
    const msgs = [];
    if (result.maxCombo > loadNumber(KEYS.bestCombo)) {
      store(KEYS.bestCombo, String(result.maxCombo));
      msgs.push(`¡Nuevo mejor combo: ${result.maxCombo}!`);
    }
    if (result.lines > loadNumber(KEYS.maxLines)) {
      store(KEYS.maxLines, String(result.lines));
      msgs.push(`¡Nuevo máximo de líneas: ${result.lines}!`);
    }

    const list = loadRecords();
    highlight = -1;
    if (qualifies(result.score, list)) {
      pending = { score: result.score, lines: result.lines, level: result.level };
      msgs.unshift(`¡Nuevo récord! Puesto #${rankOf(result.score, list) + 1} del top ${MAX_RECORDS}`);
      nameInput.value = '';
      nameForm.hidden = false;
    } else {
      pending = null;
      nameForm.hidden = true;
    }

    goMsg.textContent = msgs.join(' ');
    goMsg.hidden = !msgs.length;
    renderAll();
    goSection.hidden = false;
    if (pending) nameInput.focus();
  }

  // Guarda la partida pendiente con el nombre escrito (o el por defecto); devuelve su puesto.
  function commitPending() {
    const name = nameInput.value.trim().slice(0, NAME_MAX) || DEFAULT_NAME;
    const list = loadRecords();
    const i = rankOf(pending.score, list);
    list.splice(i, 0, { name, ...pending, date: new Date().toISOString() });
    store(KEYS.records, JSON.stringify(list.slice(0, MAX_RECORDS)));
    pending = null;
    return i;
  }

  function saveName(e) {
    e.preventDefault();
    if (!pending) return;
    const i = commitPending();
    highlight = i < MAX_RECORDS ? i : -1;
    nameInput.blur();
    nameForm.hidden = true;
    goMsg.textContent = highlight >= 0 ? `¡Guardado en el puesto #${i + 1}!` : '';
    goMsg.hidden = highlight < 0;
    renderAll();
  }

  function hideGameOver() {
    if (pending) commitPending(); // Reiniciar sin pulsar Guardar no pierde el record
    nameInput.blur();
    highlight = -1;
    nameForm.hidden = true;
    goSection.hidden = true;
  }

  // ---- Pantalla de inicio ----
  function startGame() {
    startScreen.classList.add('hidden');
    playBtn.blur(); // evita que Space reactive el botón durante la partida
    init();
  }

  function resetRecords() {
    resetBtn.blur();
    if (!confirm('¿Borrar todos los records? Esta acción no se puede deshacer.')) return;
    try { Object.values(KEYS).forEach(k => localStorage.removeItem(k)); } catch {}
    highlight = -1;
    renderAll();
  }

  playBtn.addEventListener('click', startGame);
  resetBtn.addEventListener('click', resetRecords);
  nameForm.addEventListener('submit', saveName);

  document.addEventListener('keydown', e => {
    if (startScreen.classList.contains('hidden')) return;
    if (e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
    if (e.target.matches?.('button, input, textarea, select')) return; // el botón enfocado gestiona su Enter
    e.preventDefault();
    startGame();
  });

  renderAll();
  startScreen.classList.remove('hidden');

  return { onGameOver, hideGameOver };
})();
