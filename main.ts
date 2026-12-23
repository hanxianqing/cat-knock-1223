// A cat, a tipped mug, and a completely convincing innocent face.
// Drawn pixel by pixel; no external assets.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

type RGB = [number, number, number];

function set(x: number, y: number, c: RGB, a = 1) {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 3;
  px[i] = Math.round(px[i] * (1 - a) + c[0] * a);
  px[i + 1] = Math.round(px[i + 1] * (1 - a) + c[1] * a);
  px[i + 2] = Math.round(px[i + 2] * (1 - a) + c[2] * a);
}

function rect(x0: number, y0: number, x1: number, y1: number, c: RGB, a = 1) {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) set(x, y, c, a);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(x, y, c, a);
    }
}

function ring(cx: number, cy: number, rx: number, ry: number, thick: number, c: RGB, a = 1) {
  for (let y = Math.floor(cy - ry - thick); y <= cy + ry + thick; y++)
    for (let x = Math.floor(cx - rx - thick); x <= cx + rx + thick; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (Math.abs(d - 1) * Math.min(rx, ry) <= thick / 2) set(x, y, c, a);
    }
}

function poly(pts: [number, number][], c: RGB, a = 1) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs));
  const x1 = Math.ceil(Math.max(...xs));
  const y0 = Math.floor(Math.min(...ys));
  const y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
          inside = !inside;
      }
      if (inside) set(x, y, c, a);
    }
}

function line(x0: number, y0: number, x1: number, y1: number, thick: number, c: RGB, a = 1) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) * 2;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thick / 2, thick / 2, c, a);
  }
}

// --- palette ---
const wall: RGB = [243, 231, 211];
const wallShade: RGB = [232, 216, 188];
const table: RGB = [168, 116, 72];
const tableDark: RGB = [146, 98, 58];
const fur: RGB = [238, 154, 62];
const furDark: RGB = [205, 116, 38];
const furLight: RGB = [252, 214, 160];
const cream: RGB = [255, 244, 224];
const ink: RGB = [52, 38, 30];
const mugRed: RGB = [196, 48, 49];
const mugDark: RGB = [150, 32, 36];
const coffee: RGB = [92, 52, 28];
const coffeeLight: RGB = [128, 78, 42];

// --- room: wall, a window of light, table ---
rect(0, 0, W, H, wall);
rect(0, 640, W, H, table);
for (let i = 0; i < 5; i++) rect(0, 700 + i * 68, W, 704 + i * 68, tableDark, 0.55);
rect(0, 640, W, 652, tableDark);
ellipse(820, 210, 190, 150, [250, 240, 214], 0.8);
rect(690, 70, 950, 350, [206, 226, 232], 0.9);
rect(690, 70, 950, 86, wallShade);
rect(690, 334, 950, 350, wallShade);
rect(690, 70, 706, 350, wallShade);
rect(934, 70, 950, 350, wallShade);
rect(812, 70, 828, 350, wallShade);
ellipse(770, 150, 52, 34, [255, 250, 235], 0.9);
ellipse(885, 255, 60, 36, [255, 250, 235], 0.85);

// soft shadows
ellipse(380, 905, 265, 42, [90, 55, 30], 0.35);
ellipse(745, 880, 215, 34, [90, 55, 30], 0.3);

// --- coffee spill first, so cat and mug sit on top of it ---
ellipse(700, 862, 250, 46, coffee, 0.92);
ellipse(585, 888, 150, 34, coffee, 0.9);
ellipse(845, 838, 130, 30, coffeeLight, 0.85);
ellipse(505, 862, 66, 20, coffee, 0.85);
ellipse(930, 890, 44, 14, coffee, 0.8);
ellipse(640, 905, 30, 10, coffeeLight, 0.8);
ellipse(455, 905, 20, 8, coffee, 0.75);
// a trail of coffee paw prints leading away from the spill to the cat
for (const [x, y, s] of [
  [560, 838, 1],
  [512, 862, 0.9],
  [468, 840, 0.8],
] as [number, number, number][]) {
  ellipse(x, y, 17 * s, 13 * s, coffee, 0.85);
  ellipse(x - 18 * s, y - 14 * s, 7 * s, 9 * s, coffee, 0.85);
  ellipse(x, y - 19 * s, 7 * s, 9 * s, coffee, 0.85);
  ellipse(x + 18 * s, y - 14 * s, 7 * s, 9 * s, coffee, 0.85);
}

// --- the tipped mug, lying on its side, mouth toward the spill ---
poly(
  [
    [700, 700],
    [880, 742],
    [868, 858],
    [688, 824],
  ],
  mugRed,
);
poly(
  [
    [700, 700],
    [880, 742],
    [876, 782],
    [694, 742],
  ],
  [214, 74, 72],
);
// mug mouth (opening) facing left-down, dark coffee inside
ellipse(694, 762, 34, 66, cream);
ellipse(690, 762, 25, 55, coffee);
ellipse(684, 738, 12, 22, coffeeLight, 0.8);
// handle sticking up
ring(806, 692, 62, 44, 22, mugDark);
ring(806, 692, 62, 44, 12, mugRed);
// a white stripe so it reads as a mug, not a bucket
line(742, 712, 730, 832, 16, cream, 0.9);
// last drips leaving the mouth
ellipse(652, 812, 16, 10, coffee, 0.9);
ellipse(628, 836, 12, 8, coffee, 0.85);

// --- the cat, sitting very calmly, very far from the scene of the crime ---
// tail curling around the front, tip twitching
for (let t = 0; t <= 1; t += 0.01) {
  const ang = Math.PI * (0.15 + 1.05 * t);
  const x = 385 + Math.cos(ang) * 235;
  const y = 845 + Math.sin(ang) * 62;
  ellipse(x, y, 34, 26, fur);
}
ellipse(612, 872, 40, 26, furDark);
// body
ellipse(378, 712, 205, 205, fur);
ellipse(378, 760, 128, 150, furLight, 0.85);
// haunches
ellipse(215, 800, 92, 110, fur);
ellipse(545, 800, 92, 110, fur);
// body stripes
for (const [x, y, r] of [
  [238, 640, 0.5],
  [225, 710, 0.35],
  [520, 640, -0.5],
  [533, 710, -0.35],
] as [number, number, number][]) {
  line(x, y, x + Math.sin(r) * 70, y + 58, 17, furDark, 0.75);
}
// front legs, paws placed neatly together like a lawyer's hands
rect(318, 760, 366, 892, fur);
rect(392, 760, 440, 892, fur);
ellipse(342, 898, 40, 24, furLight);
ellipse(416, 898, 40, 24, furLight);
// one paw is faintly coffee-stained. The cat has no comment.
ellipse(438, 906, 22, 15, coffee, 0.55);
line(342, 884, 342, 906, 5, furDark, 0.8);
line(416, 884, 416, 906, 5, furDark, 0.8);
// ears
poly(
  [
    [252, 400],
    [268, 268],
    [372, 356],
  ],
  fur,
);
poly(
  [
    [508, 400],
    [492, 268],
    [388, 356],
  ],
  fur,
);
poly(
  [
    [278, 378],
    [288, 308],
    [344, 356],
  ],
  [244, 160, 150],
);
poly(
  [
    [482, 378],
    [472, 308],
    [416, 356],
  ],
  [244, 160, 150],
);
// head
ellipse(380, 470, 168, 150, fur);
ellipse(380, 530, 105, 82, furLight, 0.9);
// forehead stripes, kept short so they don't merge with the brows
for (const dx of [-58, 0, 58]) line(380 + dx, 336, 380 + dx, 368, 14, furDark, 0.8);
// wide innocent eyes, gaze pointedly up and away from the mug
ellipse(316, 462, 34, 40, [255, 255, 255]);
ellipse(444, 462, 34, 40, [255, 255, 255]);
ellipse(298, 444, 17, 24, ink);
ellipse(426, 444, 17, 24, ink);
ellipse(292, 434, 6, 8, [255, 255, 255]);
ellipse(420, 434, 6, 8, [255, 255, 255]);
// raised brows of pure innocence, arched high above the eyes
line(284, 408, 316, 394, 9, furDark);
line(316, 394, 348, 406, 9, furDark);
line(476, 408, 444, 394, 9, furDark);
line(444, 394, 412, 406, 9, furDark);
// nose and tiny unbothered mouth
poly(
  [
    [362, 522],
    [398, 522],
    [380, 542],
  ],
  [214, 110, 110],
);
line(380, 542, 380, 556, 6, ink);
line(380, 556, 356, 566, 6, ink);
line(380, 556, 404, 566, 6, ink);
// whiskers, all present and accounted for
for (const s of [-1, 1]) {
  line(380 + s * 70, 528, 380 + s * 205, 508, 5, ink, 0.65);
  line(380 + s * 72, 544, 380 + s * 210, 546, 5, ink, 0.65);
  line(380 + s * 68, 560, 380 + s * 198, 584, 5, ink, 0.65);
}
// blush of a cat who has never done anything wrong, ever
ellipse(262, 532, 34, 20, [244, 150, 140], 0.45);
ellipse(498, 532, 34, 20, [244, 150, 140], 0.45);

// coffee paw prints on the tabletop, walking away from the spill
for (const [x, y, s] of [
  [612, 946, 1],
  [540, 968, 0.92],
  [472, 946, 0.85],
] as [number, number, number][]) {
  ellipse(x, y, 16 * s, 12 * s, coffee, 0.8);
  ellipse(x - 17 * s, y - 13 * s, 6.5 * s, 8.5 * s, coffee, 0.8);
  ellipse(x, y - 18 * s, 6.5 * s, 8.5 * s, coffee, 0.8);
  ellipse(x + 17 * s, y - 13 * s, 6.5 * s, 8.5 * s, coffee, 0.8);
}

// --- PNG encode ---
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // RGB
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
if (png.length > 1024 * 1024) throw new Error(`png is ${png.length} bytes, gate is 1 MiB`);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "./output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`entry.png ${W}x${H} ${png.length} bytes`);
