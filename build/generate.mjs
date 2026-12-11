// @ts-check
/**
 * Generates the Erdfox color themes from the vendored Nordfox base theme.
 *
 * Every color keeps its exact OKLCH lightness, so each variant has the same
 * contrast as Nordfox. Only hue and chroma are shifted toward the variant's
 * earth tone. Run with `npm run build`; pass `--verbose` to print the mapping.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const verbose = process.argv.includes('--verbose');

/**
 * Each variant is anchored to a Windows accent color. Optional knobs:
 * - `saturation` multiplies the final chroma of every color (default 1).
 * - `nordPull` rotates the anchor hue this fraction of the way back toward Nordfox's
 *   blue-gray (default 0), making the variant colder.
 * @type {{ id: string; label: string; windowsColor: string; saturation?: number; nordPull?: number }[]}
 */
const variants = [
	{ id: 'sage', label: 'Erdfox Sage', windowsColor: '#525e54' },
	{ id: 'sage-cool', label: 'Erdfox Sage Cool', windowsColor: '#525e54', saturation: 0.7, nordPull: 0.3 },
	{ id: 'sage-muted', label: 'Erdfox Sage Muted', windowsColor: '#525e54', saturation: 0.35, nordPull: 0.3 },
	{ id: 'desert', label: 'Erdfox Desert', windowsColor: '#7e735f' },
	// Desert sits opposite Nordfox on the hue wheel, so a smaller pull already cools it to khaki.
	{ id: 'desert-cool', label: 'Erdfox Desert Cool', windowsColor: '#7e735f', saturation: 0.7, nordPull: 0.15 },
	{ id: 'desert-muted', label: 'Erdfox Desert Muted', windowsColor: '#7e735f', saturation: 0.35, nordPull: 0.15 },
];

const tuning = {
	// Nordfox's mid-tone neutral (line numbers, borders). The Windows color takes its place,
	// so neutral chroma is scaled by windowsColor.c / neutralReference.c.
	neutralReference: '#5a657d',
	// Chroma multiplier for Nordfox's blue UI accent once it is recolored to the earth tone.
	uiAccentChromaScale: 1,
	// Chroma multiplier for syntax and status colors; < 1 mutes them toward earthier tones.
	syntaxChromaScale: 0.85,
	// Fraction of the way Nordfox's blues ("frost") rotate toward the earth tone in syntax.
	frostHuePull: 0.3,
};

// Nordfox's terminal bright black is a saturated slate; treat it as a neutral.
const extraNeutrals = new Set(['#465780']);

// `colors` keys whose hue carries meaning (diagnostics, git, diff, terminal, ...). Their
// colors get the syntax treatment instead of becoming the variant's UI accent.
const semanticColorKey = /^(terminal\.ansi|charts\.|gitDecoration\.|editorBracketHighlight\.|merge\.|diffEditor\.|symbolIcon\.|testing\.|debug|problems|notifications(Error|Warning|Info)Icon|inputValidation\.(error|warning|info)|editor(Error|Warning|Info|Hint)\.|editorGutter\.(modified|added|deleted)|editorOverviewRuler\.(error|warning|info|modified|added|deleted))/;

// #region OKLCH color math

/** @param {number} c */
const toLinear = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
/** @param {number} c */
const toGamma = c => c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;

/** @param {string} hex `#rrggbb` */
function hexToOklch(hex) {
	const [r, g, b] = [1, 3, 5].map(i => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
	const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
	const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
	return { l: L, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}

/**
 * @param {{ l: number; c: number; h: number }} lch
 * @returns {number[]} gamma-encoded sRGB channels, possibly outside [0, 1]
 */
function oklchToRgb({ l: L, c, h }) {
	const A = c * Math.cos(h * Math.PI / 180);
	const B = c * Math.sin(h * Math.PI / 180);
	const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
	const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
	const s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s,
	].map(toGamma);
}

/**
 * Converts to hex, reducing chroma (never lightness) until the color fits in sRGB.
 * @param {{ l: number; c: number; h: number }} lch
 */
function oklchToHex(lch) {
	const inGamut = (/** @type {number[]} */ rgb) => rgb.every(v => v >= -1e-4 && v <= 1 + 1e-4);
	let rgb = oklchToRgb(lch);
	if (!inGamut(rgb)) {
		let lo = 0, hi = lch.c;
		for (let i = 0; i < 24; i++) {
			const mid = (lo + hi) / 2;
			if (inGamut(oklchToRgb({ ...lch, c: mid }))) { lo = mid; } else { hi = mid; }
		}
		rgb = oklchToRgb({ ...lch, c: lo });
	}
	return '#' + rgb.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
}

/**
 * Rotates hue `h` toward `target` along the shorter arc, or along the arc that passes
 * through hue `via` when one is given.
 * @param {number} h @param {number} target @param {number} amount 0..1 @param {number} [via]
 */
function pullHue(h, target, amount, via) {
	let delta = ((target - h + 540) % 360) - 180;
	if (via !== undefined) {
		const toVia = ((via - h) % 360 + 360) % 360;
		const forward = ((target - h) % 360 + 360) % 360;
		delta = toVia <= forward ? forward : forward - 360;
	}
	return (h + delta * amount + 360) % 360;
}

// #endregion

/**
 * @param {{ windowsColor: string; saturation?: number; nordPull?: number }} variant
 * @returns {(color: string, isChrome: boolean) => string}
 */
function createShifter(variant) {
	const anchor = hexToOklch(variant.windowsColor);
	const reference = hexToOklch(tuning.neutralReference);
	const neutralChromaScale = anchor.c / reference.c;
	const saturation = variant.saturation ?? 1;
	// Colder means rotating through cyan (200°), never through the warm reds.
	const hue = pullHue(anchor.h, reference.h, variant.nordPull ?? 0, 200);

	return (color, isChrome) => {
		const hex = color.slice(0, 7).toLowerCase();
		const alpha = color.slice(7);
		const lch = hexToOklch(hex);
		const isNeutral = lch.c < 0.05 || extraNeutrals.has(hex);
		const isFrost = !isNeutral && lch.h >= 200 && lch.h <= 260;

		let shifted;
		if (isNeutral) {
			shifted = { l: lch.l, c: lch.c * neutralChromaScale, h: hue };
		} else if (isFrost && isChrome) {
			shifted = { l: lch.l, c: lch.c * tuning.uiAccentChromaScale, h: hue };
		} else if (isFrost) {
			shifted = { l: lch.l, c: lch.c * tuning.syntaxChromaScale, h: pullHue(lch.h, hue, tuning.frostHuePull) };
		} else {
			shifted = { l: lch.l, c: lch.c * tuning.syntaxChromaScale, h: lch.h };
		}
		return oklchToHex({ ...shifted, c: shifted.c * saturation }) + alpha;
	};
}

const colorPattern = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/;

/**
 * @param {any} base
 * @param {{ id: string; label: string; windowsColor: string; saturation?: number }} variant
 */
function buildTheme(base, variant) {
	const shift = createShifter(variant);
	/** @type {Map<string, string>} */
	const mapping = new Map();
	const map = (/** @type {string} */ color, /** @type {boolean} */ isChrome) => {
		if (!colorPattern.test(color)) {
			return color;
		}
		const result = shift(color, isChrome);
		mapping.set(`${color.toLowerCase()}${isChrome ? '' : ' (syntax)'}`, result);
		return result;
	};

	const colors = Object.fromEntries(Object.entries(base.colors).map(([key, value]) => [key, map(value, !semanticColorKey.test(key))]));

	const semanticTokenColors = Object.fromEntries(Object.entries(base.semanticTokenColors).map(([key, value]) => {
		if (typeof value === 'string') {
			return [key, map(value, false)];
		}
		return [key, value.foreground ? { ...value, foreground: map(value.foreground, false) } : value];
	}));

	const tokenColors = base.tokenColors.map((/** @type {any} */ rule) => ({
		...rule,
		settings: Object.fromEntries(Object.entries(rule.settings).map(([key, value]) => [key, key === 'foreground' || key === 'background' ? map(value, false) : value])),
	}));

	return {
		theme: {
			$schema: 'vscode://schemas/color-theme',
			name: variant.label,
			type: base.type,
			semanticHighlighting: base.semanticHighlighting,
			semanticTokenColors,
			colors,
			tokenColors,
		},
		mapping,
	};
}

const base = JSON.parse(readFileSync(new URL('src/nordfox-color-theme.json', root), 'utf8'));
mkdirSync(new URL('themes/', root), { recursive: true });

for (const variant of variants) {
	const { theme, mapping } = buildTheme(base, variant);
	const file = `themes/erdfox-${variant.id}-color-theme.json`;
	writeFileSync(new URL(file, root), JSON.stringify(theme, null, '\t') + '\n');
	console.log(`${variant.label}: wrote ${file} (${mapping.size} colors mapped)`);
	if (verbose) {
		for (const [from, to] of [...mapping].sort()) {
			console.log(`  ${from.padEnd(20)} -> ${to}`);
		}
	}
}
