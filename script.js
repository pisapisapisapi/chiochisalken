(function () {
      'use strict';

      /* ================= AUDIO (3.mp3) ================= */
      const bgMusic = document.getElementById('bgMusic');
      const musicBtn = document.getElementById('musicBtn');
      const iconSoundOn = document.getElementById('iconSoundOn');
      const iconSoundOff = document.getElementById('iconSoundOff');
      let musicStarted = false;
      let musicMuted = false;

      function updateMusicIcon() {
        const playing = !bgMusic.paused && !bgMusic.muted && !musicMuted;
        musicBtn.classList.toggle('playing', playing);
        iconSoundOn.style.display = playing ? 'block' : 'none';
        iconSoundOff.style.display = playing ? 'none' : 'block';
      }

      function tryStartMusic() {
        if (musicMuted) return;
        const p = bgMusic.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            musicStarted = true;
            updateMusicIcon();
          }).catch(() => {
            updateMusicIcon();
          });
        } else {
          musicStarted = true;
          updateMusicIcon();
        }
      }

      musicBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (bgMusic.paused) {
          musicMuted = false;
          tryStartMusic();
        } else {
          musicMuted = true;
          bgMusic.pause();
          updateMusicIcon();
        }
      });

      // Attempt autoplay gently, and guarantee start on first user gesture
      tryStartMusic();
      document.addEventListener('pointerdown', () => {
        if (!musicStarted && !musicMuted) tryStartMusic();
      }, { passive: true });

      /* ================= TOAST ================= */
      const toastEl = document.getElementById('toast');
      let toastTimer = null;
      function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
      }

      /* ================= AMBIENT SOFT PETALS (LIGHT SCREENS) ================= */
      const ambientCanvas = document.getElementById('ambientCanvas');
      const aCtx = ambientCanvas.getContext('2d');
      let aW = 0, aH = 0, aRaf = null, ambientRunning = true;
      const petals = [];
      for (let i = 0; i < 18; i++) {
        petals.push({
          x: Math.random(),
          y: Math.random(),
          r: 4 + Math.random() * 6,
          vy: 0.00045 + Math.random() * 0.0006,
          vx: (Math.random() - 0.5) * 0.00025,
          ang: Math.random() * 6.28,
          va: (Math.random() - 0.5) * 0.015,
          alpha: 0.25 + Math.random() * 0.35
        });
      }

      function resizeAmbient() {
        aW = window.innerWidth;
        aH = window.innerHeight;
        ambientCanvas.width = aW;
        ambientCanvas.height = aH;
      }
      resizeAmbient();

      function drawAmbient() {
        if (!ambientRunning) return;
        aRaf = requestAnimationFrame(drawAmbient);
        aCtx.clearRect(0, 0, aW, aH);
        for (let i = 0; i < petals.length; i++) {
          const p = petals[i];
          p.y += p.vy;
          p.x += p.vx + Math.sin(p.ang) * 0.00018;
          p.ang += p.va;
          if (p.y > 1.06) { p.y = -0.05; p.x = Math.random(); }
          if (p.x < -0.05) p.x = 1.05;
          if (p.x > 1.05) p.x = -0.05;
          aCtx.save();
          aCtx.translate(p.x * aW, p.y * aH);
          aCtx.rotate(p.ang);
          aCtx.globalAlpha = p.alpha;
          aCtx.fillStyle = i % 2 === 0 ? '#f4b6ca' : '#ffffff';
          aCtx.beginPath();
          aCtx.ellipse(0, 0, p.r * 1.15, p.r * 0.68, 0, 0, Math.PI * 2);
          aCtx.fill();
          aCtx.restore();
        }
      }
      aRaf = requestAnimationFrame(drawAmbient);

      function setAmbientActive(on) {
        ambientCanvas.style.opacity = on ? '1' : '0';
        if (on && !ambientRunning) {
          ambientRunning = true;
          aRaf = requestAnimationFrame(drawAmbient);
        } else if (!on && ambientRunning) {
          ambientRunning = false;
          if (aRaf !== null) { cancelAnimationFrame(aRaf); aRaf = null; }
        }
      }

      /* ================= NAVIGATION ================= */
      const screenVault = document.getElementById('screenVault');
      const screenMenu = document.getElementById('screenMenu');
      const screenLetter = document.getElementById('screenLetter');
      const screenFlower = document.getElementById('screenFlower');
      const finishOverlay = document.getElementById('finishOverlay');

      let choiceOneRead = false;

      function showScreen(target) {
        [screenVault, screenMenu, screenLetter, screenFlower].forEach((s) => {
          s.classList.toggle('active', s === target);
        });
        const isFlower = target === screenFlower;
        musicBtn.classList.toggle('dark-theme', isFlower);
        setAmbientActive(!isFlower);
        if (isFlower) {
          startFlowerEngine();
        } else {
          stopFlowerEngine();
        }
      }

      /* ================= 1. VAULT PIN (1011) ================= */
      const CORRECT_PIN = '1011';
      let currentPin = '';
      let pinLocked = false;
      const vaultCard = document.getElementById('vaultCard');
      const vaultDial = document.getElementById('vaultDial');
      const pinDots = document.querySelectorAll('#pinDots .pin-dot');
      const pinStatus = document.getElementById('pinStatus');
      const keypad = document.getElementById('keypad');

      function renderPinDots(state) {
        for (let i = 0; i < 4; i++) {
          const d = pinDots[i];
          d.classList.remove('filled', 'error', 'success');
          if (i < currentPin.length) {
            d.classList.add('filled');
            if (state === 'error') d.classList.add('error');
            if (state === 'success') d.classList.add('success');
          }
        }
      }

      function handlePinInput(val) {
        if (pinLocked) return;
        tryStartMusic();
        pinStatus.textContent = '';

        if (val === 'clear') {
          currentPin = '';
          renderPinDots();
          return;
        }
        if (val === 'back') {
          currentPin = currentPin.slice(0, -1);
          renderPinDots();
          return;
        }
        if (currentPin.length >= 4) return;
        currentPin += val;
        renderPinDots();

        if (currentPin.length === 4) {
          if (currentPin === CORRECT_PIN) {
            pinLocked = true;
            renderPinDots('success');
            vaultDial.classList.add('unlocked');
            pinStatus.style.color = '#7a3e54';
            pinStatus.textContent = 'Terbuka...';
            setTimeout(() => {
              vaultCard.classList.add('unlocking');
              setTimeout(() => {
                showScreen(screenMenu);
                vaultCard.classList.remove('unlocking');
                vaultDial.classList.remove('unlocked');
                pinLocked = false;
              }, 420);
            }, 480);
          } else {
            pinLocked = true;
            renderPinDots('error');
            pinStatus.style.color = '#b44a62';
            pinStatus.textContent = 'PIN salah, coba lagi';
            vaultCard.classList.remove('shake');
            void vaultCard.offsetWidth;
            vaultCard.classList.add('shake');
            setTimeout(() => {
              currentPin = '';
              renderPinDots();
              pinLocked = false;
            }, 620);
          }
        }
      }

      keypad.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const val = btn.dataset.val;
        const act = btn.dataset.action;
        if (val !== undefined) handlePinInput(val);
        else if (act) handlePinInput(act);
      });

      /* ================= 2. MENU ================= */
      const choiceOneBtn = document.getElementById('choiceOneBtn');
      const choiceTwoBtn = document.getElementById('choiceTwoBtn');
      const choiceTwoDesc = document.getElementById('choiceTwoDesc');
      const lockClosedSvg = document.getElementById('lockClosedSvg');
      const lockOpenSvg = document.getElementById('lockOpenSvg');

      function unlockChoiceTwo() {
        choiceOneRead = true;
        choiceTwoBtn.classList.remove('locked');
        lockClosedSvg.style.display = 'none';
        lockOpenSvg.style.display = 'block';
        choiceTwoDesc.textContent = 'Sudah terbuka. Sentuh untuk melihat bunga.';
      }

      choiceOneBtn.addEventListener('click', () => {
        unlockChoiceTwo();
        showScreen(screenLetter);
        startTypewriter();
      });

      choiceTwoBtn.addEventListener('click', () => {
        if (!choiceOneRead) {
          choiceTwoBtn.classList.remove('bump');
          void choiceTwoBtn.offsetWidth;
          choiceTwoBtn.classList.add('bump');
          showToast('Buka pilihan pertama terlebih dahulu');
          return;
        }
        showScreen(screenFlower);
      });

      /* ================= 3. LETTER (TYPEWRITER) ================= */
      const LETTER_MESSAGE = 'halooo, perkenalkan aku spiderman, kalo kamu spiderwomen kan. udah udah tau kok. salken moga dari awal aku dm aku cuma niat mau deket aja, soalnya emang lagi bubrah ini hati, jangan sakitin ya';
      const letterTextEl = document.getElementById('letterText');
      const letterActions = document.getElementById('letterActions');
      const goChoiceTwoBtn = document.getElementById('goChoiceTwoBtn');
      const backToMenuFromLetter = document.getElementById('backToMenuFromLetter');
      let typeTimer = null;

      function startTypewriter() {
        if (typeTimer) clearInterval(typeTimer);
        letterTextEl.textContent = '';
        letterActions.classList.remove('visible');
        let idx = 0;
        const cursor = document.createElement('span');
        cursor.className = 'letter-cursor';

        typeTimer = setInterval(() => {
          idx++;
          letterTextEl.textContent = LETTER_MESSAGE.slice(0, idx);
          letterTextEl.appendChild(cursor);
          if (idx >= LETTER_MESSAGE.length) {
            clearInterval(typeTimer);
            typeTimer = null;
            letterActions.classList.add('visible');
            setTimeout(() => {
              if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
            }, 900);
          }
        }, 28);
      }

      // Allow tapping the letter text to finish typing immediately
      letterTextEl.addEventListener('click', () => {
        if (typeTimer) {
          clearInterval(typeTimer);
          typeTimer = null;
          letterTextEl.textContent = LETTER_MESSAGE;
          letterActions.classList.add('visible');
        }
      });

      goChoiceTwoBtn.addEventListener('click', () => {
        showScreen(screenFlower);
      });

      backToMenuFromLetter.addEventListener('click', () => {
        showScreen(screenMenu);
      });

      /* ================= 4. 3D FLOWER ENGINE (OCHI) ================= */
      const fCanvas = document.getElementById('flowerCanvas');
      const fCtx = fCanvas.getContext('2d', { alpha: false, desynchronized: true });
      const flowerHint = document.getElementById('flowerHint');
      const btnRotate = document.getElementById('btnRotate');
      const btnZoom = document.getElementById('btnZoom');
      const btnReplay = document.getElementById('btnReplay');
      const btnQuality = document.getElementById('btnQuality');
      const btnFinish = document.getElementById('btnFinish');
      const returnFlowerBtn = document.getElementById('returnFlowerBtn');
      const restartAllBtn = document.getElementById('restartAllBtn');

      const LETTERS = ['o', 'c', 'h', 'i'];
      const SHADE_BINS = 6;
      const DEPTH_BINS = 64;

      const MAT_LILY = 0, MAT_LILY_SPOT = 1, MAT_STAMEN = 2, MAT_ROSE = 3,
            MAT_FILLER = 4, MAT_LEAF = 5, MAT_PAPER = 6, MAT_RIBBON = 7,
            MAT_BF_BLUE = 8, MAT_BF_BLUE_EDGE = 9, MAT_BF_RED = 10, MAT_BF_RED_EDGE = 11;

      const PALETTES = [
        [[118,16,68],[184,42,114],[228,84,154],[248,144,196],[255,198,226],[255,236,246]],
        [[68,10,30],[98,16,44],[128,24,58],[154,36,74],[176,48,88],[196,68,108]],
        [[148,78,8],[188,108,16],[224,144,24],[248,184,42],[255,214,78],[255,240,148]],
        [[92,32,40],[146,58,68],[196,94,104],[228,138,140],[244,184,178],[255,222,214]],
        [[124,118,92],[166,160,126],[202,196,160],[228,224,194],[244,241,218],[255,254,240]],
        [[24,48,22],[40,78,34],[62,108,46],[90,138,62],[118,166,80],[148,194,104]],
        [[54,34,48],[84,54,74],[116,76,100],[150,102,128],[184,132,158],[214,170,194]],
        [[108,108,118],[146,146,158],[182,182,196],[214,214,226],[238,238,246],[255,255,255]],
        [[10,44,132],[16,84,202],[24,138,242],[42,184,255],[104,218,255],[186,244,255]],
        [[14,18,32],[24,32,52],[38,48,78],[54,70,108],[74,94,138],[98,122,172]],
        [[108,12,24],[158,20,36],[206,36,54],[240,66,78],[255,112,120],[255,188,192]],
        [[26,10,12],[42,14,18],[64,22,28],[88,32,40],[118,44,54],[148,64,76]]
      ];

      const SPRITE_SZ = 16;
      const SPRITE_FLAT = new Array(PALETTES.length * SHADE_BINS * 4);
      let spritesReady = false;

      function ensureSprites() {
        if (spritesReady) return;
        for (let m = 0; m < PALETTES.length; m++) {
          for (let b = 0; b < SHADE_BINS; b++) {
            const rgb = PALETTES[m][b];
            const color = 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')';
            for (let li = 0; li < 4; li++) {
              const c = document.createElement('canvas');
              c.width = SPRITE_SZ;
              c.height = SPRITE_SZ;
              const g = c.getContext('2d');
              g.textAlign = 'center';
              g.textBaseline = 'middle';
              g.font = '700 14px ui-monospace, Menlo, Consolas, monospace';
              g.fillStyle = color;
              g.fillText(LETTERS[li], SPRITE_SZ * 0.5, SPRITE_SZ * 0.54);
              SPRITE_FLAT[(m * SHADE_BINS + b) * 4 + li] = c;
            }
          }
        }
        spritesReady = true;
      }

      const QUALITIES = [
        { name: 'Padat', step: 1, maxDpr: 1.5, glyphMul: 0.60 },
        { name: 'Seimbang', step: 2, maxDpr: 1.25, glyphMul: 0.70 },
        { name: 'Hemat', step: 3, maxDpr: 1.0, glyphMul: 0.80 }
      ];

      let qualityIndex = 0;
      try {
        const mem = navigator.deviceMemory || 4;
        const cores = navigator.hardwareConcurrency || 4;
        if (mem <= 2 || cores <= 2) qualityIndex = 1;
      } catch (e) {}

      let flowerBuilt = false;
      let pX, pY, pZ, pNX, pNY, pNZ, pMat, pChar, pShade, pPhase, N = 0;
      let qSX, qSY, qSC, qSpr, qNext;
      const binHead = new Int32Array(DEPTH_BINS);
      const ribbonLabelAnchors = [];
      const bfPts = [];
      const BUTTERFLIES = [
        { wingMat: MAT_BF_BLUE, edgeMat: MAT_BF_BLUE_EDGE, scale: 1.05, rx: 112, rz: 92, yBase: -118, yAmp: 22, speed: 0.58, phase: 0.0, flapSpeed: 7.2, tilt: 0.22 },
        { wingMat: MAT_BF_BLUE, edgeMat: MAT_BF_BLUE_EDGE, scale: 0.86, rx: 132, rz: 108, yBase: -42,  yAmp: 30, speed: -0.46, phase: 2.35, flapSpeed: 8.1, tilt: -0.28 },
        { wingMat: MAT_BF_RED,  edgeMat: MAT_BF_RED_EDGE,  scale: 0.94, rx: 118, rz: 102, yBase: -76,  yAmp: 28, speed: 0.52, phase: 4.18, flapSpeed: 7.6, tilt: 0.34 }
      ];

      function buildFlowerOnce() {
        if (flowerBuilt) return;
        const rawX = [], rawY = [], rawZ = [], rawNX = [], rawNY = [], rawNZ = [];
        const rawMat = [], rawChar = [], rawShade = [], rawPhase = [];

        function addPt(x, y, z, nx, ny, nz, mat, charIdx, baseShade) {
          const l = Math.hypot(nx, ny, nz) || 1;
          rawX.push(x); rawY.push(y); rawZ.push(z);
          rawNX.push(nx / l); rawNY.push(ny / l); rawNZ.push(nz / l);
          rawMat.push(mat);
          rawChar.push(charIdx & 3);
          rawShade.push(Math.max(0, Math.min(1, baseShade)));
          rawPhase.push(Math.random() * 6.28318);
        }

        function makeTransform(ox, oy, oz, rx, ry, rz) {
          const cx = Math.cos(rx), sx = Math.sin(rx);
          const cy = Math.cos(ry), sy = Math.sin(ry);
          const cz = Math.cos(rz), sz = Math.sin(rz);
          return function (x, y, z, nx, ny, nz, mat, charIdx, shade) {
            const y1 = y * cx - z * sx, z1 = y * sx + z * cx;
            const ny1 = ny * cx - nz * sx, nz1 = ny * sx + nz * cx;
            const x2 = x * cy + z1 * sy, z2 = -x * sy + z1 * cy;
            const nx2 = nx * cy + nz1 * sy, nz2 = -nx * sy + nz1 * cy;
            const x3 = x2 * cz - y1 * sz, y3 = x2 * sz + y1 * cz;
            const nx3 = nx2 * cz - ny1 * sz, ny3 = nx2 * sz + ny1 * cz;
            addPt(ox + x3, oy + y3, oz + z2, nx3, ny3, nz2, mat, charIdx, shade);
          };
        }

        function addLily(ox, oy, oz, rx, ry, rz, scale) {
          const emit = makeTransform(ox, oy, oz, rx, ry, rz);
          let idx = Math.floor(Math.random() * 4);
          for (let p = 0; p < 6; p++) {
            const ang = (p / 6) * Math.PI * 2 + (p % 2) * 0.04;
            const ca = Math.cos(ang), sa = Math.sin(ang);
            for (let r = 1; r <= 20; r++) {
              const t = r / 20;
              const flare = 5.5 * scale + Math.pow(t, 1.32) * 44 * scale;
              const curlY = -t * 56 * scale * 0.72 + Math.pow(t, 2.5) * 30 * scale;
              const wMax = Math.sin(Math.pow(t, 0.78) * Math.PI) * 18.5 * scale;
              const cols = Math.max(2, Math.round(wMax / (1.85 * scale)));
              for (let c = -cols; c <= cols; c++) {
                const u = c / cols;
                const side = u * wMax;
                const isSpot = t > 0.16 && t < 0.62 && Math.abs(u) < 0.68 && ((r * 7 + c * 13 + p * 3) % 10 === 0);
                emit(
                  flare * ca - side * sa, curlY + u * u * 5.2 * scale, flare * sa + side * ca,
                  ca * 0.45 - sa * u * 0.5, -0.85, sa * 0.45 + ca * u * 0.5,
                  isSpot ? MAT_LILY_SPOT : MAT_LILY, idx++, 0.16 + t * 0.64 + Math.abs(u) * 0.25
                );
              }
            }
          }
          for (let s = 0; s < 6; s++) {
            const ang = (s / 6) * Math.PI * 2 + 0.26;
            for (let k = 1; k <= 10; k++) {
              const t = k / 10;
              emit(Math.cos(ang) * t * 14 * scale, -t * 36 * scale - 4 * scale, Math.sin(ang) * t * 14 * scale, Math.cos(ang), -0.6, Math.sin(ang), MAT_STAMEN, idx++, k >= 9 ? 0.98 : 0.66);
            }
          }
        }

        function addRose(ox, oy, oz, rx, ry, rz, scale) {
          const emit = makeTransform(ox, oy, oz, rx, ry, rz);
          const golden = Math.PI * (3 - Math.sqrt(5));
          let idx = 0;
          for (let p = 0; p < 32; p++) {
            const frac = p / 31;
            const ang = p * golden;
            const ca = Math.cos(ang), sa = Math.sin(ang);
            const baseR = (3 + frac * 18.5) * scale;
            const lean = 0.2 + frac * 0.98;
            const pH = (16 + frac * 17.5) * scale;
            const pW = (11 + frac * 16) * scale;
            for (let r = 1; r <= 8; r++) {
              const t = r / 8;
              const rad = baseR + Math.sin(t * Math.PI * 0.65) * pH * Math.sin(lean);
              const ly = -t * pH * Math.cos(lean) + Math.pow(t, 2.2) * (frac * 9) * scale - 3 * scale;
              const cols = 6 + (frac > 0.35 ? 2 : 0);
              for (let c = 0; c < cols; c++) {
                const u = (c / (cols - 1) - 0.5) * 2;
                const side = u * pW * (0.55 + 0.45 * Math.sin(t * Math.PI * 0.8));
                emit(rad * ca - side * sa, ly, rad * sa + side * ca, ca, -0.55 + frac * 0.25, sa, MAT_ROSE, idx++, 0.14 + frac * 0.56 + t * 0.34);
              }
            }
          }
        }

        function addFiller(ox, oy, oz, scale) {
          for (let i = 0; i < 28; i++) {
            const a = i * 2.399;
            const r = (i % 4 === 0 ? 0 : 4.5 + (i % 5) * 2.6) * scale;
            addPt(ox + Math.cos(a) * r, oy + Math.sin(i * 1.7) * 4.5 * scale, oz + Math.sin(a) * r, Math.cos(a), -1, Math.sin(a), MAT_FILLER, i, 0.68 + (i % 3) * 0.14);
          }
        }

        function addLeaf(ox, oy, oz, rx, ry, rz, len, width) {
          const emit = makeTransform(ox, oy, oz, rx, ry, rz);
          let idx = 0;
          for (let r = 1; r <= 16; r++) {
            const t = r / 16;
            const w = Math.sin(t * Math.PI) * width;
            const cols = Math.max(2, Math.round(w / 2.6));
            for (let c = -cols; c <= cols; c++) {
              const u = c / cols;
              emit(u * w, -t * len, Math.sin(t * Math.PI) * 8 - Math.abs(u) * 3, u * 0.4, -0.3, 0.85, MAT_LEAF, idx++, 0.32 + t * 0.48);
            }
          }
        }

        addLily(-34, -52, 22, 0.38, -0.35, -0.38, 1.05);
        addLily(32, -38, 28, 0.46, 0.38, 0.36, 0.96);
        addLily(2, -92, -16, 0.22, 0.05, 0.04, 1.0);

        addRose(0, -18, 42, 0.62, 0.05, 0.02, 1.02);
        addRose(-56, -8, 18, 0.52, -0.48, -0.34, 0.92);
        addRose(56, -6, 12, 0.5, 0.52, 0.32, 0.9);
        addRose(-24, -68, -28, 0.3, -0.25, -0.2, 0.88);
        addRose(34, -66, -24, 0.32, 0.25, 0.22, 0.86);

        addFiller(-18, -32, 46, 0.95);
        addFiller(22, -26, 48, 0.9);
        addFiller(0, -56, 20, 0.85);
        addFiller(-42, -32, 2, 0.85);
        addFiller(44, -26, 0, 0.85);

        addLeaf(-46, 12, 18, 0.5, -0.4, -0.78, 66, 18);
        addLeaf(46, 14, 18, 0.48, 0.4, 0.78, 66, 18);
        addLeaf(-24, -10, -28, -0.2, -0.3, -0.5, 72, 19);
        addLeaf(24, -10, -28, -0.2, 0.3, 0.5, 72, 19);
        addLeaf(0, 14, 34, 0.82, 0, 0, 50, 16);

        // Paper wrapper
        let pIdx = 0;
        const layers = [
          { yTop: -120, yBot: 112, rTop: 108, rBot: 18, aStart: -Math.PI * 0.96, aEnd: Math.PI * 0.96, pleats: 7, shadeOff: -0.06 },
          { yTop: -76,  yBot: 122, rTop: 94,  rBot: 16, aStart: -Math.PI * 0.90, aEnd: Math.PI * 0.90, pleats: 6, shadeOff: 0.08 }
        ];
        for (let l = 0; l < layers.length; l++) {
          const L = layers[l];
          for (let r = 0; r <= 30; r++) {
            const v = r / 30;
            const y = L.yTop + v * (L.yBot - L.yTop);
            const baseR = L.rTop + (L.rBot - L.rTop) * v;
            const arcSteps = Math.max(26, Math.round(baseR * 0.85));
            for (let a = 0; a <= arcSteps; a++) {
              const ang = L.aStart + (a / arcSteps) * (L.aEnd - L.aStart);
              const py = y + Math.max(0, Math.cos(ang)) * (1 - v) * 62;
              const rad = baseR + Math.sin(ang * L.pleats) * (8 * (1 - v * 0.65));
              addPt(Math.sin(ang) * rad, py, Math.cos(ang) * rad, Math.sin(ang) + Math.cos(ang * L.pleats) * 0.38, -0.25, Math.cos(ang) - Math.sin(ang * L.pleats) * 0.38, MAT_PAPER, pIdx++, 0.24 + Math.cos(ang * L.pleats) * 0.28 + (1 - v) * 0.24 + L.shadeOff);
            }
          }
        }
        for (let r = 0; r < 16; r++) {
          const v = r / 15;
          const y = 114 + v * 58;
          const rad = 18 + v * 14;
          for (let a = 0; a < 28; a++) {
            const ang = (a / 28) * Math.PI * 2;
            addPt(Math.sin(ang) * rad, y, Math.cos(ang) * rad, Math.sin(ang), 0.1, Math.cos(ang), MAT_PAPER, pIdx++, 0.36 + (1 - v) * 0.24);
          }
        }

        // Ribbon "ochi"
        const waistY = 104, waistR = 26;
        for (let r = -2; r <= 2; r++) {
          for (let i = 0; i < 52; i++) {
            const ang = (i / 52) * Math.PI * 2;
            addPt(Math.sin(ang) * waistR, waistY + r * 2.9, Math.cos(ang) * waistR, Math.sin(ang), 0.05, Math.cos(ang), MAT_RIBBON, pIdx++, 0.68 + Math.cos(ang) * 0.28);
          }
        }
        for (let side = -1; side <= 1; side += 2) {
          for (let i = 0; i < 42; i++) {
            const a = (i / 42) * Math.PI * 2;
            const lx = side * (6 + Math.abs(Math.sin(a)) * 28);
            const ly = waistY + Math.sin(a * 2) * 8 - 3;
            const lz = waistR + 5 + Math.cos(a) * 8;
            addPt(lx, ly - 1.5, lz, side * 0.25, -0.2, 0.95, MAT_RIBBON, pIdx++, 0.78 + Math.cos(a) * 0.2);
            addPt(lx, ly + 1.5, lz, side * 0.25, -0.2, 0.95, MAT_RIBBON, pIdx++, 0.72 + Math.cos(a) * 0.2);
          }
          for (let t = 0; t <= 26; t++) {
            const u = t / 26;
            const tx = side * (8 + u * 26 + Math.sin(u * 3.8) * 5);
            const ty = waistY + 6 + u * 66;
            const tz = waistR + 7 + Math.cos(u * 3.2) * 5;
            addPt(tx - 4.4, ty, tz, 0, -0.1, 1, MAT_RIBBON, pIdx++, 0.72 + (1 - u) * 0.22);
            addPt(tx - 1.5, ty, tz + 0.4, 0, -0.1, 1, MAT_RIBBON, pIdx++, 0.86 + (1 - u) * 0.14);
            addPt(tx + 1.5, ty, tz + 0.4, 0, -0.1, 1, MAT_RIBBON, pIdx++, 0.88 + (1 - u) * 0.12);
            addPt(tx + 4.4, ty, tz, 0, -0.1, 1, MAT_RIBBON, pIdx++, 0.76 + (1 - u) * 0.2);
          }
        }
        ribbonLabelAnchors.length = 0;
        ribbonLabelAnchors.push({ x: 0, y: waistY, z: waistR + 12, text: 'ochi' });
        ribbonLabelAnchors.push({ x: -21, y: waistY + 34, z: waistR + 10, text: 'ochi' });
        ribbonLabelAnchors.push({ x: 21, y: waistY + 34, z: waistR + 10, text: 'ochi' });

        // Butterfly template
        bfPts.length = 0;
        let bIdx = 0;
        for (let side = -1; side <= 1; side += 2) {
          for (let r = 1; r <= 12; r++) {
            const t = r / 12;
            for (let c = 0; c <= 9; c++) {
              const u = c / 9;
              bfPts.push({ side, lx: side * (2 + t * 24), ly: -u * (14 + t * 12) + t * 4, isEdge: t > 0.85 || u > 0.86, charIdx: bIdx++ & 3, shade: 0.34 + (1 - t) * 0.5 + u * 0.16 });
              if (r <= 8 && c <= 6) {
                bfPts.push({ side, lx: side * (2 + t * 16), ly: 3 + u * 16, isEdge: t > 0.82 || u > 0.82, charIdx: bIdx++ & 3, shade: 0.34 + (1 - t) * 0.46 });
              }
            }
          }
        }
        for (let b = -3; b <= 3; b++) bfPts.push({ side: 0, lx: 0, ly: b * 3.5, isEdge: true, charIdx: bIdx++ & 3, shade: 0.25 });

        N = rawX.length;
        pX = new Float32Array(rawX); pY = new Float32Array(rawY); pZ = new Float32Array(rawZ);
        pNX = new Float32Array(rawNX); pNY = new Float32Array(rawNY); pNZ = new Float32Array(rawNZ);
        pMat = new Uint8Array(rawMat); pChar = new Uint8Array(rawChar);
        pShade = new Float32Array(rawShade); pPhase = new Float32Array(rawPhase);

        const maxDraw = N + bfPts.length * BUTTERFLIES.length + 16;
        qSX = new Float32Array(maxDraw); qSY = new Float32Array(maxDraw);
        qSC = new Float32Array(maxDraw); qSpr = new Uint16Array(maxDraw); qNext = new Int32Array(maxDraw);
        flowerBuilt = true;
      }

      let fW = 0, fH = 0, fDpr = 1;
      let yaw = 0.08, pitch = 0.06, targetYaw = 0.08, targetPitch = 0.06;
      let velYaw = 0, velPitch = 0, zoom = 1.0, targetZoom = 1.0;
      let autoRotate = true, zoomClose = false, introProgress = 0;
      const INTRO_DURATION = 2.9;

      let fRaf = null, fRunning = false, fLastTime = 0, fSimTime = 0;
      let fFpsFrames = 0, fFpsAccum = 0, fLowStreak = 0;
      let isDragging = false, lastX = 0, lastY = 0, lastPinchDist = 0, lastTapTime = 0, hintTimer = null;

      function resizeFlower() {
        fW = window.innerWidth;
        fH = window.innerHeight;
        fDpr = Math.min(window.devicePixelRatio || 1, QUALITIES[qualityIndex].maxDpr);
        fCanvas.width = Math.floor(fW * fDpr);
        fCanvas.height = Math.floor(fH * fDpr);
        fCtx.setTransform(fDpr, 0, 0, fDpr, 0, 0);
      }

      function hideFlowerHintSoon() {
        if (hintTimer) clearTimeout(hintTimer);
        hintTimer = setTimeout(() => flowerHint.classList.add('hidden'), 4000);
      }

      const lightX = 0.42, lightY = -0.58, lightZ = 0.70;
      const Z_MIN = -260, INV_Z_BIN = (DEPTH_BINS - 1) / 520;

      function renderFlower(now) {
        if (!fRunning) return;
        fRaf = requestAnimationFrame(renderFlower);

        if (!fLastTime) fLastTime = now;
        const dt = Math.min((now - fLastTime) / 1000, 0.05);
        fLastTime = now;
        fSimTime += dt;

        fFpsFrames++;
        fFpsAccum += dt;
        if (fFpsAccum >= 0.7) {
          const fps = Math.round(fFpsFrames / fFpsAccum);
          fFpsFrames = 0; fFpsAccum = 0;
          if (fps < 28 && qualityIndex < QUALITIES.length - 1) {
            fLowStreak++;
            if (fLowStreak >= 3) {
              qualityIndex++;
              btnQuality.textContent = 'Mode: ' + QUALITIES[qualityIndex].name;
              resizeFlower();
              fLowStreak = 0;
            }
          } else {
            fLowStreak = 0;
          }
        }

        if (introProgress < 1) introProgress = Math.min(1, introProgress + dt / INTRO_DURATION);
        const introEase = 1 - Math.pow(1 - introProgress, 3);
        const scatter = 1 - introEase;

        if (!isDragging) {
          if (autoRotate) targetYaw += dt * 0.34;
          targetYaw += velYaw; targetPitch += velPitch;
          velYaw *= 0.92; velPitch *= 0.92;
        }
        targetPitch = Math.max(-0.85, Math.min(0.85, targetPitch));
        yaw += (targetYaw - yaw) * Math.min(1, dt * 9);
        pitch += (targetPitch - pitch) * Math.min(1, dt * 9);
        zoom += (targetZoom - zoom) * Math.min(1, dt * 7);

        fCtx.fillStyle = '#0e060b';
        fCtx.fillRect(0, 0, fW, fH);

        const q = QUALITIES[qualityIndex];
        const step = q.step;
        const cx = fW * 0.5;
        const cy = fH * (zoomClose ? 0.55 : 0.50);
        const fov = 440 * (Math.min(fW, fH) / 370) * zoom * (0.62 + introEase * 0.38);
        const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
        const cosX = Math.cos(pitch), sinX = Math.sin(pitch);
        const glyphFactor = SPRITE_SZ * q.glyphMul;
        const hasScatter = scatter > 0.005;

        binHead.fill(-1);
        let qIdx = 0;

        for (let i = 0; i < N; i += step) {
          let x = pX[i], y = pY[i], z = pZ[i];
          if (hasScatter) {
            const ph = pPhase[i];
            const sw = fSimTime * (1.2 + scatter * 1.9) + ph;
            const spiralR = scatter * (145 + ph * 10.5);
            x += Math.cos(sw) * spiralR;
            y += Math.sin(ph * 2) * 108 * scatter;
            z += Math.sin(sw) * spiralR;
          }

          const x1 = x * cosY - z * sinY, z1 = x * sinY + z * cosY;
          const y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX;
          const dist = fov + z2;
          if (dist < 40) continue;
          const sc = fov / dist;

          const nx1 = pNX[i] * cosY - pNZ[i] * sinY, nz1 = pNX[i] * sinY + pNZ[i] * cosY;
          const ny2 = pNY[i] * cosX - nz1 * sinX, nz2 = pNY[i] * sinX + nz1 * cosX;
          const ndl = nx1 * lightX + ny2 * lightY + nz2 * lightZ;
          let bShade = ((pShade[i] * 0.54 + (ndl > 0 ? ndl : 0) * 0.62) * SHADE_BINS) | 0;
          if (bShade < 0) bShade = 0; else if (bShade >= SHADE_BINS) bShade = SHADE_BINS - 1;

          let dBin = ((z2 - Z_MIN) * INV_Z_BIN) | 0;
          if (dBin < 0) dBin = 0; else if (dBin >= DEPTH_BINS) dBin = DEPTH_BINS - 1;

          qSX[qIdx] = cx + x1 * sc;
          qSY[qIdx] = cy + y2 * sc;
          qSC[qIdx] = sc;
          qSpr[qIdx] = (pMat[i] * SHADE_BINS + bShade) * 4 + pChar[i];
          qNext[qIdx] = binHead[dBin];
          binHead[dBin] = qIdx++;
        }

        const bfLen = bfPts.length;
        for (let bi = 0; bi < BUTTERFLIES.length; bi++) {
          const bf = BUTTERFLIES[bi];
          const orb = fSimTime * bf.speed + bf.phase;
          const rBoost = 1 + scatter * 0.85;
          const bfOx = Math.cos(orb) * bf.rx * rBoost;
          const bfOz = Math.sin(orb) * bf.rz * rBoost;
          const bfOy = bf.yBase + Math.sin(orb * 2 + bi) * bf.yAmp - scatter * 35;

          const heading = Math.atan2(-Math.sin(orb) * bf.rx * bf.speed, Math.cos(orb) * bf.rz * bf.speed);
          const chH = Math.cos(heading), shH = Math.sin(heading);
          const flap = Math.sin(fSimTime * bf.flapSpeed + bi * 1.9) * 0.94;
          const cf = Math.cos(flap), sf = Math.sin(flap);
          const ct = Math.cos(bf.tilt), st = Math.sin(bf.tilt);

          for (let i = 0; i < bfLen; i += step) {
            const bp = bfPts[i];
            let lx = bp.lx * bf.scale, ly = bp.ly * bf.scale, lz = 0;
            if (bp.side !== 0) {
              const absX = lx < 0 ? -lx : lx;
              lx = bp.side * absX * cf;
              lz = absX * sf;
            }
            const ty = ly * ct - lz * st, tz2 = ly * st + lz * ct;
            const x = bfOx + lx * chH + tz2 * shH;
            const y = bfOy + ty;
            const z = bfOz - lx * shH + tz2 * chH;

            const x1 = x * cosY - z * sinY, z1 = x * sinY + z * cosY;
            const y2 = y * cosX - z1 * sinX, z2 = y * sinX + z1 * cosX;
            const dist = fov + z2;
            if (dist < 40) continue;
            const sc = fov / dist;

            const mat = bp.isEdge ? bf.edgeMat : bf.wingMat;
            let bShade = ((bp.shade + (cf < 0 ? -cf : cf) * 0.22) * (SHADE_BINS - 1)) | 0;
            if (bShade < 0) bShade = 0; else if (bShade >= SHADE_BINS) bShade = SHADE_BINS - 1;

            let dBin = ((z2 - Z_MIN) * INV_Z_BIN) | 0;
            if (dBin < 0) dBin = 0; else if (dBin >= DEPTH_BINS) dBin = DEPTH_BINS - 1;

            qSX[qIdx] = cx + x1 * sc;
            qSY[qIdx] = cy + y2 * sc;
            qSC[qIdx] = sc * bf.scale;
            qSpr[qIdx] = (mat * SHADE_BINS + bShade) * 4 + bp.charIdx;
            qNext[qIdx] = binHead[dBin];
            binHead[dBin] = qIdx++;
          }
        }

        for (let b = DEPTH_BINS - 1; b >= 0; b--) {
          let cur = binHead[b];
          while (cur !== -1) {
            const sz = qSC[cur] * glyphFactor;
            const drawSz = sz < 4.4 ? 4.4 : sz;
            const half = drawSz * 0.5;
            fCtx.drawImage(SPRITE_FLAT[qSpr[cur]], qSX[cur] - half, qSY[cur] - half, drawSz, drawSz);
            cur = qNext[cur];
          }
        }

        const tagAlpha = Math.max(0, Math.min(1, (introEase - 0.55) / 0.45));
        if (tagAlpha > 0.02) {
          fCtx.globalAlpha = tagAlpha;
          for (let i = 0; i < ribbonLabelAnchors.length; i++) {
            const ra = ribbonLabelAnchors[i];
            const x1 = ra.x * cosY - ra.z * sinY, z1 = ra.x * sinY + ra.z * cosY;
            const y2 = ra.y * cosX - z1 * sinX, z2 = ra.y * sinX + z1 * cosX;
            if (z2 > 36) continue;
            const sc = fov / (fov + z2);
            const sx = cx + x1 * sc, sy = cy + y2 * sc;
            const fSize = Math.max(9, Math.min(19, 12 * sc));
            fCtx.font = '700 ' + fSize.toFixed(1) + 'px ui-monospace, Menlo, Consolas, monospace';
            fCtx.textAlign = 'center'; fCtx.textBaseline = 'middle';
            const tw = fCtx.measureText(ra.text).width + 10, th = fSize + 5;
            fCtx.fillStyle = 'rgba(28, 14, 22, 0.85)';
            fCtx.strokeStyle = 'rgba(255, 228, 238, 0.9)';
            fCtx.lineWidth = Math.max(0.8, sc * 0.9);
            fCtx.beginPath();
            fCtx.roundRect(sx - tw * 0.5, sy - th * 0.5, tw, th, th * 0.45);
            fCtx.fill(); fCtx.stroke();
            fCtx.fillStyle = '#fff5f8';
            fCtx.fillText(ra.text, sx, sy + 0.5);
          }
          fCtx.globalAlpha = 1;
        }
      }

      function startFlowerEngine() {
        ensureSprites();
        buildFlowerOnce();
        btnQuality.textContent = 'Mode: ' + QUALITIES[qualityIndex].name;
        resizeFlower();
        introProgress = 0;
        fLastTime = 0;
        if (!fRunning) {
          fRunning = true;
          fRaf = requestAnimationFrame(renderFlower);
        }
        flowerHint.classList.remove('hidden');
        hideFlowerHintSoon();
      }

      function stopFlowerEngine() {
        fRunning = false;
        if (fRaf !== null) { cancelAnimationFrame(fRaf); fRaf = null; }
      }

      // Flower touch/mouse controls
      fCanvas.addEventListener('mousedown', (e) => {
        isDragging = true; lastX = e.clientX; lastY = e.clientY; velYaw = 0; velPitch = 0; hideFlowerHintSoon();
      });
      window.addEventListener('mousemove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        targetYaw += dx * 0.009; targetPitch += dy * 0.007;
        velYaw = dx * 0.003; velPitch = dy * 0.002;
      });
      window.addEventListener('mouseup', () => { isDragging = false; });

      fCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        targetZoom = Math.max(0.65, Math.min(2.8, targetZoom - e.deltaY * 0.0009));
        hideFlowerHintSoon();
      }, { passive: false });

      fCanvas.addEventListener('touchstart', (e) => {
        hideFlowerHintSoon();
        if (e.touches.length === 1) {
          const now = Date.now();
          if (now - lastTapTime < 280) {
            targetYaw = 0.08; targetPitch = 0.06; targetZoom = 1.0;
            zoomClose = false; btnZoom.classList.remove('active'); btnZoom.textContent = 'Zoom';
            velYaw = 0; velPitch = 0;
          }
          lastTapTime = now;
          isDragging = true; lastX = e.touches[0].clientX; lastY = e.touches[0].clientY;
          velYaw = 0; velPitch = 0;
        } else if (e.touches.length === 2) {
          isDragging = false;
          lastPinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        }
      }, { passive: true });

      fCanvas.addEventListener('touchmove', (e) => {
        if (e.touches.length === 1 && isDragging) {
          const dx = e.touches[0].clientX - lastX, dy = e.touches[0].clientY - lastY;
          lastX = e.touches[0].clientX; lastY = e.touches[0].clientY;
          targetYaw += dx * 0.011; targetPitch += dy * 0.008;
          velYaw = dx * 0.0035; velPitch = dy * 0.0025;
        } else if (e.touches.length === 2) {
          const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          if (lastPinchDist > 0) targetZoom = Math.max(0.65, Math.min(2.8, targetZoom * (dist / lastPinchDist)));
          lastPinchDist = dist;
        }
      }, { passive: true });

      fCanvas.addEventListener('touchend', (e) => {
        if (e.touches.length === 0) { isDragging = false; lastPinchDist = 0; }
      }, { passive: true });

      btnRotate.addEventListener('click', () => {
        autoRotate = !autoRotate;
        btnRotate.classList.toggle('active', autoRotate);
        btnRotate.textContent = autoRotate ? 'Putar' : 'Diam';
      });

      btnZoom.addEventListener('click', () => {
        zoomClose = !zoomClose;
        targetZoom = zoomClose ? 2.1 : 1.0;
        btnZoom.classList.toggle('active', zoomClose);
        btnZoom.textContent = zoomClose ? 'Normal' : 'Zoom';
      });

      btnReplay.addEventListener('click', () => {
        introProgress = 0;
        targetYaw = 0.08; targetPitch = 0.06; targetZoom = 1.0;
        zoomClose = false; btnZoom.classList.remove('active'); btnZoom.textContent = 'Zoom';
      });

      btnQuality.addEventListener('click', () => {
        qualityIndex = (qualityIndex + 1) % QUALITIES.length;
        btnQuality.textContent = 'Mode: ' + QUALITIES[qualityIndex].name;
        resizeFlower();
      });

      btnFinish.addEventListener('click', () => {
        finishOverlay.classList.add('show');
        stopFlowerEngine();
        setAmbientActive(true);
      });

      returnFlowerBtn.addEventListener('click', () => {
        finishOverlay.classList.remove('show');
        setAmbientActive(false);
        startFlowerEngine();
      });

      restartAllBtn.addEventListener('click', () => {
        finishOverlay.classList.remove('show');
        currentPin = '';
        renderPinDots();
        pinStatus.textContent = '';
        showScreen(screenVault);
      });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          stopFlowerEngine();
          setAmbientActive(false);
        } else if (screenFlower.classList.contains('active') && !finishOverlay.classList.contains('show')) {
          startFlowerEngine();
        } else {
          setAmbientActive(true);
        }
      });

      window.addEventListener('resize', () => {
        resizeAmbient();
        if (fRunning) resizeFlower();
      });
    })();
