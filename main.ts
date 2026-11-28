// news-image-20261128 -- "The World in One Day: Saturday 28 November 2026"
//
// A program that draws a one-page newspaper front page summing up the
// world's news of Saturday 28 November 2026 and writes it to
// /output/entry.png (or $MAKEFUN_OUTPUT_DIR/entry.png outside the grader).
//
// Pure Node 22 standard library: no dependencies, no network, fully
// deterministic -- two runs write byte-identical PNGs. The image is
// drawn, not copied: a tiny raster canvas, a hand-built 5x7 bitmap font
// and a hand-rolled PNG encoder (zlib + CRC32) live in this file.
//
// The news (researched 28 Nov 2026, AP / Reuters / BBC / OneTurn):
//   * Kunar, Afghanistan -- blast beside a middle school kills 7 pupils,
//     wounds nearly 100 (lead story)
//   * Ukraine -- Russia claims 1,246 drones downed overnight, a record
//     claim; Kyiv offers a Black Sea ceasefire
//   * The Gulf -- Houthi cruise missile intercepted over Riyadh; the US
//     Navy disables a ship it says tried to breach the Iran blockade
//   * Taiwan -- local elections and a nuclear referendum held as China
//     sends 33 warplanes and 8 warships around the island
//   * Australia -- Labor loses Victoria after 12 years; Liberal Jess
//     Wilson to become premier
//   * Spain -- snap general election on Sunday, conservatives ahead
//   * Kenya -- doomsday cult leader Paul Mackenzie guilty of the
//     manslaughter of 123 followers
//   * Also: Israeli strike kills two MSF staff in Gaza; Germany passes a
//     record budget; a Peruvian military helicopter crash kills 8;
//     Wall Street closes its best week in over a year.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// ---------------------------------------------------------------- font
// A 5x7 pixel font, one glyph per character: seven rows of five bits,
// written here as strings ("#" = ink, "." = paper). Uppercase only --
// the whole front page is set in capitals, newspaper style.

type Glyph = string[];

const FONT: Record<string, Glyph> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "*": ["00000", "00100", "10101", "01110", "10101", "00100", "00000"],
};

// ---------------------------------------------------------------- canvas
// RGB colour as [r, g, b].
type RGB = [number, number, number];

const PAPER: RGB = [246, 241, 230];
const INK: RGB = [20, 20, 20];
const RED: RGB = [163, 22, 33];
const BLUE: RGB = [29, 53, 87];
const ORANGE: RGB = [214, 106, 24];
const GREY: RGB = [90, 86, 78];
const LIGHT: RGB = [232, 226, 212];

class Canvas {
  readonly w: number;
  readonly h: number;
  private readonly px: Uint8Array;

  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.px = new Uint8Array(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }

  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.px[i] = c[0];
    this.px[i + 1] = c[1];
    this.px[i + 2] = c[2];
  }

  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
    }
  }

  hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
    this.fillRect(Math.min(x0, x1), y, Math.abs(x1 - x0), t, c);
  }

  vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
    this.fillRect(x, Math.min(y0, y1), t, Math.abs(y1 - y0), c);
  }

  // Bresenham line, for the simple illustration shapes.
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.fillRect(x, y, t, t, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  circle(cx: number, cy: number, r: number, c: RGB, fill: boolean): void {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (fill ? d <= r : Math.abs(d - r) < 1.2) this.set(cx + x, cy + y, c);
      }
    }
  }

  // Width in pixels of `text` at the given scale (5 px per glyph + 1 px gap).
  textWidth(text: string, scale: number): number {
    return text.length * 6 * scale - scale;
  }

  // Draw one line of text; align: "left" | "center" | "right".
  text(x: number, y: number, scale: number, s: string, c: RGB, align: "left" | "center" | "right" = "left"): void {
    const upper = s.toUpperCase();
    let startX = x;
    if (align === "center") startX = x - Math.floor(this.textWidth(upper, scale) / 2);
    if (align === "right") startX = x - this.textWidth(upper, scale);
    let cx = startX;
    for (const ch of upper) {
      const glyph = FONT[ch] ?? FONT["?"];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row][col] === "1") {
            this.fillRect(cx + col * scale, y + row * scale, scale, scale, c);
          }
        }
      }
      cx += 6 * scale;
    }
  }

  // Greedy word wrap; returns the lines that fit maxWidth.
  wrap(s: string, scale: number, maxWidth: number): string[] {
    const words = s.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const word of words) {
      const trial = cur === "" ? word : cur + " " + word;
      if (this.textWidth(trial, scale) <= maxWidth) {
        cur = trial;
      } else {
        if (cur !== "") lines.push(cur);
        cur = word;
      }
    }
    if (cur !== "") lines.push(cur);
    return lines;
  }

  // Draw wrapped text; returns the y just below the last line.
  paragraph(x: number, y: number, scale: number, s: string, c: RGB, maxWidth: number, lineGap = 4): number {
    const lines = this.wrap(s, scale, maxWidth);
    let yy = y;
    for (const line of lines) {
      this.text(x, yy, scale, line, c);
      yy += 7 * scale + lineGap;
    }
    return yy;
  }

  // Encode the canvas as a PNG (colour type 2, 8-bit, filter 0 rows).
  toPNG(): Buffer {
    const raw = Buffer.alloc(this.h * (1 + this.w * 3));
    for (let y = 0; y < this.h; y++) {
      raw[y * (1 + this.w * 3)] = 0; // filter: none
      raw.set(this.px.subarray(y * this.w * 3, (y + 1) * this.w * 3), y * (1 + this.w * 3) + 1);
    }
    const idat = deflateSync(raw, { level: 9 });
    const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    return Buffer.concat([signature, pngChunk("IHDR", ihdrData(this.w, this.h)), pngChunk("IDAT", idat), pngChunk("IEND", Buffer.alloc(0))]);
  }
}

function ihdrData(w: number, h: number): Buffer {
  const b = Buffer.alloc(13);
  b.writeUInt32BE(w, 0);
  b.writeUInt32BE(h, 4);
  b[8] = 8; // bit depth
  b[9] = 2; // colour type: truecolour RGB
  b[10] = 0; // compression
  b[11] = 0; // filter
  b[12] = 0; // interlace
  return b;
}

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crcInput = Buffer.concat([Buffer.from(type, "ascii"), data]);
  out.writeUInt32BE(crc32(crcInput), 8 + data.length);
  return out;
}

// ---------------------------------------------------------------- drawing
const W = 1024;
const H = 1024;
const MARGIN = 30; // page margin
const INNER = W - 2 * MARGIN; // 964

// A jagged explosion burst centred at (cx, cy): alternating long/short
// spikes, drawn as filled triangles from the centre out.
function burst(cv: Canvas, cx: number, cy: number, rOuter: number, rInner: number, c: RGB): void {
  const spikes = 14;
  for (let i = 0; i < spikes; i++) {
    const a0 = (i / spikes) * Math.PI * 2;
    const a1 = ((i + 0.5) / spikes) * Math.PI * 2;
    const a2 = ((i + 1) / spikes) * Math.PI * 2;
    const x0 = Math.round(cx + Math.cos(a0) * rInner);
    const y0 = Math.round(cy + Math.sin(a0) * rInner);
    const x1 = Math.round(cx + Math.cos(a1) * rOuter);
    const y1 = Math.round(cy + Math.sin(a1) * rOuter);
    const x2 = Math.round(cx + Math.cos(a2) * rInner);
    const y2 = Math.round(cy + Math.sin(a2) * rInner);
    fillTriangle(cv, x0, y0, x1, y1, x2, y2, c);
  }
  cv.circle(cx, cy, Math.round(rInner * 0.55), c, true);
}

function fillTriangle(cv: Canvas, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
      const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
      const g = 1 - a - b;
      if (a >= 0 && b >= 0 && g >= 0) cv.set(x, y, c);
    }
  }
}

// A small schoolhouse: walls, pitched roof, door, windows, flagpole.
function schoolhouse(cv: Canvas, x: number, y: number, w: number, h: number): void {
  const roofH = Math.round(h * 0.35);
  fillTriangle(cv, x, y + roofH, x + Math.round(w / 2), y, x + w, y + roofH, RED);
  cv.fillRect(x, y + roofH, w, h - roofH, LIGHT);
  cv.fillRect(x, y + roofH, w, 4, INK);
  cv.vline(x, y + roofH, y + h, INK, 3);
  cv.vline(x + w - 3, y + roofH, y + h, INK, 3);
  cv.hline(x, x + w, y + h - 3, INK, 3);
  // Door and windows.
  const dw = Math.round(w * 0.16);
  cv.fillRect(x + Math.round(w / 2) - Math.round(dw / 2), y + h - Math.round(h * 0.38), dw, Math.round(h * 0.38), BLUE);
  const ww = Math.round(w * 0.16);
  const wh = Math.round(h * 0.22);
  cv.fillRect(x + Math.round(w * 0.14), y + roofH + Math.round(h * 0.12), ww, wh, BLUE);
  cv.fillRect(x + w - Math.round(w * 0.14) - ww, y + roofH + Math.round(h * 0.12), ww, wh, BLUE);
  // Flagpole with a small flag.
  cv.vline(x + Math.round(w / 2), y - 26, y, INK, 3);
  fillTriangle(cv, x + Math.round(w / 2) + 2, y - 26, x + Math.round(w / 2) + 30, y - 19, x + Math.round(w / 2) + 2, y - 12, RED);
}

// A quadcopter drone: body, four arms, four rotors.
function drone(cv: Canvas, cx: number, cy: number, s: number): void {
  cv.fillRect(cx - 14 * s, cy - 6 * s, 28 * s, 12 * s, INK);
  cv.fillRect(cx - 4 * s, cy - 10 * s, 8 * s, 20 * s, INK);
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    cv.line(cx + dx * 10 * s, cy + dy * 6 * s, cx + dx * 22 * s, cy + dy * 14 * s, INK, 3);
    cv.hline(cx + dx * 22 * s - 14 * s, cx + dx * 22 * s + 14 * s, cy + dy * 14 * s, INK, 3);
  }
  cv.circle(cx, cy - 1 * s, 3 * s, RED, true);
}

// A missile arcing down with a shield: the intercepted strike.
function missileShield(cv: Canvas, x: number, y: number, w: number, h: number): void {
  // Shield outline.
  const cx = x + Math.round(w * 0.5);
  cv.line(x + 8, y + 8, cx, y + 2, BLUE, 3);
  cv.line(cx, y + 2, x + w - 8, y + 8, BLUE, 3);
  cv.line(x + 8, y + 8, x + 8, y + Math.round(h * 0.55), BLUE, 3);
  cv.line(x + w - 8, y + 8, x + w - 8, y + Math.round(h * 0.55), BLUE, 3);
  cv.line(x + 8, y + Math.round(h * 0.55), cx, y + h - 4, BLUE, 3);
  cv.line(x + w - 8, y + Math.round(h * 0.55), cx, y + h - 4, BLUE, 3);
  // Missile crossing the shield, broken by a burst.
  cv.line(x + 6, y + h - 10, cx + 6, y + 18, INK, 4);
  fillTriangle(cv, cx + 6, y + 18, cx + 16, y + 26, cx - 2, y + 30, INK);
  burst(cv, cx + 2, y + 34, 16, 8, ORANGE);
}

// A ballot box with a ballot going in.
function ballotBox(cv: Canvas, x: number, y: number, w: number, h: number): void {
  const boxY = y + Math.round(h * 0.35);
  const boxH = h - Math.round(h * 0.35);
  cv.fillRect(x, boxY, w, boxH, LIGHT);
  cv.vline(x, boxY, y + h, INK, 3);
  cv.vline(x + w - 3, boxY, y + h, INK, 3);
  cv.hline(x, x + w, boxY, INK, 3);
  cv.hline(x, x + w, y + h - 3, INK, 3);
  // Ballot paper sliding into the slot.
  cv.fillRect(x + Math.round(w * 0.32), y, Math.round(w * 0.36), Math.round(h * 0.42), PAPER);
  cv.vline(x + Math.round(w * 0.32), y, y + Math.round(h * 0.42), INK, 2);
  cv.vline(x + Math.round(w * 0.68), y, y + Math.round(h * 0.42), INK, 2);
  cv.line(x + Math.round(w * 0.38), y + 12, x + Math.round(w * 0.46), y + 22, RED, 3);
  cv.line(x + Math.round(w * 0.46), y + 22, x + Math.round(w * 0.62), y + 4, RED, 3);
  // Tick on the box front.
  cv.line(x + Math.round(w * 0.3), boxY + Math.round(boxH * 0.55), x + Math.round(w * 0.45), boxY + Math.round(boxH * 0.75), RED, 4);
  cv.line(x + Math.round(w * 0.45), boxY + Math.round(boxH * 0.75), x + Math.round(w * 0.72), boxY + Math.round(boxH * 0.3), RED, 4);
}

// A judge's gavel: a red head, a diagonal handle, a sound block.
function gavel(cv: Canvas, x: number, y: number, w: number, h: number): void {
  // Head: a red bar across the top, tilted by drawing it as two steps.
  cv.fillRect(x + 22, y + 4, 34, 14, RED);
  cv.fillRect(x + 26, y + 18, 26, 4, RED);
  // Handle: diagonal from the head down to the block.
  cv.line(x + 34, y + 20, x + 12, y + h - 16, INK, 5);
  // Sound block.
  cv.hline(x + 2, x + 26, y + h - 8, INK, 5);
  burst(cv, x + 12, y + h - 16, 10, 5, ORANGE);
}

// A small globe: circle with two latitude strokes and a meridian.
function globe(cv: Canvas, cx: number, cy: number, r: number): void {
  cv.circle(cx, cy, r, BLUE, false);
  cv.circle(cx, cy, r, BLUE, false);
  const inner = Math.round(r * 0.55);
  cv.hline(cx - inner, cx + inner, cy - Math.round(r * 0.4), BLUE, 2);
  cv.hline(cx - inner, cx + inner, cy + Math.round(r * 0.4), BLUE, 2);
  for (let yy = -r; yy <= r; yy += 2) {
    const half = Math.round(Math.sqrt(Math.max(0, r * r - yy * yy)) * 0.45);
    cv.set(cx - half, cy + yy, BLUE);
    cv.set(cx + half, cy + yy, BLUE);
  }
}

// One story panel: kicker, headline lines, body lines, and a small icon
// drawn in the box at the panel's right.
interface PanelSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  kicker: string;
  kickerColor: RGB;
  headline: string[]; // pre-wrapped headline lines, scale 4
  body: string; // wrapped at scale 2
  icon: "drone" | "missile" | "ballot" | "gavel" | "globe" | "none";
}

function panel(cv: Canvas, p: PanelSpec): void {
  cv.fillRect(p.x, p.y, p.w, p.h, PAPER);
  cv.hline(p.x, p.x + p.w, p.y, INK, 3);
  cv.vline(p.x, p.y, p.y + p.h, INK, 2);
  cv.vline(p.x + p.w - 2, p.y, p.y + p.h, INK, 2);
  cv.hline(p.x, p.x + p.w, p.y + p.h - 2, INK, 2);
  const pad = 14;
  let y = p.y + 12;
  cv.text(p.x + pad, y, 2, p.kicker, p.kickerColor);
  y += 7 * 2 + 8;
  for (const line of p.headline) {
    cv.text(p.x + pad, y, 4, line, INK);
    y += 7 * 4 + 4;
  }
  y += 2;
  const iconW = p.icon === "none" ? 0 : 74;
  const bodyW = p.w - 2 * pad - iconW;
  const after = cv.paragraph(p.x + pad, y, 2, p.body, INK, bodyW, 3);
  if (p.icon !== "none") {
    const ix = p.x + p.w - pad - 64;
    const iy = y + 2;
    if (p.icon === "drone") drone(cv, ix + 32, iy + 34, 1);
    if (p.icon === "missile") missileShield(cv, ix, iy, 64, 68);
    if (p.icon === "ballot") ballotBox(cv, ix, iy, 64, 68);
    if (p.icon === "gavel") gavel(cv, ix, iy, 64, 68);
    if (p.icon === "globe") globe(cv, ix + 32, iy + 34, 30);
  }
  void after;
}

// ---------------------------------------------------------------- page
function drawPage(): Canvas {
  const cv = new Canvas(W, H, PAPER);
  // Outer frame.
  cv.fillRect(0, 0, W, 10, INK);
  cv.fillRect(0, H - 10, W, 10, INK);
  cv.fillRect(0, 0, 10, H, INK);
  cv.fillRect(W - 10, 0, 10, H, INK);

  // ---- Masthead -------------------------------------------------------
  let y = 34;
  cv.text(W / 2, y, 7, "THE WORLD IN ONE DAY", INK, "center");
  y += 7 * 7 + 10;
  cv.hline(MARGIN, W - MARGIN, y, RED, 4);
  y += 12;
  cv.text(W / 2, y, 4, "SATURDAY, 28 NOVEMBER 2026", RED, "center");
  y += 7 * 4 + 12;
  cv.hline(MARGIN, W - MARGIN, y, INK, 2);
  y += 10;

  // ---- Hero: Kunar school blast ---------------------------------------
  const heroY = y;
  const heroH = 296;
  cv.fillRect(MARGIN, heroY, INNER, heroH, PAPER);
  cv.hline(MARGIN, W - MARGIN, heroY, INK, 3);
  cv.vline(MARGIN, heroY, heroY + heroH, INK, 2);
  cv.vline(W - MARGIN - 2, heroY, heroY + heroH, INK, 2);
  cv.hline(MARGIN, W - MARGIN, heroY + heroH - 2, INK, 2);
  let hy = heroY + 14;
  cv.text(MARGIN + 16, hy, 3, "AFGHANISTAN  -  KUNAR PROVINCE", RED);
  hy += 7 * 3 + 10;
  cv.text(MARGIN + 16, hy, 6, "BLAST BESIDE SCHOOL", INK);
  hy += 7 * 6 + 6;
  cv.text(MARGIN + 16, hy, 6, "KILLS 7, WOUNDS 100", INK);
  hy += 7 * 6 + 12;
  // Scene: schoolhouse left, explosion burst above it, rubble line.
  const sceneX = MARGIN + 16;
  const sceneY = hy + 6;
  schoolhouse(cv, sceneX, sceneY + 34, 150, 92);
  burst(cv, sceneX + 178, sceneY + 52, 52, 26, ORANGE);
  burst(cv, sceneX + 178, sceneY + 52, 30, 15, RED);
  cv.fillRect(sceneX + 120, sceneY + 118, 130, 6, INK);
  // Standfirst beside the scene.
  const standX = sceneX + 268;
  cv.paragraph(
    standX,
    sceneY + 8,
    3,
    "AN EXPLOSION AT A DEPOT BESIDE A MIDDLE SCHOOL IN ASADABAD KILLED SEVEN PUPILS ON SATURDAY MORNING AND WOUNDED NEARLY 100. OFFICIALS BLAME NEGLIGENCE AT THE DEPOT.",
    INK,
    INNER - 32 - 268,
    6,
  );

  // ---- Middle row: Ukraine / Gulf / Taiwan ---------------------------
  const midY = heroY + heroH + 16;
  const midH = 236;
  const colW = Math.floor((INNER - 2 * 14) / 3);
  panel(cv, {
    x: MARGIN, y: midY, w: colW, h: midH,
    kicker: "UKRAINE  -  DRONE WAR", kickerColor: BLUE,
    headline: ["1,246 DRONES", "DOWNED"],
    body: "RUSSIA CLAIMS A RECORD NIGHT OF INTERCEPTIONS, MOSCOW INCLUDED. KYIV OFFERS A BLACK SEA CEASEFIRE SO GRAIN CAN SAIL.",
    icon: "drone",
  });
  panel(cv, {
    x: MARGIN + colW + 14, y: midY, w: colW, h: midH,
    kicker: "THE GULF  -  RIYADH", kickerColor: RED,
    headline: ["SAUDI STOPS", "MISSILE"],
    body: "SAUDI DEFENCES DOWN A HOUTHI CRUISE MISSILE. THE US NAVY DISABLES A SHIP IT SAYS TRIED TO BREACH THE IRAN BLOCKADE.",
    icon: "missile",
  });
  panel(cv, {
    x: MARGIN + 2 * (colW + 14), y: midY, w: colW, h: midH,
    kicker: "TAIWAN  -  ELECTION DAY", kickerColor: BLUE,
    headline: ["TAIWAN VOTES", "UNDER JETS"],
    body: "LOCAL POLLS AND A NUCLEAR VOTE HELD AS CHINA SENDS 33 WARPLANES AND 8 WARSHIPS AROUND THE ISLAND.",
    icon: "ballot",
  });

  // ---- Bottom row: Victoria / Spain / Kenya ---------------------------
  const botY = midY + midH + 16;
  const botH = 196;
  panel(cv, {
    x: MARGIN, y: botY, w: colW, h: botH,
    kicker: "AUSTRALIA  -  VICTORIA", kickerColor: BLUE,
    headline: ["LABOR LOSES", "VICTORIA"],
    body: "AFTER 12 YEARS IN POWER, LABOR CONCEDES. LIBERAL JESS WILSON TO BECOME PREMIER.",
    icon: "ballot",
  });
  panel(cv, {
    x: MARGIN + colW + 14, y: botY, w: colW, h: botH,
    kicker: "SPAIN  -  VOTE SUNDAY", kickerColor: RED,
    headline: ["SPAIN VOTES", "TOMORROW"],
    body: "SNAP ELECTION ON SUNDAY. FINAL POLLS PUT THE CONSERVATIVES AHEAD OF SANCHEZ.",
    icon: "globe",
  });
  panel(cv, {
    x: MARGIN + 2 * (colW + 14), y: botY, w: colW, h: botH,
    kicker: "KENYA  -  SHAKAHOLA", kickerColor: BLUE,
    headline: ["CULT LEADER", "GUILTY"],
    body: "PAUL MACKENZIE CONVICTED OVER THE DEATHS OF 123 FOLLOWERS HE TOLD TO FAST TO DEATH.",
    icon: "gavel",
  });

  // ---- Footer strip ----------------------------------------------------
  const footY = botY + botH + 14;
  cv.hline(MARGIN, W - MARGIN, footY, INK, 2);
  let fy = footY + 10;
  fy = cv.paragraph(MARGIN, fy, 2, "ALSO: GAZA - ISRAELI STRIKE KILLS TWO MSF STAFF - GERMANY PASSES RECORD BUDGET - PERU HELICOPTER CRASH KILLS 8 - MARKETS RALLY", INK, INNER, 3);
  fy += 2;
  cv.text(MARGIN, fy, 2, "SOURCES: AP, REUTERS, BBC  -  THE WORLD IN ONE DAY, SATURDAY 28 NOVEMBER 2026", GREY);
  return cv;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const png = drawPage().toPNG();
  const dest = join(outDir, "entry.png");
  writeFileSync(dest, png);
  console.log(`wrote ${dest} (${png.length} bytes, ${W}x${H})`);
}

main();
