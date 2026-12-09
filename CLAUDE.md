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

- `index.html`: DOM fijo — `<canvas id="board">` (300×600), `#next-canvas` (120×120), HUD (`#score`, `#lines`, `#level`), `#overlay` reutilizado para PAUSA y GAME OVER, `#restart-btn`. Carga `game.js` como script clásico al final del `<body>` (no módulo).
- `game.js`: toda la lógica, en estado global mutable (`board`, `current`, `next`, `score`, `lines`, `level`, `paused`, `gameOver`, `dropAccum`, `dropInterval`, `animId`…). `init()` reinicia todo y lo usa también el botón de reinicio.
  - Tablero: matriz `ROWS × COLS`; celda `0` = vacía, `1–12` = índice de `COLORS`/`PIECES` (el valor de cada celda de la pieza es su propio tipo, así `merge()` copia el color directamente).
  - Pieza: `{ type, shape, x, y }`; `shape` es matriz cuadrada copiada de `PIECES`. Rotación = `rotateCW` + wall kicks `[0,-1,1,-2,2]` en `tryRotate`.
  - Tipos: 1–7 estándar, 8 `+`, 9 `U`, 10 `Y` (4×4), 11 single 1×1, 12 3×3 hueca. `randomPiece()` usa `SPECIAL_CHANCE` para elegir de `SPECIAL_TYPES` (8,9,10,12); la single (11) solo sale vía `rewardPending` (lo activa un Tetris en `clearLines`, lo consume `spawn`). `makePiece(type)` crea la pieza. Máx. 4×4 por `#next-canvas` (120×120).
  - `collide(shape, ox, oy)` es el único chequeo de validez; permite `y < 0` (por encima del tablero).
  - Flujo: `loop` (`requestAnimationFrame`) acumula `dt` → baja pieza o `lockPiece()` → `merge()` + `clearLines()` + `spawn()`. Si la pieza recién generada colisiona → `endGame()`.
  - Pausa/fin cancelan el RAF con `cancelAnimationFrame(animId)`; reanudar llama `loop` directamente.
  - Puntuación: `LINE_SCORES[n] × level`; hard drop +2/celda, soft drop +1/fila. Nivel = `floor(lines/10)+1`; `dropInterval = max(100, 1000 − (level−1)×90)`.
  - Arranque: al cargar no se llama `init()` (queda `gameOver = true`); la partida empieza desde `#start-screen` (records.js). `init()` llama `Records.hideGameOver()`.
  - Combo: `combo` = piezas consecutivas que limpian ≥1 línea (`lockPiece` usa el valor devuelto por `clearLines()`); `maxCombo` = máximo de la partida.
  - El keydown global ignora eventos con target `input/textarea/select` (campo de nombre).
- `records.js` (script clásico cargado tras `game.js`, expone `Records = { onGameOver, hideGameOver }`): tabla de records en `localStorage` con try/catch — `records` (JSON, top 5 `{name, score, lines, level, date}` desc), `bestCombo`, `maxLines` (máximos históricos). Renderiza la pantalla de inicio (`#start-screen`: top 5, stats, Jugar/Enter, Resetear con `confirm()`) y la sección `#overlay-records` del overlay de game over (input de nombre si entra en el top, fila nueva resaltada). Nombres siempre vía `textContent`.
- `style.css`: tema oscuro; `.hidden` controla los overlays; atributo `[hidden]` oculta las piezas de records.

## Restricciones

- Si se cambian `COLS`, `ROWS` o `BLOCK`, ajustar `width`/`height` del canvas `#board` en `index.html` (`COLS×BLOCK` × `ROWS×BLOCK`).
