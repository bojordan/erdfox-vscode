// @ts-check
/**
 * Generates the Erdfox color themes from the vendored Nightfox-family base themes.
 *
 * Dark variants come from Nordfox. Every color keeps its exact OKLCH lightness, so each
 * variant has the same contrast as Nordfox. Only hue and chroma are shifted toward the
 * variant's earth tone. Light variants get the same hue treatment on a light base: either
 * Nordfox with its lightness mirrored, or one of Nightfox's own light themes. Each variant
 * also gets an app-independent palette of its colors by role in `palettes/`.
 * Run with `npm run build`; pass `--verbose` to print the mapping.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const verbose = process.argv.includes('--verbose');

/**
 * The themes a variant can be built from. Every base has Nordfox's exact structure, so
 * Nordfox's color under the same key tells what role a base color plays (neutral, UI accent
 * or syntax). Knobs:
 * - `syntaxChromaScale` multiplies the chroma of syntax and status colors; < 1 mutes them
 *   toward earthier tones.
 * - `mirror` flips lightness around the editor background: each color keeps its WCAG contrast
 *   ratio against the editor background, which becomes a paper of OKLCH lightness `paper`.
 *   Surfaces darker than the editor background (side bar, title bar) stay darker than it.
 * @type {Record<string, { file: string; type: 'dark' | 'light'; syntaxChromaScale: number; mirror?: { paper: number } }>}
 */
const bases = {
	nordfox: { file: 'src/nordfox-color-theme.json', type: 'dark', syntaxChromaScale: 0.85 },
	mirror: { file: 'src/nordfox-color-theme.json', type: 'light', syntaxChromaScale: 1, mirror: { paper: 0.945 } },
	dayfox: { file: 'src/dayfox-color-theme.json', type: 'light', syntaxChromaScale: 0.7 },
	// No shipped variant uses Dawnfox; it stays available for experiments.
	dawnfox: { file: 'src/dawnfox-color-theme.json', type: 'light', syntaxChromaScale: 0.85 },
};

/**
 * Syntax color families, by the OKLCH hue of their Nordfox color. A base color belongs to the
 * family nearest the hue of Nordfox's color under the same key.
 * @typedef {'red' | 'orange' | 'yellow' | 'green' | 'cyan' | 'blue' | 'magenta'} Family
 * @type {Record<Family, number>}
 */
const families = { red: 15, orange: 39, yellow: 84, green: 131, cyan: 217, blue: 249, magenta: 330 };

/**
 * Colors whose hues a variant can take for its syntax families. Only hue is taken from them;
 * lightness and chroma still come from the base, so contrast and Erdfox's muting are unchanged.
 * A family left out takes a hue between the nearest families the palette gives.
 * @type {Record<string, Partial<Record<Family, string>>>}
 */
const palettes = {
	// Drop + Matt3o MT3 Susuwatari keycaps, sampled from a photo: legend colors of Esc (red),
	// the alphas (cream), Shift (green) and Ctrl (a powder blue, Nordfox's cyan role).
	susuwatari: { red: '#d38e8c', yellow: '#edefdc', green: '#b9d1ad', cyan: '#afd6e3' },
};

/**
 * Each variant is anchored to a Windows accent color. Optional knobs:
 * - `base` names the entry of `bases` to build from (default `nordfox`).
 * - `saturation` multiplies the final chroma of every color (default 1).
 * - `neutralSaturation` multiplies the chroma of the neutrals only (default 1); < 1 makes
 *   surfaces and text grayer and leaves the UI accent and syntax colors alone.
 * - `nordPull` rotates the anchor hue this fraction of the way back toward Nordfox's
 *   blue-gray (default 0), making the variant colder. A negative value rotates away from
 *   it, making the variant warmer.
 * - `palette` names the entry of `palettes` that sets the hue of each syntax and status
 *   color family. Without one, syntax colors keep the base's hues.
 * - `accent` names the palette family whose hue the UI accent takes (default: the anchor's).
 * @typedef {{ id: string; label: string; windowsColor: string; base?: string; saturation?: number; neutralSaturation?: number; nordPull?: number; palette?: string; accent?: Family }} Variant
 * @type {Variant[]}
 */
const variants = [
	{ id: 'sage', label: 'Erdfox Sage', windowsColor: '#525e54' },
	{ id: 'sage-muted', label: 'Erdfox Sage Muted', windowsColor: '#525e54', saturation: 0.35, nordPull: 0.3 },
	{ id: 'desert', label: 'Erdfox Desert', windowsColor: '#7e735f' },
	// Desert sits opposite Nordfox on the hue wheel, so a smaller pull already cools it to khaki.
	{ id: 'desert-muted', label: 'Erdfox Desert Muted', windowsColor: '#7e735f', saturation: 0.35, nordPull: 0.15 },
	// Lichen and Limestone are Sage and Desert with grayer surfaces and text, and each hue
	// nudged toward the other's: Sage warmer, Desert cooler.
	{ id: 'lichen', label: 'Erdfox Lichen', windowsColor: '#525e54', neutralSaturation: 0.6, nordPull: -0.15 },
	{ id: 'limestone', label: 'Erdfox Limestone', windowsColor: '#7e735f', neutralSaturation: 0.6, nordPull: 0.1 },
	// Slate: the Susuwatari keycaps' gray alphas for surfaces, their legend colors in syntax, and
	// their powder-blue Ctrl and Alt legends for the UI accent.
	{ id: 'slate', label: 'Erdfox Slate', windowsColor: '#898d96', palette: 'susuwatari', accent: 'cyan' },
	// Light themes: each earth tone on Dayfox (Light) and on the mirrored Nordfox base (Light Soft).
	{ id: 'sage-light', label: 'Erdfox Sage Light', windowsColor: '#525e54', base: 'dayfox' },
	{ id: 'sage-light-soft', label: 'Erdfox Sage Light Soft', windowsColor: '#525e54', base: 'mirror' },
	{ id: 'desert-light', label: 'Erdfox Desert Light', windowsColor: '#7e735f', base: 'dayfox' },
	{ id: 'desert-light-soft', label: 'Erdfox Desert Light Soft', windowsColor: '#7e735f', base: 'mirror' },
	{ id: 'lichen-light', label: 'Erdfox Lichen Light', windowsColor: '#525e54', base: 'dayfox', neutralSaturation: 0.6, nordPull: -0.15 },
	{ id: 'lichen-light-soft', label: 'Erdfox Lichen Light Soft', windowsColor: '#525e54', base: 'mirror', neutralSaturation: 0.6, nordPull: -0.15 },
	{ id: 'limestone-light', label: 'Erdfox Limestone Light', windowsColor: '#7e735f', base: 'dayfox', neutralSaturation: 0.6, nordPull: 0.1 },
	{ id: 'limestone-light-soft', label: 'Erdfox Limestone Light Soft', windowsColor: '#7e735f', base: 'mirror', neutralSaturation: 0.6, nordPull: 0.1 },
	{ id: 'slate-light', label: 'Erdfox Slate Light', windowsColor: '#898d96', base: 'dayfox', palette: 'susuwatari', accent: 'cyan' },
	{ id: 'slate-light-soft', label: 'Erdfox Slate Light Soft', windowsColor: '#898d96', base: 'mirror', palette: 'susuwatari', accent: 'cyan' },
];

const tuning = {
	// Nordfox's mid-tone neutral (line numbers, borders). The Windows color takes its place,
	// so neutral chroma is scaled by windowsColor.c / neutralReference.c.
	neutralReference: '#5a657d',
	// Chroma multiplier for Nordfox's blue UI accent once it is recolored to the earth tone.
	uiAccentChromaScale: 1,
	// Fraction of the way Nordfox's blues ("frost") rotate toward the earth tone in syntax.
	frostHuePull: 0.3,
	// Light themes only: WCAG contrast of a raised surface against the side bar it sits on,
	// keyed by the Nordfox color that plays the role.
	// Nordfox's side bar color, the role of every base's `sideBar.background`.
	chromeRole: '#232831',
	lightRaisedContrast: /** @type {Record<string, number>} */ ({ '#39404f': 1.12, '#3e4a5b': 1.25, '#444c5e': 1.25 }),
};

// Nordfox's terminal bright black is a saturated slate; treat it as a neutral.
const extraNeutrals = new Set(['#465780']);

// `colors` keys whose hue carries meaning (diagnostics, git, diff, terminal, ...). Their
// colors get the syntax treatment instead of becoming the variant's UI accent.
const semanticColorKey = /^(terminal\.ansi|charts\.|gitDecoration\.|editorBracketHighlight\.|merge\.|diffEditor\.|symbolIcon\.|testing\.|debug|problems|notifications(Error|Warning|Info)Icon|inputValidation\.(error|warning|info)|editor(Error|Warning|Info|Hint)\.|editorGutter\.(modified|added|deleted)|editorOverviewRuler\.(error|warning|info|modified|added|deleted))/;

// Selections and other raised surfaces that sit on the side bar color (lists, menus, quick
// pick, status bar). In Nordfox the side bar is darker than the editor and these are lighter,
// so they stand out. In a light theme both are darker than the editor and would blend, so
// these are set to a fixed contrast below the side bar instead.
const raisedOnChromeKey = /^(list\.(activeSelection|inactiveSelection|focus|hover)Background|listFilterWidget\.background|quickInputList\.focusBackground|menu(bar)?\.selectionBackground|editorSuggestWidget\.selectedBackground|peekViewResult\.selectionBackground|statusBarItem\.prominent(Hover)?Background|button\.secondaryBackground)$/;

/**
 * Workbench colors newer than Nightfox, each copied from a generated color, keyed by theme type.
 * Nordfox's `focusBorder` is transparent and its `input.background` is the side bar color. In
 * dark themes the side bar color is also the Agents window's chat background, so the chat input
 * vanished while focused. Light themes put that chat on the editor color, so the input's darker
 * background already sets it apart.
 * @type {Record<'dark' | 'light', Record<string, string>>}
 */
const derivedColors = {
	dark: { 'agentsChatInput.background': 'editor.background', 'agentsChatInput.focusBorder': 'textPreformat.foreground' },
	light: { 'agentsChatInput.focusBorder': 'textPreformat.foreground' },
};

// Mirrored themes leave the terminal's blacks and whites alone, as Nightfox's light themes do.
const unmirroredColorKey = /^terminal\.ansi(Bright)?(Black|White)$/;

// Overlay strengths that Nightfox's light themes change from the dark ones; mirrored themes follow.
/** @type {Record<string, string>} */
const mirroredAlpha = { 'widget.shadow': '1a', 'scrollbar.shadow': '1a', 'list.hoverBackground': 'cc' };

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

/** WCAG relative luminance. @param {number[]} rgb gamma-encoded sRGB channels */
const luminance = rgb => {
	const [r, g, b] = rgb.map(v => toLinear(Math.min(1, Math.max(0, v))));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** @param {string} hex `#rrggbb` */
const hexLuminance = hex => luminance([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255));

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
 * Finds the lightness at which a color of this chroma and hue has the given luminance.
 * @param {{ c: number; h: number }} ch @param {number} target WCAG relative luminance
 */
function lightnessForLuminance(ch, target) {
	let lo = 0, hi = 1;
	for (let i = 0; i < 24; i++) {
		const mid = (lo + hi) / 2;
		if (hexLuminance(oklchToHex({ ...ch, l: mid })) < target) { lo = mid; } else { hi = mid; }
	}
	return (lo + hi) / 2;
}

/** Signed degrees from hue `h` to `target` along the shorter arc. @param {number} h @param {number} target */
const shortArc = (h, target) => ((target - h + 540) % 360) - 180;

/**
 * Rotates hue `h` toward `target` along the shorter arc, or along the arc that passes
 * through hue `via` when one is given.
 * @param {number} h @param {number} target @param {number} amount 0..1 @param {number} [via]
 */
function pullHue(h, target, amount, via) {
	let delta = shortArc(h, target);
	if (via !== undefined) {
		const toVia = ((via - h) % 360 + 360) % 360;
		const forward = ((target - h) % 360 + 360) % 360;
		delta = toVia <= forward ? forward : forward - 360;
	}
	return (h + delta * amount + 360) % 360;
}

// #endregion

/** The family whose Nordfox hue is nearest. @param {number} h */
const familyOf = h => /** @type {Family} */ (Object.entries(families).reduce((best, [family, center]) => Math.abs(shortArc(h, center)) < Math.abs(shortArc(h, best[1])) ? [family, center] : best)[0]);

/**
 * The hue of every family: a palette color's own hue, or for a family the palette leaves out,
 * the hue that far along the arc between the nearest families it does give.
 * @param {Partial<Record<Family, string>>} palette @returns {Record<Family, number>}
 */
function resolvePalette(palette) {
	const order = /** @type {Family[]} */ (Object.keys(families));
	const given = order.map(family => palette[family] ? hexToOklch(/** @type {string} */ (palette[family])).h : undefined);
	if (!given.some(h => h !== undefined)) {
		throw new Error('A palette needs at least one color');
	}
	const at = (/** @type {number} */ i) => given[(i + order.length) % order.length];
	return /** @type {Record<Family, number>} */ (Object.fromEntries(order.map((family, i) => {
		if (given[i] !== undefined) {
			return [family, given[i]];
		}
		let prev = 1, next = 1;
		while (at(i - prev) === undefined) { prev++; }
		while (at(i + next) === undefined) { next++; }
		return [family, pullHue(/** @type {number} */ (at(i - prev)), /** @type {number} */ (at(i + next)), prev / (prev + next))];
	})));
}

/**
 * @param {Variant} variant
 * @param {string} editorBackground the base's `editor.background`
 * @param {string} chromeBackground the base's `sideBar.background`
 * @returns {(color: string, role: string, isChrome: boolean, key?: string) => string} `role` is
 * Nordfox's color for the same key
 */
function createShifter(variant, editorBackground, chromeBackground) {
	const base = bases[variant.base ?? 'nordfox'];
	const anchor = hexToOklch(variant.windowsColor);
	const reference = hexToOklch(tuning.neutralReference);
	const neutralChromaScale = anchor.c / reference.c;
	const saturation = variant.saturation ?? 1;
	// Colder means rotating through cyan (200°), never through the warm reds.
	const hue = pullHue(anchor.h, reference.h, variant.nordPull ?? 0, 200);
	const backgroundLuminance = hexLuminance(editorBackground);
	const paletteHues = variant.palette ? resolvePalette(palettes[variant.palette]) : undefined;
	const accentHue = variant.accent && paletteHues ? paletteHues[variant.accent] : hue;

	/** @type {number | undefined} luminance of the generated side bar, computed on first use */
	let chromeLuminance;

	/** @type {(color: string, role: string, isChrome: boolean, key?: string) => string} */
	const shift = (color, role, isChrome, key) => {
		const hex = color.slice(0, 7).toLowerCase();
		const roleHex = role.slice(0, 7).toLowerCase();
		let alpha = color.slice(7);
		const lch = hexToOklch(hex);
		const roleLch = hexToOklch(roleHex);
		const isNeutral = roleLch.c < 0.05 || extraNeutrals.has(roleHex);
		const isFrost = !isNeutral && roleLch.h >= 200 && roleLch.h <= 260;

		// Neutrals and the UI accent take their chroma from Nordfox, so a light variant is as
		// colorful as its dark sibling whatever its base. Syntax colors keep the base's own.
		let shifted;
		if (isNeutral) {
			shifted = { l: lch.l, c: roleLch.c * neutralChromaScale * (variant.neutralSaturation ?? 1), h: hue };
		} else if (isFrost && isChrome) {
			shifted = { l: lch.l, c: roleLch.c * tuning.uiAccentChromaScale, h: accentHue };
		} else if (paletteHues) {
			shifted = { l: lch.l, c: lch.c * base.syntaxChromaScale, h: paletteHues[familyOf(roleLch.h)] };
		} else if (isFrost) {
			// Rotate the way Nordfox's color does, so a blue just past the opposite side of the
			// wheel from the earth tone still travels through cyan, not purple.
			const via = shortArc(roleLch.h, hue) * shortArc(lch.h, hue) < 0 ? roleLch.h : undefined;
			shifted = { l: lch.l, c: lch.c * base.syntaxChromaScale, h: pullHue(lch.h, hue, tuning.frostHuePull, via) };
		} else {
			shifted = { l: lch.l, c: lch.c * base.syntaxChromaScale, h: lch.h };
		}
		shifted.c *= saturation;

		if (base.mirror && lch.l > 0 && !(key && unmirroredColorKey.test(key))) {
			const ratio = (hexLuminance(hex) + 0.05) / (backgroundLuminance + 0.05);
			const paper = base.mirror.paper ** 3 + 0.05;
			shifted.l = lightnessForLuminance(shifted, (ratio >= 1 ? paper / ratio : paper * ratio) - 0.05);
		}
		const raisedContrast = base.type === 'light' && key && raisedOnChromeKey.test(key) ? tuning.lightRaisedContrast[roleHex] : undefined;
		if (raisedContrast) {
			chromeLuminance ??= hexLuminance(shift(chromeBackground, tuning.chromeRole, true));
			shifted.l = lightnessForLuminance(shifted, (chromeLuminance + 0.05) / raisedContrast - 0.05);
		}
		if (base.mirror && key && alpha && mirroredAlpha[key]) {
			alpha = mirroredAlpha[key];
		}
		return oklchToHex(shifted) + alpha;
	};
	return shift;
}

const colorPattern = /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/;

/**
 * @param {any} base the theme to recolor
 * @param {any} roles Nordfox, which has the same structure as `base`
 * @param {Variant} variant
 */
function buildTheme(base, roles, variant) {
	const shift = createShifter(variant, base.colors['editor.background'], base.colors['sideBar.background']);
	/** @type {Map<string, string>} */
	const mapping = new Map();
	const map = (/** @type {string} */ color, /** @type {string} */ role, /** @type {boolean} */ isChrome, /** @type {string} */ key) => {
		if (!colorPattern.test(color)) {
			return color;
		}
		if (!colorPattern.test(role)) {
			throw new Error(`${variant.id}: Nordfox has no color for ${key}`);
		}
		const result = shift(color, role, isChrome, key);
		mapping.set(`${color.toLowerCase()}${isChrome ? '' : ' (syntax)'}`, result);
		return result;
	};

	const colors = Object.fromEntries(Object.entries(base.colors).map(([key, value]) => [key, map(value, roles.colors[key], !semanticColorKey.test(key), key)]));
	const type = bases[variant.base ?? 'nordfox'].type;
	for (const [key, source] of Object.entries(derivedColors[type])) {
		colors[key] = colors[source];
	}

	const semanticTokenColors = Object.fromEntries(Object.entries(base.semanticTokenColors).map(([key, value]) => {
		const role = roles.semanticTokenColors[key];
		if (typeof value === 'string') {
			return [key, map(value, role, false, key)];
		}
		return [key, value.foreground ? { ...value, foreground: map(value.foreground, role?.foreground, false, key) } : value];
	}));

	const tokenColors = base.tokenColors.map((/** @type {any} */ rule, /** @type {number} */ i) => ({
		...rule,
		settings: Object.fromEntries(Object.entries(rule.settings).map(([key, value]) => [key, key === 'foreground' || key === 'background' ? map(value, roles.tokenColors[i]?.settings[key], false, `tokenColors[${i}]`) : value])),
	}));

	return {
		theme: {
			$schema: 'vscode://schemas/color-theme',
			name: variant.label,
			type: bases[variant.base ?? 'nordfox'].type,
			semanticHighlighting: base.semanticHighlighting,
			semanticTokenColors,
			colors,
			tokenColors,
		},
		mapping,
	};
}

/**
 * The app-independent palette written for each variant to `palettes/`, for ports to other
 * apps. Each role is read from the generated theme, so it is exactly the color VS Code shows.
 * A source is `colors:<key>`, `semantic:<token>` or `token:<scope>` (the first token color
 * rule listing that scope), with Nordfox's color under it. The build fails if Nordfox has a
 * different color there, so a role can't silently move. Comments give the Nightfox role.
 * @type {[path: string, source: string, nordfox: string][]}
 */
const paletteRoles = [
	['background.sunken', 'colors:sideBar.background', '#232831'], // bg0: side bar, title and status bars
	['background.base', 'colors:editor.background', '#2e3440'], // bg1: editor
	['background.raised', 'colors:dropdown.background', '#39404f'], // bg2: inputs, menus
	['background.overlay', 'colors:button.secondaryBackground', '#444c5e'], // bg3: hover
	['border', 'colors:textBlockQuote.border', '#5a657d'], // bg4
	['foreground.strong', 'colors:list.activeSelectionForeground', '#c7cdd9'], // fg0
	['foreground.base', 'colors:editor.foreground', '#cdcecf'], // fg1
	['foreground.muted', 'colors:foreground', '#abb1bb'], // fg2
	['foreground.faint', 'colors:descriptionForeground', '#7e8188'], // fg3
	['selection.base', 'colors:editor.inactiveSelectionBackground', '#3e4a5b'], // sel0
	['selection.strong', 'colors:editor.selectionBackground', '#4f6074'], // sel1
	// sel0 on the side bar; light themes set it apart from the side bar instead of the editor.
	['selection.onSunken', 'colors:list.activeSelectionBackground', '#3e4a5b'],
	['accent.base', 'colors:button.background', '#81a1c1'],
	['accent.hover', 'colors:button.hoverBackground', '#668aab'],
	['accent.foreground', 'colors:button.foreground', '#232831'],
	['hue.red', 'colors:terminal.ansiRed', '#bf616a'],
	['hue.orange', 'colors:charts.orange', '#c9826b'],
	['hue.yellow', 'colors:terminal.ansiYellow', '#ebcb8b'],
	['hue.green', 'colors:terminal.ansiGreen', '#a3be8c'],
	['hue.cyan', 'colors:terminal.ansiCyan', '#88c0d0'],
	['hue.blue', 'colors:terminal.ansiBlue', '#81a1c1'],
	['hue.magenta', 'colors:terminal.ansiMagenta', '#b48ead'],
	['hue.pink', 'colors:gitDecoration.stageDeletedResourceForeground', '#bf88bc'],
	['status.error', 'colors:editorError.foreground', '#bf616a'],
	['status.warning', 'colors:editorWarning.foreground', '#ebcb8b'],
	['status.info', 'colors:editorInfo.foreground', '#81a1c1'],
	['status.success', 'colors:testing.iconPassed', '#a3be8c'],
	['syntax.comment', 'semantic:comment', '#60728a'],
	['syntax.keyword', 'semantic:keyword', '#b48ead'],
	['syntax.operator', 'semantic:operator', '#88c0d0'],
	['syntax.function', 'semantic:function', '#668aab'],
	['syntax.string', 'semantic:string', '#a3be8c'],
	['syntax.number', 'semantic:number', '#c9826b'],
	['syntax.constant', 'semantic:variable.constant', '#ebcb8b'],
	['syntax.type', 'semantic:type', '#ebcb8b'],
	['syntax.property', 'semantic:property', '#88c0d0'],
	['syntax.parameter', 'semantic:parameter', '#a96ca5'],
	['syntax.variable', 'semantic:variable', '#cdcecf'],
	['syntax.builtin', 'semantic:variable.defaultLibrary', '#bf616a'],
	['syntax.regexp', 'semantic:regexp', '#88c0d0'],
	['syntax.tag', 'token:entity.name.tag', '#668aab'],
];

/**
 * Reads one palette source from a theme.
 * @param {any} theme @param {string} source @returns {string | undefined}
 */
function readSource(theme, source) {
	const [kind, key] = source.split(/:(.*)/);
	if (kind === 'colors') {
		return theme.colors[key];
	}
	if (kind === 'semantic') {
		const value = theme.semanticTokenColors[key];
		return typeof value === 'string' ? value : value?.foreground;
	}
	return theme.tokenColors.find((/** @type {any} */ rule) => [rule.scope].flat().includes(key))?.settings.foreground;
}

/**
 * @param {any} theme the generated theme @param {any} roles Nordfox @param {Variant} variant
 */
function buildPalette(theme, roles, variant) {
	/** @type {Record<string, any>} */
	const palette = { schema: 1, id: variant.id, name: variant.label, type: theme.type };
	for (const [path, source, nordfox] of paletteRoles) {
		if (readSource(roles, source)?.toLowerCase() !== nordfox) {
			throw new Error(`${variant.id}: Nordfox's ${source} is not ${nordfox}, so ${path} no longer reads the right role`);
		}
		const value = readSource(theme, source)?.toLowerCase();
		if (!value || !/^#[0-9a-f]{6}$/.test(value)) {
			throw new Error(`${variant.id}: ${path} (${source}) is ${value}, not an opaque #rrggbb color`);
		}
		const [group, name] = path.split('.');
		if (name) {
			(palette[group] ??= {})[name] = value;
		} else {
			palette[group] = value;
		}
	}
	return palette;
}

const read = (/** @type {string} */ file) => JSON.parse(readFileSync(new URL(file, root), 'utf8'));
const roles = read(bases.nordfox.file);
mkdirSync(new URL('themes/', root), { recursive: true });
mkdirSync(new URL('palettes/', root), { recursive: true });

for (const variant of variants) {
	const { theme, mapping } = buildTheme(read(bases[variant.base ?? 'nordfox'].file), roles, variant);
	const file = `themes/erdfox-${variant.id}-color-theme.json`;
	writeFileSync(new URL(file, root), JSON.stringify(theme, null, '\t') + '\n');
	const paletteFile = `palettes/erdfox-${variant.id}.json`;
	writeFileSync(new URL(paletteFile, root), JSON.stringify(buildPalette(theme, roles, variant), null, '\t') + '\n');
	console.log(`${variant.label}: wrote ${file} (${mapping.size} colors mapped) and ${paletteFile}`);
	if (verbose) {
		for (const [from, to] of [...mapping].sort()) {
			console.log(`  ${from.padEnd(20)} -> ${to}`);
		}
	}
}
