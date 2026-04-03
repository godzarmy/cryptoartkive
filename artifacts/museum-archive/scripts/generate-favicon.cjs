/**
 * Generates public/favicon.ico from public/logo.png.
 * Produces a multi-size ICO file containing 16x16, 32x32, and 48x48 images.
 *
 * Usage:
 *   node scripts/generate-favicon.cjs
 *   pnpm --filter museum-archive generate-favicon
 */

'use strict';

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const INPUT = path.join(__dirname, '../public/logo.png');
const OUTPUT = path.join(__dirname, '../public/favicon.ico');
const SIZES = [16, 32, 48];

async function main() {
  if (!fs.existsSync(INPUT)) {
    console.error('Input file not found:', INPUT);
    process.exit(1);
  }

  const buffers = await Promise.all(
    SIZES.map(size => sharp(INPUT).resize(size, size).png().toBuffer())
  );

  const count = SIZES.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  const dataOffset = headerSize + dirEntrySize * count;

  let currentOffset = dataOffset;
  const entries = buffers.map((buffer, i) => {
    const entry = { size: SIZES[i], buffer, offset: currentOffset };
    currentOffset += buffer.length;
    return entry;
  });

  const totalSize = currentOffset;
  const ico = Buffer.alloc(totalSize);

  ico.writeUInt16LE(0, 0);
  ico.writeUInt16LE(1, 2);
  ico.writeUInt16LE(count, 4);

  entries.forEach(({ size, buffer, offset }, i) => {
    const base = headerSize + i * dirEntrySize;
    ico.writeUInt8(size === 256 ? 0 : size, base);
    ico.writeUInt8(size === 256 ? 0 : size, base + 1);
    ico.writeUInt8(0, base + 2);
    ico.writeUInt8(0, base + 3);
    ico.writeUInt16LE(1, base + 4);
    ico.writeUInt16LE(32, base + 6);
    ico.writeUInt32LE(buffer.length, base + 8);
    ico.writeUInt32LE(offset, base + 12);
  });

  entries.forEach(({ buffer, offset }) => {
    buffer.copy(ico, offset);
  });

  fs.writeFileSync(OUTPUT, ico);
  console.log('Generated', OUTPUT);
  entries.forEach(({ size, buffer }) => {
    console.log(`  ${size}x${size}: ${buffer.length} bytes`);
  });
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
