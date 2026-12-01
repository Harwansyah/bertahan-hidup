// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with a dark backdrop. Flat shapes
// and canvas text for the HUD and the panels.
import { DAY_LEN, DUSK_START, FIELD, FONT, NIGHT_START, PALETTE } from './config.js';
import { KIND_BUSH, KIND_MUSHROOM, KIND_ROCK, KIND_TREE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 140, line: 32, bottom: 72 };

export function createRenderer(canvas, world) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function bar(x, y, w, h, frac, color, bg) {
    context.fillStyle = bg;
    context.fillRect(x, y, w, h);
    context.fillStyle = color;
    context.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
    context.strokeStyle = 'rgba(0,0,0,0.45)';
    context.lineWidth = 2;
    context.strokeRect(x, y, w, h);
  }

  function drawField(state) {
    const light = world.light();
    const night = light < 0.6;
    // Grass: two-tone patches.
    context.fillStyle = night ? PALETTE.grassNight : PALETTE.grassA;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = night ? '#243d20' : PALETTE.grassB;
    for (let i = 0; i < state.tufts.length; i += 1) {
      const t = state.tufts[i];
      context.fillRect(t.x, t.y, 26, 10);
    }
    // Pond, top-left.
    context.fillStyle = night ? PALETTE.pondNight : PALETTE.pond;
    context.beginPath();
    context.ellipse(state.pond.x, state.pond.y, state.pond.rx, state.pond.ry, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = night ? '#2c5a70' : '#7fb8cc';
    context.lineWidth = 3;
    context.stroke();

    // Resources, sorted so lower ones draw over higher ones.
    const items = state.resources.filter((r) => r.active).slice().sort((a, b) => a.y - b.y);
    for (const r of items) {
      if (r.kind === KIND_TREE) {
        context.fillStyle = PALETTE.treeTrunk;
        context.fillRect(r.x - 5, r.y - 6, 10, 26);
        circle(r.x, r.y - 22, 26, PALETTE.treeLeaf);
        circle(r.x - 16, r.y - 10, 17, PALETTE.treeLeaf2);
        circle(r.x + 16, r.y - 10, 17, PALETTE.treeLeaf2);
        if (r.chop > 0) {
          context.fillStyle = '#fff';
          context.fillRect(r.x - 14, r.y - 52, 28 * Math.min(1, r.chop / 0.55), 5);
        }
      } else if (r.kind === KIND_ROCK) {
        context.fillStyle = PALETTE.rockDark;
        context.beginPath();
        context.moveTo(r.x - 20, r.y + 8);
        context.lineTo(r.x - 12, r.y - 14);
        context.lineTo(r.x + 10, r.y - 16);
        context.lineTo(r.x + 20, r.y + 8);
        context.closePath();
        context.fill();
        context.fillStyle = PALETTE.rock;
        context.beginPath();
        context.moveTo(r.x - 14, r.y + 8);
        context.lineTo(r.x - 8, r.y - 10);
        context.lineTo(r.x + 8, r.y - 12);
        context.lineTo(r.x + 14, r.y + 8);
        context.closePath();
        context.fill();
      } else if (r.kind === KIND_BUSH) {
        circle(r.x - 10, r.y, 14, PALETTE.bush);
        circle(r.x + 10, r.y - 4, 14, PALETTE.bush);
        circle(r.x, r.y - 10, 13, '#3a7d33');
        circle(r.x - 12, r.y - 6, 4, PALETTE.berry);
        circle(r.x + 8, r.y - 12, 4, PALETTE.berry);
        circle(r.x + 2, r.y + 2, 4, PALETTE.berry);
      } else {
        context.fillStyle = PALETTE.mushroomStem;
        context.fillRect(r.x - 3, r.y - 4, 6, 12);
        context.fillStyle = PALETTE.mushroomCap;
        context.beginPath();
        context.arc(r.x, r.y - 4, 11, Math.PI, 0);
        context.fill();
        context.fillStyle = '#f2e6d0';
        circle(r.x - 4, r.y - 8, 2, '#f2e6d0');
        circle(r.x + 4, r.y - 10, 2, '#f2e6d0');
      }
    }

    // Campfires with glow.
    for (const f of state.fires) {
      if (!f.active) continue;
      const glow = context.createRadialGradient(f.x, f.y, 8, f.x, f.y, 190);
      glow.addColorStop(0, 'rgba(255, 176, 46, 0.55)');
      glow.addColorStop(1, 'rgba(255, 176, 46, 0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(f.x, f.y, 190, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#5a4632';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(f.x - 14, f.y + 10);
      context.lineTo(f.x + 14, f.y - 6);
      context.moveTo(f.x + 14, f.y + 10);
      context.lineTo(f.x - 14, f.y - 6);
      context.stroke();
      context.fillStyle = PALETTE.fireOuter;
      context.beginPath();
      context.moveTo(f.x, f.y - 22);
      context.quadraticCurveTo(f.x + 12, f.y - 2, f.x, f.y + 8);
      context.quadraticCurveTo(f.x - 12, f.y - 2, f.x, f.y - 22);
      context.fill();
      context.fillStyle = PALETTE.fireCore;
      context.beginPath();
      context.moveTo(f.x, f.y - 12);
      context.quadraticCurveTo(f.x + 7, f.y + 2, f.x, f.y + 8);
      context.quadraticCurveTo(f.x - 7, f.y + 2, f.x, f.y - 12);
      context.fill();
    }

    // Wolves.
    for (const w of state.wolves) {
      if (!w.active) continue;
      const dir = w.x < state.player.x ? 1 : -1;
      context.fillStyle = PALETTE.wolfDark;
      context.fillRect(w.x - 16, w.y - 8, 32, 14);
      circle(w.x - 18 * dir, w.y - 10, 10, PALETTE.wolf);
      context.fillStyle = PALETTE.wolf;
      context.beginPath();
      context.moveTo(w.x - 18 * dir - 6, w.y - 18);
      context.lineTo(w.x - 18 * dir - 2, w.y - 26);
      context.lineTo(w.x - 18 * dir + 2, w.y - 18);
      context.closePath();
      context.fill();
      circle(w.x - 22 * dir, w.y - 12, 2.5, PALETTE.wolfEye);
      context.strokeStyle = PALETTE.wolfDark;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(w.x + 16 * dir, w.y - 6);
      context.lineTo(w.x + 26 * dir, w.y - 16);
      context.stroke();
      if (w.hp < 68) {
        bar(w.x - 18, w.y - 34, 36, 5, w.hp / 68, PALETTE.hp, 'rgba(0,0,0,0.5)');
      }
    }

    // Player: hiker with hat and backpack, axe swing arc when attacking.
    const p = state.player;
    if (p.invulnerable === 0 || Math.floor(p.invulnerable * 10) % 2 === 1) {
      context.fillStyle = PALETTE.playerPants;
      context.fillRect(p.x - 9, p.y + 8, 18, 16);
      context.fillStyle = PALETTE.playerShirt;
      context.fillRect(p.x - 11, p.y - 8, 22, 18);
      context.fillStyle = '#5a4632';
      context.fillRect(p.x - 15, p.y - 6, 5, 14);
      circle(p.x, p.y - 14, 10, PALETTE.playerSkin);
      context.fillStyle = PALETTE.playerHat;
      context.beginPath();
      context.arc(p.x, p.y - 18, 11, Math.PI, 0);
      context.fill();
      context.fillRect(p.x - 13, p.y - 20, 26, 4);
      if (p.swing > 0) {
        context.strokeStyle = 'rgba(240,240,240,0.9)';
        context.lineWidth = 4;
        context.beginPath();
        context.arc(p.x, p.y, 34, p.facing > 0 ? -1.1 : Math.PI - 1.1, p.facing > 0 ? 1.1 : Math.PI + 1.1);
        context.stroke();
      }
    }

    // Night overlay, deepening as the light fades; stars once it is properly dark.
    if (night) {
      const alpha = Math.min(0.62, (0.6 - light) * 2.5);
      context.fillStyle = `rgba(8, 12, 34, ${alpha})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      if (light < 0.5) {
        context.fillStyle = 'rgba(255,255,255,0.85)';
        for (const s of state.stars) circle(s.x, s.y, s.r, 'rgba(255,255,255,0.85)');
      }
      // Moon, below the HUD bar.
      circle(FIELD.width - 90, 112, 26, '#e8e4c8');
      circle(FIELD.width - 98, 106, 6, '#c9c4a4');
      circle(FIELD.width - 82, 120, 4, '#c9c4a4');
    } else {
      // Sun, position follows the time of day.
      const dayT = world.dayT();
      const sx = 90 + dayT * 1100;
      const sy = 150 - Math.sin(dayT * Math.PI) * 90;
      circle(sx, sy, 30, '#ffd94d');
      circle(sx, sy, 22, '#ffe98a');
    }
  }

  function drawHud(state) {
    const p = state.player;
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, 0, FIELD.width, 64);
    text(`Hari ${state.day}`, 24, 40, 28, PALETTE.text, 'left');
    const dayT = world.dayT();
    const clock = dayT < DUSK_START ? 'Siang' : dayT < NIGHT_START ? 'Senja' : 'Malam';
    text(clock, 150, 40, 22, PALETTE.muted, 'left');
    // Day progress bar.
    bar(240, 26, 150, 10, dayT, '#ffd94d', 'rgba(255,255,255,0.15)');
    // Health and hunger.
    text('❤', 420, 40, 24, PALETTE.hp, 'left');
    bar(450, 24, 150, 16, p.hp / 100, PALETTE.hp, 'rgba(255,255,255,0.15)');
    text('🍖', 620, 40, 24, PALETTE.hunger, 'left');
    bar(650, 24, 150, 16, p.hunger / 100, PALETTE.hunger, 'rgba(255,255,255,0.15)');
    // Inventory.
    const inv = state.inv;
    text(`🪵 ${inv.wood}   🪨 ${inv.stone}   🫐 ${inv.berry}   🍖 ${inv.meat}`, 830, 40, 22, PALETTE.text, 'left');
    text(`Skor ${state.score}`, FIELD.width - 24, 40, 26, PALETTE.text, 'right');
    // Message line.
    if (state.messageT > 0 && state.message) {
      text(state.message, FIELD.width / 2, 96, 22, '#ffe98a', 'center');
    }
    // Controls hint, bottom.
    text('WASD gerak · E kumpul · F api unggun (3 kayu + 2 batu) · Spasi serang · Q makan', FIELD.width / 2, FIELD.height - 14, 17, 'rgba(242,245,234,0.75)', 'center');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, '#ffd94d', 'center');
  }

  const TITLE_LINES = [
    'Bertahanlah di hutan: kumpulkan kayu, batu dan buah.',
    'Bangun api unggun sebelum malam — serigala takut api.',
    'Makan buah (Q) saat lapar, lawan serigala dengan kapak (Spasi).',
    '',
  ];
  const PAUSED_LINES = ['Hutan menunggumu.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#0e140d';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[3] = `Skor terbaik: ${best}`;
      drawPanel('BERTAHAN HIDUP', TITLE_LINES, 'Tekan Spasi atau klik untuk mulai');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Jeda', PAUSED_LINES, 'Tekan P untuk lanjut');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = `Kamu bertahan ${state.day} hari · ${state.gathered} kali mengumpulkan · ${state.wolvesDown} serigala dikalahkan`;
      OVER_LINES[1] = `Skor ${state.score}`;
      OVER_LINES[2] = `Skor terbaik: ${best}`;
      drawPanel('Kamu tidak bertahan...', OVER_LINES, 'Tekan Spasi atau klik untuk main lagi');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
