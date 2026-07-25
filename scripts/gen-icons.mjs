import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, pixels) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 6; // color type RGBA
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;
  const ihdr = chunk("IHDR", ihdrData);

  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter none
    pixels[y].copy(raw, rowStart + 1);
  }
  const idatData = deflateSync(raw, { level: 9 });
  const idat = chunk("IDAT", idatData);
  const iend = chunk("IEND", Buffer.alloc(0));
  return Buffer.concat([sig, ihdr, idat, iend]);
}

// Simple canvas: array of rows, each row is a Buffer of width*4 bytes RGBA
function makeCanvas(size) {
  const rows = [];
  for (let y = 0; y < size; y++) rows.push(Buffer.alloc(size * 4));
  return rows;
}

function setPixel(rows, x, y, size, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const row = rows[y];
  const i = x * 4;
  row[i] = r;
  row[i + 1] = g;
  row[i + 2] = b;
  row[i + 3] = a;
}

function fillRect(rows, size, x0, y0, x1, y1, color) {
  const yStart = Math.max(0, Math.floor(y0));
  const yEnd = Math.min(size, Math.ceil(y1));
  const xStart = Math.max(0, Math.floor(x0));
  const xEnd = Math.min(size, Math.ceil(x1));
  for (let y = yStart; y < yEnd; y++) {
    for (let x = xStart; x < xEnd; x++) {
      setPixel(rows, x, y, size, color[0], color[1], color[2], color[3]);
    }
  }
}

function fillCircle(rows, size, cx, cy, radius, color) {
  const r2 = radius * radius;
  for (let y = Math.max(0, Math.floor(cy - radius)); y < Math.min(size, Math.ceil(cy + radius)); y++) {
    for (let x = Math.max(0, Math.floor(cx - radius)); x < Math.min(size, Math.ceil(cx + radius)); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        setPixel(rows, x, y, size, color[0], color[1], color[2], color[3]);
      }
    }
  }
}

const BG = [79, 70, 229, 255]; // indigo-600
const FG = [255, 255, 255, 255]; // white

function drawBarbell(rows, size, padFactor) {
  const pad = size * padFactor;
  const contentSize = size - pad * 2;
  const cx = size / 2;
  const cy = size / 2;
  const barHeight = contentSize * 0.14;
  const barLeft = cx - contentSize * 0.42;
  const barRight = cx + contentSize * 0.42;

  // background fill
  fillRect(rows, size, 0, 0, size, size, BG);

  // bar
  fillRect(rows, size, barLeft, cy - barHeight / 2, barRight, cy + barHeight / 2, FG);

  // plates (two sizes each side, like a barbell)
  const plateOuterW = contentSize * 0.1;
  const plateOuterH = contentSize * 0.5;
  const plateInnerW = contentSize * 0.08;
  const plateInnerH = contentSize * 0.34;

  // left outer plate
  fillRect(rows, size, barLeft - plateOuterW, cy - plateOuterH / 2, barLeft, cy + plateOuterH / 2, FG);
  // left inner plate
  fillRect(rows, size, barLeft - plateOuterW - plateInnerW, cy - plateInnerH / 2, barLeft - plateOuterW, cy + plateInnerH / 2, FG);
  // right outer plate
  fillRect(rows, size, barRight, cy - plateOuterH / 2, barRight + plateOuterW, cy + plateOuterH / 2, FG);
  // right inner plate
  fillRect(rows, size, barRight + plateOuterW, cy - plateInnerH / 2, barRight + plateOuterW + plateInnerW, cy + plateInnerH / 2, FG);
}

function generate(size, padFactor, filename) {
  const rows = makeCanvas(size);
  drawBarbell(rows, size, padFactor);
  const png = encodePNG(size, size, rows);
  writeFileSync(filename, png);
  console.log("wrote", filename);
}

mkdirSync("public/icons", { recursive: true });
generate(192, 0.22, "public/icons/icon-192.png");
generate(512, 0.22, "public/icons/icon-512.png");
generate(512, 0.32, "public/icons/maskable-512.png"); // more padding for safe zone
generate(180, 0.22, "public/icons/apple-touch-icon.png");
