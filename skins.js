'use strict';

// ---- Skins visuales ----
// Cada skin: { name, label, colors: [null, ...12], background, gridColor, drawBlock(context, x, y, color, size, alpha) }
// background / gridColor = null → se usa el del tema claro/oscuro.
// Se carga ANTES de game.js: define COLORS (paleta activa), activeSkin y paintSkinBackground().

// Trazado de rectángulo redondeado (roundRect nativo o arcos manuales como fallback)
function roundRectPath(context, x, y, w, h, r) {
  context.beginPath();
  if (typeof context.roundRect === 'function') {
    context.roundRect(x, y, w, h, r);
    return;
  }
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

const SKINS = {
  retro: {
    name: 'retro',
    label: 'Retro',
    colors: [
      null,
      '#4dd0e1', // I - cyan
      '#ffd54f', // O - yellow
      '#ba68c8', // T - purple
      '#81c784', // S - green
      '#e57373', // Z - red
      '#90caf9', // J - azul pálido
      '#ffb74d', // L - orange
      '#f06292', // + - rosa
      '#dce775', // U - lima
      '#4db6ac', // Y - teal
      '#fff176', // single - dorado (recompensa)
      '#a1887f', // 3×3 hueca - marrón grisáceo (reto)
    ],
    background: null,
    gridColor: null,
    drawBlock(context, x, y, color, size, alpha) {
      context.globalAlpha = alpha;
      context.fillStyle = color;
      context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
      // highlight
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
    },
  },

  neon: {
    name: 'neon',
    label: 'Neon',
    colors: [
      null,
      '#00f0ff', '#fff200', '#d400ff', '#39ff14', '#ff1f5a', '#2f7bff',
      '#ff8c00', '#ff2bd6', '#c6ff00', '#00ffb3', '#ffffff', '#9d8cff',
    ],
    background: '#000000',
    gridColor: '#111122',
    drawBlock(context, x, y, color, size, alpha) {
      const px = x * size, py = y * size;
      context.shadowColor = color;
      context.shadowBlur = size * 0.45;
      // relleno tenue
      context.globalAlpha = alpha * 0.25;
      context.fillStyle = color;
      context.fillRect(px + 3, py + 3, size - 6, size - 6);
      // contorno brillante
      context.globalAlpha = alpha;
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.strokeRect(px + 3, py + 3, size - 6, size - 6);
      context.shadowBlur = 0; // no contaminar otros trazos
    },
  },

  pastel: {
    name: 'pastel',
    label: 'Pastel',
    colors: [
      null,
      '#a8e6ef', '#fdf1a8', '#d7b8f3', '#b9e4c9', '#f7b2b7', '#b5d0f7',
      '#fcd5a5', '#f8bbd9', '#e6f0a3', '#a6dcd3', '#fff5b8', '#d1c4bd',
    ],
    background: null,
    gridColor: null,
    drawBlock(context, x, y, color, size, alpha) {
      const px = x * size + 2, py = y * size + 2, s = size - 4;
      context.globalAlpha = alpha;
      context.fillStyle = color;
      roundRectPath(context, px, py, s, s, size * 0.25);
      context.fill();
      context.strokeStyle = 'rgba(0,0,0,0.12)';
      context.lineWidth = 1;
      context.stroke();
      // brillo suave
      context.fillStyle = 'rgba(255,255,255,0.4)';
      roundRectPath(context, px + s * 0.18, py + s * 0.12, s * 0.5, s * 0.18, s * 0.09);
      context.fill();
    },
  },

  pixel: {
    name: 'pixel',
    label: 'Pixel art',
    colors: [
      null,
      '#3cbcfc', '#f8b800', '#b53cfc', '#58d854', '#f83800', '#0078f8',
      '#fc7460', '#f878f8', '#b8f818', '#00b8a8', '#fcfc00', '#ac7c00',
    ],
    background: null,
    gridColor: null,
    drawBlock(context, x, y, color, size, alpha) {
      const N = 5; // cuadrícula N×N de sub-píxeles
      const px = x * size, py = y * size;
      context.globalAlpha = alpha;
      context.fillStyle = color;
      context.fillRect(px, py, size, size);
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          let shade = null;
          if (r === N - 1 || c === N - 1) shade = 'rgba(0,0,0,0.38)';          // bisel sombra
          else if (r === 0 || c === 0) shade = 'rgba(255,255,255,0.45)';       // bisel luz
          else if (r === 1 && c === 1) shade = 'rgba(255,255,255,0.7)';        // reflejo
          else if ((r + c) % 2 === 0) shade = 'rgba(0,0,0,0.12)';              // tramado
          if (!shade) continue;
          const x0 = px + Math.round((c * size) / N), x1 = px + Math.round(((c + 1) * size) / N);
          const y0 = py + Math.round((r * size) / N), y1 = py + Math.round(((r + 1) * size) / N);
          context.fillStyle = shade;
          context.fillRect(x0, y0, x1 - x0, y1 - y0);
        }
      }
      // contorno de píxel oscuro
      context.strokeStyle = 'rgba(0,0,0,0.6)';
      context.lineWidth = 1;
      context.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
    },
  },
};

const DEFAULT_SKIN = 'retro';
let activeSkin = SKINS[DEFAULT_SKIN];
let COLORS = activeSkin.colors;

// Pinta el fondo propio de la skin (si lo tiene) tras el clearRect del canvas
function paintSkinBackground(context, canvasEl) {
  if (!activeSkin.background) return;
  context.fillStyle = activeSkin.background;
  context.fillRect(0, 0, canvasEl.width, canvasEl.height);
}

function loadSkin() {
  try {
    const saved = localStorage.getItem('skin');
    return SKINS[saved] ? saved : DEFAULT_SKIN;
  } catch { return DEFAULT_SKIN; }
}

function applySkin(name) {
  activeSkin = SKINS[name] || SKINS[DEFAULT_SKIN];
  COLORS = activeSkin.colors;
  document.documentElement.dataset.skin = activeSkin.name;
  // repinta también en pausa / game over (current/next viven en game.js)
  if (typeof current !== 'undefined' && current) draw();
  if (typeof next !== 'undefined' && next) drawNext();
}

const skinSelect = document.getElementById('skin-select');
for (const skin of Object.values(SKINS)) {
  const opt = document.createElement('option');
  opt.value = skin.name;
  opt.textContent = skin.label;
  skinSelect.appendChild(opt);
}

skinSelect.addEventListener('change', () => {
  try { localStorage.setItem('skin', skinSelect.value); } catch {}
  applySkin(skinSelect.value);
  skinSelect.blur(); // evita que flechas/Space cambien la opción durante el juego
});

skinSelect.value = loadSkin();
applySkin(skinSelect.value);
