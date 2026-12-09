# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Tetris en JavaScript vanilla + HTML5 Canvas + CSS. Sin dependencias, sin `package.json`, sin build, sin tests ni linter. Idioma del proyecto (UI, README, comentarios): español.

## Ejecutar

Abrir `index.html` en el navegador, o servir estático (recomendado):

```bash
python -m http.server 8000   # luego http://localhost:8000
```

No hay suite de tests: verificar cambios jugando en el navegador.

## Arquitectura

- `index.html`: DOM fijo — `<canvas id="board">` (300×600), `#next-canvas` (120×120), HUD (`#score`, `#lines`, `#level`), `#overlay` reutilizado para PAUSA y GAME OVER, `#restart-btn`. `#skin-select` (opciones generadas por `skins.js`). Carga `skins.js` y luego `game.js` como scripts clásicos al final del `<body>` (no módulos; el orden importa).
- `skins.js`: skins visuales (Retro, Neon, Pastel, Pixel art). `SKINS[name] = { name, label, colors: [null, ...12], background, gridColor, drawBlock(context, x, y, color, size, alpha) }`; `background`/`gridColor` `null` = usar los del tema. Define los globales `COLORS` (paleta activa), `activeSkin`, `paintSkinBackground()`, `applySkin()`; persiste en `localStorage` clave `skin` y repinta board/next al cambiar (también en pausa/game over). Toda skin debe dar color a los 12 tipos y resetear estado de canvas que toque (p. ej. `shadowBlur = 0`).
- `game.js`: toda la lógica de juego, en estado global mutable (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `dropAccum`, `dropInterval`, `animId`…). `init()` reinicia todo y lo usa también el botón de reinicio.
  - Tablero: matriz `ROWS × COLS`; celda `0` = vacía, `1–12` = índice de `COLORS`/`PIECES` (el valor de cada celda de la pieza es su propio tipo, así `merge()` copia el color directamente). `drawBlock` delega en `activeSkin.drawBlock`; `draw`/`drawNext` llaman `paintSkinBackground` tras `clearRect`; `drawGrid` usa `activeSkin.gridColor || gridColor`.
  - Pieza: `{ type, shape, x, y }`; `shape` es matriz cuadrada copiada de `PIECES`. Rotación = `rotateCW` + wall kicks `[0,-1,1,-2,2]` en `tryRotate`.
  - Tipos: 1–7 estándar, 8 `+`, 9 `U`, 10 `Y` (4×4), 11 single 1×1, 12 3×3 hueca. `randomPiece()` usa `SPECIAL_CHANCE` para elegir de `SPECIAL_TYPES` (8,9,10,12); la single (11) solo sale vía `rewardPending` (lo activa un Tetris en `clearLines`, lo consume `spawn`). `makePiece(type)` crea la pieza. Máx. 4×4 por `#next-canvas` (120×120).
  - `collide(shape, ox, oy)` es el único chequeo de validez; permite `y < 0` (por encima del tablero).
  - Flujo: `loop` (`requestAnimationFrame`) acumula `dt` → baja pieza o `lockPiece()` → `merge()` + `clearLines()` + `spawn()`. Si la pieza recién generada colisiona → `endGame()`.
  - Pausa/fin cancelan el RAF con `cancelAnimationFrame(animId)`; reanudar llama `loop` directamente.
  - Puntuación: `LINE_SCORES[n] × level`; hard drop +2/celda, soft drop +1/fila. Nivel = `floor(lines/10)+1`; `dropInterval = max(100, 1000 − (level−1)×90)`.
- `style.css`: tema oscuro; `.hidden` controla el overlay.

## Restricciones

- Si se cambian `COLS`, `ROWS` o `BLOCK`, ajustar `width`/`height` del canvas `#board` en `index.html` (`COLS×BLOCK` × `ROWS×BLOCK`).
