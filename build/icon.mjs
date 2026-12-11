// @ts-check
/**
 * Renders images/icon.png (256x256) from the generated themes: a rounded tile split diagonally
 * between the Sage and Desert Windows accent colors, with "code lines" in Erdfox Sage syntax colors.
 * Run `npm run build` first, then `npm run icon`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const root = new URL('../', import.meta.url);
const sage = JSON.parse(readFileSync(new URL('themes/erdfox-sage-color-theme.json', root), 'utf8'));
const token = (/** @type {string} */ name) => sage.semanticTokenColors[name];

const size = 256;
const radius = 48;
const samples = 4;
const halves = ['#525e54', '#7e735f'];

// [x, y, width, color] bars, 18px tall with round caps.
/** @type {[number, number, number, string][]} */
const bars = [
	[52, 62, 46, token('keyword')], [108, 62, 74, token('type')],
	[76, 100, 64, token('function')], [150, 100, 54, token('string')],
	[76, 138, 40, token('property')], [126, 138, 30, token('number')],
	[100, 176, 92, token('string')],
];
const barHeight = 18;

/** @param {string} hex */
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** Signed-distance test for a rounded rectangle. */
function inRoundedRect(/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ r) {
	const cx = Math.max(x + r, Math.min(px, x + w - r));
	const cy = Math.max(y + r, Math.min(py, y + h - r));
	return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}

/** @returns {number[] | undefined} RGB of the topmost shape at a point, if any. */
function sample(/** @type {number} */ px, /** @type {number} */ py) {
	if (!inRoundedRect(px, py, 0, 0, size, size, radius)) {
		return undefined;
	}
	for (const [x, y, w, color] of bars) {
		if (inRoundedRect(px, py, x, y, w, barHeight, barHeight / 2)) {
			return rgb(color);
		}
	}
	return rgb(px + py < size ? halves[0] : halves[1]);
}

const raw = Buffer.alloc(size * (size * 4 + 1));
for (let y = 0; y < size; y++) {
	raw[y * (size * 4 + 1)] = 0;
	for (let x = 0; x < size; x++) {
		const sum = [0, 0, 0, 0];
		for (let sy = 0; sy < samples; sy++) {
			for (let sx = 0; sx < samples; sx++) {
				const color = sample(x + (sx + 0.5) / samples, y + (sy + 0.5) / samples);
				if (color) {
					sum[0] += color[0]; sum[1] += color[1]; sum[2] += color[2]; sum[3]++;
				}
			}
		}
		const offset = y * (size * 4 + 1) + 1 + x * 4;
		if (sum[3]) {
			raw[offset] = Math.round(sum[0] / sum[3]);
			raw[offset + 1] = Math.round(sum[1] / sum[3]);
			raw[offset + 2] = Math.round(sum[2] / sum[3]);
		}
		raw[offset + 3] = Math.round(sum[3] / (samples * samples) * 255);
	}
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) {
		c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	}
	return c >>> 0;
});
/** @param {Buffer} buf */
const crc32 = buf => {
	let c = 0xffffffff;
	for (const byte of buf) {
		c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
	}
	return (c ^ 0xffffffff) >>> 0;
};
const chunk = (/** @type {string} */ type, /** @type {Buffer} */ data) => {
	const length = Buffer.alloc(4);
	length.writeUInt32BE(data.length);
	const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
	const crc = Buffer.alloc(4);
	crc.writeUInt32BE(crc32(body));
	return Buffer.concat([length, body, crc]);
};

const header = Buffer.alloc(13);
header.writeUInt32BE(size, 0);
header.writeUInt32BE(size, 4);
header[8] = 8; // bit depth
header[9] = 6; // RGBA

mkdirSync(new URL('images/', root), { recursive: true });
writeFileSync(new URL('images/icon.png', root), Buffer.concat([
	Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
	chunk('IHDR', header),
	chunk('IDAT', deflateSync(raw)),
	chunk('IEND', Buffer.alloc(0)),
]));
console.log('Wrote images/icon.png');
