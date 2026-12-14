#!/usr/bin/env node
/* Draws the app icon as PNG, from the same shapes as assets/icon.svg.

   iOS takes an SVG for nothing: a home screen shortcut needs a square PNG,
   so the ring and the steam are drawn here as pixels and written as PNG with
   no dependency but zlib.

   Run: node scripts/make-icon.js   (writes assets/icon-180.png and -512.png) */

'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');

const CREAM = [251, 247, 239];
const TOMATO = [194, 65, 27];
const SAFFRON = [232, 176, 75];

/* the shape of the icon, in the 512 units the SVG uses */
const STEAM = [192, 256, 320];

function mix(base, over, alpha) {
  return base.map((channel, index) => channel * (1 - alpha) + over[index] * alpha);
}

/* one pixel of the drawing, as a colour */
function pixel(x, y) {
  let colour = CREAM.slice();

  /* the three curls of steam above the bowl */
  if (y >= 120 && y <= 180) {
    const sway = Math.sin(((y - 120) / 60) * Math.PI) * 6;
    for (let i = 0; i < STEAM.length; i++) {
      if (Math.abs(x - (STEAM[i] + sway)) <= 8) {
        colour = mix(colour, TOMATO, 0.85);
        break;
      }
    }
  }

  const distance = Math.hypot(x - 256, y - 292);

  /* the saffron pool inside the ring, at 40% over the paper */
  if (distance <= 78) colour = mix(colour, SAFFRON, 0.4);

  /* the ring itself */
  if (distance >= 118 && distance <= 138) colour = TOMATO.slice();

  return colour;
}

function render(size) {
  const scale = 512 / size;
  const rgba = Buffer.alloc(size * size * 4);
  const samples = 3;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const sum = [0, 0, 0];
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const colour = pixel(
            (px + (sx + 0.5) / samples) * scale,
            (py + (sy + 0.5) / samples) * scale
          );
          sum[0] += colour[0];
          sum[1] += colour[1];
          sum[2] += colour[2];
        }
      }
      const at = (py * size + px) * 4;
      const count = samples * samples;
      rgba[at] = Math.round(sum[0] / count);
      rgba[at + 1] = Math.round(sum[1] / count);
      rgba[at + 2] = Math.round(sum[2] / count);
      rgba[at + 3] = 255;
    }
  }

  return rgba;
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let crc = -1;
  for (let i = 0; i < buffer.length; i++) crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng(size, rgba) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;      /* eight bits a channel */
  header[9] = 6;      /* red, green, blue, alpha */
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;   /* no filter */
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

[180, 512].forEach((size) => {
  const file = path.join(ROOT, 'assets', 'icon-' + size + '.png');
  fs.writeFileSync(file, encodePng(size, render(size)));
  console.log('wrote ' + path.relative(ROOT, file));
});
