/**
 * Node Router — Interactive Playable Web Preview
 * Implements:
 *  - 3 verified 100%-coverage boards (4x4 First Spark, 5x5 Slate Monolith, 5x5 Kyoto Dusk)
 *  - Sculpted-Slate Monoliths with carved X-grooves & center diamond
 *  - Colorblind geometric glyphs inside concentric glowing node rings
 *  - Smooth orthogonal drag routing, path truncation, and 25-state undo stack
 *  - Dual-Mode Ghost Hint (Stage 1: glowing golden ghost ribbon + traveling bead -> Stage 2A manual trace or Stage 2B "Fill Path")
 *  - Optional Web Audio C-Major pentatonic chimes (off by default)
 */
(function () {
  'use strict';

  var canvas = document.getElementById('puzzle-canvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var LEVELS = [
    {
      id: 0,
      name: 'First Spark',
      desc: '4\u00d74 Warm-Up \u2022 Fill all 16 open cells',
      size: 4,
      monoliths: [],
      pairs: [
        {
          id: 0,
          color: '#29d8ff',
          glyph: 'circle',
          endpoints: [
            [0, 0],
            [2, 1]
          ],
          solution: [
            [0, 0],
            [1, 0],
            [2, 0],
            [3, 0],
            [3, 1],
            [2, 1]
          ]
        },
        {
          id: 1,
          color: '#ffad29',
          glyph: 'diamond',
          endpoints: [
            [1, 1],
            [1, 3]
          ],
          solution: [
            [1, 1],
            [0, 1],
            [0, 2],
            [0, 3],
            [1, 3]
          ]
        },
        {
          id: 2,
          color: '#1ee38f',
          glyph: 'triangle',
          endpoints: [
            [1, 2],
            [2, 3]
          ],
          solution: [
            [1, 2],
            [2, 2],
            [3, 2],
            [3, 3],
            [2, 3]
          ]
        }
      ]
    },
    {
      id: 1,
      name: 'Slate Monolith',
      desc: '5\u00d75 Monoliths \u2022 Route around 2 slate blocks',
      size: 5,
      monoliths: [
        [2, 1],
        [1, 3]
      ],
      pairs: [
        {
          id: 0,
          color: '#29d8ff',
          glyph: 'circle',
          endpoints: [
            [0, 1],
            [3, 1]
          ],
          solution: [
            [0, 1],
            [0, 0],
            [1, 0],
            [2, 0],
            [3, 0],
            [3, 1]
          ]
        },
        {
          id: 1,
          color: '#ffad29',
          glyph: 'diamond',
          endpoints: [
            [1, 1],
            [1, 4]
          ],
          solution: [
            [1, 1],
            [1, 2],
            [0, 2],
            [0, 3],
            [0, 4],
            [1, 4]
          ]
        },
        {
          id: 2,
          color: '#ff5c77',
          glyph: 'square',
          endpoints: [
            [4, 0],
            [3, 4]
          ],
          solution: [
            [4, 0],
            [4, 1],
            [4, 2],
            [4, 3],
            [4, 4],
            [3, 4]
          ]
        },
        {
          id: 3,
          color: '#a87aff',
          glyph: 'triangle',
          endpoints: [
            [2, 2],
            [2, 4]
          ],
          solution: [
            [2, 2],
            [3, 2],
            [3, 3],
            [2, 3],
            [2, 4]
          ]
        }
      ]
    },
    {
      id: 2,
      name: 'Kyoto Dusk',
      desc: '5\u00d75 Harmony \u2022 5 circuits & center monolith',
      size: 5,
      monoliths: [[3, 2]],
      pairs: [
        {
          id: 0,
          color: '#29d8ff',
          glyph: 'circle',
          endpoints: [
            [1, 1],
            [2, 0]
          ],
          solution: [
            [1, 1],
            [0, 1],
            [0, 0],
            [1, 0],
            [2, 0]
          ]
        },
        {
          id: 1,
          color: '#ffad29',
          glyph: 'diamond',
          endpoints: [
            [2, 1],
            [4, 1]
          ],
          solution: [
            [2, 1],
            [3, 1],
            [3, 0],
            [4, 0],
            [4, 1]
          ]
        },
        {
          id: 2,
          color: '#1ee38f',
          glyph: 'triangle',
          endpoints: [
            [2, 2],
            [1, 3]
          ],
          solution: [
            [2, 2],
            [1, 2],
            [0, 2],
            [0, 3],
            [1, 3]
          ]
        },
        {
          id: 3,
          color: '#ff5c77',
          glyph: 'square',
          endpoints: [
            [0, 4],
            [2, 3]
          ],
          solution: [
            [0, 4],
            [1, 4],
            [2, 4],
            [2, 3]
          ]
        },
        {
          id: 4,
          color: '#4d8dff',
          glyph: 'plus',
          endpoints: [
            [3, 3],
            [4, 2]
          ],
          solution: [
            [3, 3],
            [3, 4],
            [4, 4],
            [4, 3],
            [4, 2]
          ]
        }
      ]
    }
  ];

  /* ----------------------------------------------------------------------
   * Optional Web Audio C-Major Pentatonic Chimes (Off by Default)
   * ---------------------------------------------------------------------- */
  var PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
  var soundEnabled = false;
  var audioCtx = null;

  function playChime(stepIndex, isWin) {
    if (!soundEnabled) return;
    var AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    var now = audioCtx.currentTime;
    var notes = isWin ? [523.25, 659.25, 783.99, 1046.5] : [PENTATONIC_HZ[stepIndex % PENTATONIC_HZ.length]];
    for (var i = 0; i < notes.length; i++) {
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      var t0 = now + i * 0.065;
      osc.type = isWin ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(notes[i], t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(isWin ? 0.07 : 0.055, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (isWin ? 0.55 : 0.22));
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + (isWin ? 0.58 : 0.25));
    }
  }

  /* ----------------------------------------------------------------------
   * Game State
   * ---------------------------------------------------------------------- */
  var currentLevelIndex = 0;
  var level = LEVELS[0];
  var paths = {}; // pairId -> Array<[col, row]>
  var undoStack = [];
  var moveCount = 0;
  var activePairId = null;
  var activePointerId = null;
  var strokeSnapshot = null;
  var activeGhostPairId = null;
  var verifiedPairs = {};
  var won = false;
  var ghostRaf = null;
  var ghostStartTime = performance.now();

  var boardSizePx = 420;
  var paddingPx = 18;
  var cellPx = 80;

  var descEl = document.getElementById('puzzle-level-desc');
  var statsEl = document.getElementById('puzzle-stats');
  var undoBtn = document.getElementById('puzzle-undo-btn');
  var hintBtn = document.getElementById('puzzle-hint-btn');
  var resetBtn = document.getElementById('puzzle-reset-btn');
  var winOverlay = document.getElementById('puzzle-win-overlay');
  var winMetaEl = document.getElementById('puzzle-win-meta');
  var nextBtn = document.getElementById('puzzle-next-btn');
  var replayBtn = document.getElementById('puzzle-replay-btn');
  var soundBtn = document.getElementById('puzzle-sound-btn');
  var tabBtns = document.querySelectorAll('[data-puzzle-level]');

  function keyOf(c, r) {
    return c + ',' + r;
  }

  function sameCell(a, b) {
    return a && b && a[0] === b[0] && a[1] === b[1];
  }

  function clonePaths(src) {
    var copy = {};
    var keys = Object.keys(src);
    for (var i = 0; i < keys.length; i++) {
      var arr = src[keys[i]];
      copy[keys[i]] = arr.map(function (cell) {
        return [cell[0], cell[1]];
      });
    }
    return copy;
  }

  function isMonolith(c, r) {
    for (var i = 0; i < level.monoliths.length; i++) {
      if (level.monoliths[i][0] === c && level.monoliths[i][1] === r) {
        return true;
      }
    }
    return false;
  }

  function getEndpointPair(c, r) {
    for (var i = 0; i < level.pairs.length; i++) {
      var p = level.pairs[i];
      if (sameCell(p.endpoints[0], [c, r]) || sameCell(p.endpoints[1], [c, r])) {
        return p;
      }
    }
    return null;
  }

  function isPairComplete(pair) {
    var p = paths[pair.id] || [];
    if (p.length < 2) return false;
    var first = p[0];
    var last = p[p.length - 1];
    return (
      (sameCell(first, pair.endpoints[0]) && sameCell(last, pair.endpoints[1])) ||
      (sameCell(first, pair.endpoints[1]) && sameCell(last, pair.endpoints[0]))
    );
  }

  function matchesSolution(pathArr, sol) {
    if (!pathArr || pathArr.length !== sol.length) return false;
    var forward = true;
    var backward = true;
    for (var i = 0; i < sol.length; i++) {
      if (!sameCell(pathArr[i], sol[i])) forward = false;
      if (!sameCell(pathArr[i], sol[sol.length - 1 - i])) backward = false;
    }
    return forward || backward;
  }

  function getCoverageStats() {
    var totalOpen = level.size * level.size - level.monoliths.length;
    var occupied = {};
    for (var i = 0; i < level.pairs.length; i++) {
      var p = paths[level.pairs[i].id] || [];
      if (p.length < 2) continue; // exclude length-1 stubs
      for (var j = 0; j < p.length; j++) {
        occupied[keyOf(p[j][0], p[j][1])] = true;
      }
    }
    var count = Object.keys(occupied).length;
    var pct = totalOpen > 0 ? Math.round((count / totalOpen) * 100) : 0;
    return { count: count, total: totalOpen, pct: pct };
  }

  function updateHud() {
    var cov = getCoverageStats();
    if (statsEl) {
      statsEl.textContent = 'Moves: ' + moveCount + ' \u2022 ' + cov.pct + '%';
    }
    if (undoBtn) {
      undoBtn.disabled = undoStack.length === 0;
    }
    if (hintBtn) {
      var ghostActive = activeGhostPairId !== null;
      hintBtn.setAttribute('data-ghost-active', String(ghostActive));
      hintBtn.textContent = ghostActive ? 'Fill Path' : 'Hint';
    }
  }

  function checkVerifiedAndWin() {
    // Verify manual ghost trace completion
    if (activeGhostPairId !== null) {
      var gp = level.pairs[activeGhostPairId];
      if (gp && matchesSolution(paths[gp.id], gp.solution)) {
        verifiedPairs[gp.id] = true;
        activeGhostPairId = null;
      }
    }

    // Clear verification if player broke a verified pair
    var vKeys = Object.keys(verifiedPairs);
    for (var k = 0; k < vKeys.length; k++) {
      var pid = parseInt(vKeys[k], 10);
      if (!matchesSolution(paths[pid], level.pairs[pid].solution)) {
        delete verifiedPairs[pid];
      }
    }

    var allDone = true;
    for (var i = 0; i < level.pairs.length; i++) {
      if (!isPairComplete(level.pairs[i])) {
        allDone = false;
        break;
      }
    }
    var cov = getCoverageStats();
    if (allDone && cov.count === cov.total && !won) {
      won = true;
      activeGhostPairId = null;
      playChime(0, true);
      if (winMetaEl) {
        winMetaEl.textContent =
          level.name + ' cleared in ' + moveCount + ' moves with 100% grid coverage.';
      }
      if (winOverlay) {
        winOverlay.hidden = false;
      }
    }
    updateHud();
    syncGhostAnimation();
  }

  function loadLevel(index) {
    currentLevelIndex = ((index % LEVELS.length) + LEVELS.length) % LEVELS.length;
    level = LEVELS[currentLevelIndex];
    paths = {};
    for (var i = 0; i < level.pairs.length; i++) {
      paths[level.pairs[i].id] = [];
    }
    undoStack = [];
    moveCount = 0;
    activePairId = null;
    activePointerId = null;
    strokeSnapshot = null;
    activeGhostPairId = null;
    verifiedPairs = {};
    won = false;

    if (winOverlay) winOverlay.hidden = true;
    if (descEl) descEl.textContent = level.desc;
    for (var t = 0; t < tabBtns.length; t++) {
      var isCurrent = parseInt(tabBtns[t].getAttribute('data-puzzle-level'), 10) === currentLevelIndex;
      tabBtns[t].setAttribute('aria-pressed', String(isCurrent));
    }

    updateHud();
    syncGhostAnimation();
    draw();
  }

  function pushUndo(snapshot) {
    undoStack.push({
      paths: clonePaths(snapshot),
      moveCount: moveCount
    });
    if (undoStack.length > 25) {
      undoStack.shift();
    }
  }

  /* ----------------------------------------------------------------------
   * Canvas Sizing & Drawing
   * ---------------------------------------------------------------------- */
  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    var cssSize = Math.max(240, Math.floor(rect.width));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(cssSize * dpr);
    canvas.height = Math.floor(cssSize * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    boardSizePx = cssSize;
    paddingPx = Math.round(cssSize * 0.045);
    cellPx = (boardSizePx - paddingPx * 2) / level.size;
  }

  function cellCenter(c, r) {
    return [paddingPx + (c + 0.5) * cellPx, paddingPx + (r + 0.5) * cellPx];
  }

  function roundRectPath(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawMonolith(c, r) {
    var x = paddingPx + c * cellPx + 4;
    var y = paddingPx + r * cellPx + 4;
    var size = cellPx - 8;

    // Drop shadow
    ctx.fillStyle = 'rgba(2, 5, 12, 0.55)';
    roundRectPath(x + 2, y + 3, size, size, 9);
    ctx.fill();

    // Outer slate block
    ctx.fillStyle = '#182133';
    roundRectPath(x, y, size, size, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 160, 210, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner chamfered bevel
    var inset = Math.max(5, size * 0.14);
    ctx.fillStyle = '#111827';
    roundRectPath(x + inset, y + inset, size - inset * 2, size - inset * 2, 5);
    ctx.fill();

    // Carved X-grooves
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + inset + 3, y + inset + 3);
    ctx.lineTo(x + size - inset - 3, y + size - inset - 3);
    ctx.moveTo(x + size - inset - 3, y + inset + 3);
    ctx.lineTo(x + inset + 3, y + size - inset - 3);
    ctx.stroke();

    // Center diamond
    var cx = x + size / 2;
    var cy = y + size / 2;
    var dr = Math.max(4, size * 0.11);
    ctx.fillStyle = '#24314a';
    ctx.strokeStyle = 'rgba(148, 178, 224, 0.35)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - dr);
    ctx.lineTo(cx + dr, cy);
    ctx.lineTo(cx, cy + dr);
    ctx.lineTo(cx - dr, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawGlyph(cx, cy, glyph, color) {
    var r = Math.max(4, cellPx * 0.11);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;

    if (glyph === 'circle') {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    } else if (glyph === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r, cy);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r, cy);
      ctx.closePath();
      ctx.fill();
    } else if (glyph === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.9, cy + r * 0.75);
      ctx.lineTo(cx - r * 0.9, cy + r * 0.75);
      ctx.closePath();
      ctx.fill();
    } else if (glyph === 'square') {
      var s = r * 1.3;
      ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
    } else if (glyph === 'plus') {
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPathRibbon(cells, color, width, alpha, glowPx) {
    if (!cells || cells.length < 2) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    if (glowPx > 0) {
      ctx.shadowColor = color;
      ctx.shadowBlur = glowPx;
    }
    ctx.beginPath();
    var p0 = cellCenter(cells[0][0], cells[0][1]);
    ctx.moveTo(p0[0], p0[1]);
    for (var i = 1; i < cells.length; i++) {
      var pt = cellCenter(cells[i][0], cells[i][1]);
      ctx.lineTo(pt[0], pt[1]);
    }
    ctx.stroke();
    ctx.restore();
  }

  function draw() {
    resizeCanvas();
    var now = performance.now();
    var t = (now - ghostStartTime) * 0.001;

    // Smoked-glass board backdrop
    ctx.fillStyle = 'rgba(13, 20, 34, 0.94)';
    roundRectPath(0, 0, boardSizePx, boardSizePx, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 175, 225, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Top sheen
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(18, 1.5);
    ctx.lineTo(boardSizePx - 18, 1.5);
    ctx.stroke();

    // Grid cells & center dots
    for (var r = 0; r < level.size; r++) {
      for (var c = 0; c < level.size; c++) {
        var x = paddingPx + c * cellPx;
        var y = paddingPx + r * cellPx;
        ctx.fillStyle = 'rgba(24, 34, 56, 0.45)';
        ctx.fillRect(x + 1, y + 1, cellPx - 2, cellPx - 2);
        ctx.strokeStyle = 'rgba(148, 178, 224, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, cellPx - 1, cellPx - 1);

        if (!isMonolith(c, r) && !getEndpointPair(c, r)) {
          ctx.fillStyle = 'rgba(184, 197, 220, 0.24)';
          ctx.beginPath();
          ctx.arc(x + cellPx / 2, y + cellPx / 2, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Sculpted-Slate Monoliths
    for (var m = 0; m < level.monoliths.length; m++) {
      drawMonolith(level.monoliths[m][0], level.monoliths[m][1]);
    }

    // Player paths
    var pipeWidth = Math.max(12, cellPx * 0.28);
    for (var i = 0; i < level.pairs.length; i++) {
      var pair = level.pairs[i];
      var p = paths[pair.id];
      if (!p || p.length < 2) continue;
      var complete = isPairComplete(pair);
      drawPathRibbon(p, pair.color, pipeWidth, complete ? 0.94 : 0.8, complete ? 16 : 10);
      drawPathRibbon(
        p,
        verifiedPairs[pair.id] ? '#ffe08c' : '#ffffff',
        Math.max(3, pipeWidth * 0.26),
        verifiedPairs[pair.id] ? 0.72 : 0.48,
        0
      );
    }

    // Active Ghost Hint Ribbon & Traveling Light Bead
    if (activeGhostPairId !== null) {
      var gp = level.pairs[activeGhostPairId];
      if (gp) {
        var pulse = 0.52 + 0.25 * Math.sin(t * 3.2);
        drawPathRibbon(gp.solution, '#ffe08c', pipeWidth * 0.78, pulse * 0.5, 14);
        drawPathRibbon(gp.solution, '#fff4cc', Math.max(3.5, pipeWidth * 0.24), 0.85, 6);

        // Traveling bead along solution
        var totalSegs = gp.solution.length - 1;
        if (totalSegs > 0) {
          var progress = ((t / 2.2) % 1) * totalSegs;
          var segIdx = Math.min(totalSegs - 1, Math.floor(progress));
          var frac = progress - segIdx;
          var a = cellCenter(gp.solution[segIdx][0], gp.solution[segIdx][1]);
          var b = cellCenter(gp.solution[segIdx + 1][0], gp.solution[segIdx + 1][1]);
          var bx = a[0] + (b[0] - a[0]) * frac;
          var by = a[1] + (b[1] - a[1]) * frac;

          ctx.save();
          ctx.fillStyle = '#fff9db';
          ctx.shadowColor = '#ffe08c';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(bx, by, Math.max(5, cellPx * 0.085), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // Endpoints (concentric glowing rings + glyphs)
    var nodeRadius = Math.max(14, cellPx * 0.31);
    for (var n = 0; n < level.pairs.length; n++) {
      var np = level.pairs[n];
      var completed = isPairComplete(np);
      var isGhostTarget = activeGhostPairId === np.id;

      for (var e = 0; e < 2; e++) {
        var ep = np.endpoints[e];
        var center = cellCenter(ep[0], ep[1]);
        var cx = center[0];
        var cy = center[1];

        if (completed || isGhostTarget) {
          ctx.save();
          ctx.strokeStyle = isGhostTarget ? '#ffe08c' : np.color;
          ctx.globalAlpha = isGhostTarget ? 0.55 + 0.25 * Math.sin(t * 4) : 0.42;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx, cy, nodeRadius * 1.24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Dark node base
        ctx.fillStyle = '#0c1322';
        ctx.beginPath();
        ctx.arc(cx, cy, nodeRadius, 0, Math.PI * 2);
        ctx.fill();

        // Colored ring
        ctx.save();
        ctx.strokeStyle = np.color;
        ctx.lineWidth = Math.max(3.2, nodeRadius * 0.22);
        ctx.shadowColor = np.color;
        ctx.shadowBlur = completed ? 14 : 7;
        ctx.beginPath();
        ctx.arc(cx, cy, nodeRadius * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawGlyph(cx, cy, np.glyph, np.color);
      }
    }
  }

  function syncGhostAnimation() {
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (activeGhostPairId !== null && !reduced) {
      if (!ghostRaf) {
        var tick = function () {
          if (activeGhostPairId === null) {
            ghostRaf = null;
            return;
          }
          draw();
          ghostRaf = window.requestAnimationFrame(tick);
        };
        ghostRaf = window.requestAnimationFrame(tick);
      }
    } else if (ghostRaf) {
      window.cancelAnimationFrame(ghostRaf);
      ghostRaf = null;
    }
  }

  /* ----------------------------------------------------------------------
   * Pointer Input & Orthogonal Step Interpolation
   * ---------------------------------------------------------------------- */
  function pointToCell(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    var x = clientX - rect.left;
    var y = clientY - rect.top;
    var c = Math.floor((x - paddingPx) / cellPx);
    var r = Math.floor((y - paddingPx) / cellPx);
    if (c < 0 || r < 0 || c >= level.size || r >= level.size) {
      return null;
    }
    return [c, r];
  }

  function findPairOccupying(c, r) {
    var ids = Object.keys(paths);
    for (var i = 0; i < ids.length; i++) {
      var pid = parseInt(ids[i], 10);
      var arr = paths[pid];
      for (var j = 0; j < arr.length; j++) {
        if (arr[j][0] === c && arr[j][1] === r) {
          return { pairId: pid, index: j };
        }
      }
    }
    return null;
  }

  function stepIntoCell(c, r) {
    if (activePairId === null || won) return;
    if (isMonolith(c, r)) return;

    var pair = level.pairs[activePairId];
    var arr = paths[activePairId];
    if (!arr || arr.length === 0) return;

    var tip = arr[arr.length - 1];
    if (tip[0] === c && tip[1] === r) return;

    // Backtrack if stepping onto an earlier cell of our own path
    for (var b = 0; b < arr.length - 1; b++) {
      if (arr[b][0] === c && arr[b][1] === r) {
        paths[activePairId] = arr.slice(0, b + 1);
        playChime(paths[activePairId].length, false);
        updateHud();
        draw();
        return;
      }
    }

    // Do not extend past an already completed pair
    if (isPairComplete(pair)) return;

    // Must be orthogonal neighbor
    var dc = c - tip[0];
    var dr = r - tip[1];
    if (Math.abs(dc) + Math.abs(dr) !== 1) return;

    // Cannot step on another pair's endpoint
    var epPair = getEndpointPair(c, r);
    if (epPair && epPair.id !== activePairId) return;

    // If crossing another pair's path, truncate that other pair before the crossed cell
    var occ = findPairOccupying(c, r);
    if (occ && occ.pairId !== activePairId) {
      var otherArr = paths[occ.pairId];
      if (occ.index <= 1) {
        paths[occ.pairId] = [];
      } else {
        paths[occ.pairId] = otherArr.slice(0, occ.index);
      }
    }

    arr.push([c, r]);
    playChime(arr.length, false);
    updateHud();
    draw();
  }

  function handleStepToward(targetCell) {
    if (activePairId === null || !targetCell) return;
    var arr = paths[activePairId];
    if (!arr || arr.length === 0) return;

    // Interpolate orthogonal steps for quick pointer sweeps
    var guard = 0;
    while (guard < 8) {
      guard++;
      var tip = arr[arr.length - 1];
      if (tip[0] === targetCell[0] && tip[1] === targetCell[1]) break;
      var dx = targetCell[0] - tip[0];
      var dy = targetCell[1] - tip[1];
      if (Math.abs(dx) + Math.abs(dy) === 1) {
        stepIntoCell(targetCell[0], targetCell[1]);
        break;
      }
      var nextC = tip[0];
      var nextR = tip[1];
      if (Math.abs(dx) >= Math.abs(dy)) {
        nextC += dx > 0 ? 1 : -1;
      } else {
        nextR += dy > 0 ? 1 : -1;
      }
      var beforeLen = arr.length;
      stepIntoCell(nextC, nextR);
      if (arr.length === beforeLen && (arr[arr.length - 1][0] === tip[0] && arr[arr.length - 1][1] === tip[1])) {
        // Try alternate axis once if blocked by monolith/endpoint
        if (nextC !== tip[0] && dy !== 0) {
          stepIntoCell(tip[0], tip[1] + (dy > 0 ? 1 : -1));
        } else if (nextR !== tip[1] && dx !== 0) {
          stepIntoCell(tip[0] + (dx > 0 ? 1 : -1), tip[1]);
        }
        break;
      }
    }
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (won) return;
    var cell = pointToCell(e.clientX, e.clientY);
    if (!cell || isMonolith(cell[0], cell[1])) return;

    var epPair = getEndpointPair(cell[0], cell[1]);
    var occ = findPairOccupying(cell[0], cell[1]);

    if (epPair) {
      strokeSnapshot = clonePaths(paths);
      activePairId = epPair.id;
      paths[activePairId] = [[cell[0], cell[1]]];
      playChime(1, false);
    } else if (occ) {
      strokeSnapshot = clonePaths(paths);
      activePairId = occ.pairId;
      paths[activePairId] = paths[activePairId].slice(0, occ.index + 1);
      playChime(paths[activePairId].length, false);
    } else {
      return;
    }

    activePointerId = e.pointerId;
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
    updateHud();
    draw();
  });

  canvas.addEventListener('pointermove', function (e) {
    if (activePairId === null || e.pointerId !== activePointerId) return;
    var cell = pointToCell(e.clientX, e.clientY);
    if (cell) {
      handleStepToward(cell);
    }
  });

  function finishStroke(e) {
    if (activePairId === null || e.pointerId !== activePointerId) return;
    // Clear length-1 stubs on release
    var p = paths[activePairId];
    if (p && p.length < 2) {
      paths[activePairId] = [];
    }

    if (strokeSnapshot && JSON.stringify(strokeSnapshot) !== JSON.stringify(paths)) {
      pushUndo(strokeSnapshot);
      moveCount++;
    }

    activePairId = null;
    activePointerId = null;
    strokeSnapshot = null;
    checkVerifiedAndWin();
    draw();
  }

  canvas.addEventListener('pointerup', finishStroke);
  canvas.addEventListener('pointercancel', finishStroke);

  /* ----------------------------------------------------------------------
   * HUD Buttons: Undo, Dual-Mode Ghost Hint, Reset, Level Tabs, Sound
   * ---------------------------------------------------------------------- */
  if (undoBtn) {
    undoBtn.addEventListener('click', function () {
      if (undoStack.length === 0 || won) return;
      var prev = undoStack.pop();
      paths = prev.paths;
      moveCount = prev.moveCount;
      checkVerifiedAndWin();
      draw();
    });
  }

  if (hintBtn) {
    hintBtn.addEventListener('click', function () {
      if (won) return;

      // Stage 2B: Free auto-fill when Ghost Hint is active
      if (activeGhostPairId !== null) {
        var gp = level.pairs[activeGhostPairId];
        if (gp) {
          pushUndo(paths);
          // Clear conflicting cells on other pairs along solution
          for (var s = 0; s < gp.solution.length; s++) {
            var sc = gp.solution[s];
            var occ = findPairOccupying(sc[0], sc[1]);
            if (occ && occ.pairId !== gp.id) {
              paths[occ.pairId] = occ.index <= 1 ? [] : paths[occ.pairId].slice(0, occ.index);
            }
          }
          paths[gp.id] = gp.solution.map(function (c) {
            return [c[0], c[1]];
          });
          verifiedPairs[gp.id] = true;
          activeGhostPairId = null;
          moveCount++;
          playChime(gp.solution.length, false);
          checkVerifiedAndWin();
          draw();
        }
        return;
      }

      // Stage 1: Reveal glowing Ghost Hint on first unsolved/unmatched pair
      for (var i = 0; i < level.pairs.length; i++) {
        var pair = level.pairs[i];
        if (!matchesSolution(paths[pair.id], pair.solution)) {
          activeGhostPairId = pair.id;
          ghostStartTime = performance.now();
          playChime(3, false);
          updateHud();
          syncGhostAnimation();
          draw();
          return;
        }
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      if (won) return;
      var hasAny = false;
      for (var i = 0; i < level.pairs.length; i++) {
        if ((paths[level.pairs[i].id] || []).length > 0) {
          hasAny = true;
          break;
        }
      }
      if (!hasAny) return;
      pushUndo(paths);
      for (var j = 0; j < level.pairs.length; j++) {
        paths[level.pairs[j].id] = [];
      }
      verifiedPairs = {};
      // Preserve activeGhostPairId intentionally (matches Node Router board.gd)
      updateHud();
      draw();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      loadLevel(currentLevelIndex + 1);
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', function () {
      loadLevel(currentLevelIndex);
    });
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', function () {
      soundEnabled = !soundEnabled;
      soundBtn.setAttribute('aria-pressed', String(soundEnabled));
      soundBtn.textContent = soundEnabled ? 'Chimes: On' : 'Chimes: Off';
      if (soundEnabled) {
        playChime(0, false);
      }
    });
  }

  for (var t = 0; t < tabBtns.length; t++) {
    tabBtns[t].addEventListener('click', function (e) {
      var idx = parseInt(e.currentTarget.getAttribute('data-puzzle-level'), 10);
      if (!isNaN(idx)) {
        loadLevel(idx);
      }
    });
  }

  window.addEventListener('resize', draw);
  loadLevel(0);
})();
