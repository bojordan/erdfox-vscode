'use strict';
/**
 * Adds "Erdfox: Choose Color Theme...", a two-step picker over the themes in package.json: first an
 * earth tone, then one of its dark and light variants. Like VS Code's own picker, it previews the
 * highlighted theme and restores the previous one when dismissed.
 */
const vscode = require('vscode');

/** @type {Record<string, string>} */
const toneDescriptions = {
	Sage: 'Gray-green with a sage accent',
	Desert: 'Warm taupe with a tan accent',
	Lichen: 'A grayer, warmer Sage',
	Limestone: 'A grayer, cooler Desert',
	Slate: 'Cool charcoal with a powder-blue accent',
};

// Keyed by what follows "Erdfox <Tone>" in a theme's label.
/** @type {Record<string, string>} */
const variantDescriptions = {
	'': 'Full saturation',
	Cool: '70% saturation, shifted toward Nordfox',
	Muted: '35% saturation, shifted toward Nordfox',
	'Light Mirror': 'Nordfox with its lightness flipped',
	'Light Dawn': 'Soft and bright, from Dawnfox',
	'Light Day': 'Crisp and vivid, from Dayfox',
};

/**
 * @typedef {{ label: string; tone: string; variant: string; dark: boolean }} Theme
 * @param {any} packageJSON
 * @returns {Theme[]}
 */
function readThemes(packageJSON) {
	return packageJSON.contributes.themes.map((/** @type {{ label: string; uiTheme: string }} */ theme) => {
		const [, tone, variant = ''] = /^Erdfox (\S+)(?: (.+))?$/.exec(theme.label) ?? [];
		return { label: theme.label, tone, variant, dark: theme.uiTheme === 'vs-dark' };
	});
}

/** The setting that holds the active theme of the given kind. @param {boolean} dark */
function themeSetting(dark) {
	if (!vscode.workspace.getConfiguration('window').get('autoDetectColorScheme')) {
		return 'workbench.colorTheme';
	}
	return dark ? 'workbench.preferredDarkColorTheme' : 'workbench.preferredLightColorTheme';
}

function currentThemeLabel() {
	const kind = vscode.window.activeColorTheme.kind;
	const dark = kind === vscode.ColorThemeKind.Dark || kind === vscode.ColorThemeKind.HighContrast;
	return vscode.workspace.getConfiguration().get(themeSetting(dark));
}

/**
 * Writes theme settings in order, remembering each setting's original value so the picker can
 * put it back.
 */
function createSession() {
	/** @type {Map<string, { target: vscode.ConfigurationTarget; value: unknown }>} */
	const originals = new Map();
	let queue = Promise.resolve();

	/** @param {string} key @param {unknown} value @param {vscode.ConfigurationTarget} target */
	const write = (key, value, target) => {
		queue = queue
			.then(() => vscode.workspace.getConfiguration().update(key, value, target))
			.catch(error => { vscode.window.showErrorMessage(`Erdfox: couldn't change ${key}: ${error.message ?? error}`); });
		return queue;
	};

	/** @param {Theme} theme */
	const preview = theme => {
		const key = themeSetting(theme.dark);
		if (!originals.has(key)) {
			const inspected = vscode.workspace.getConfiguration().inspect(key);
			const inWorkspace = inspected?.workspaceValue !== undefined;
			originals.set(key, {
				target: inWorkspace ? vscode.ConfigurationTarget.Workspace : vscode.ConfigurationTarget.Global,
				value: inWorkspace ? inspected?.workspaceValue : inspected?.globalValue,
			});
		}
		const original = /** @type {{ target: vscode.ConfigurationTarget }} */ (originals.get(key));
		return write(key, theme.label, original.target);
	};

	/** Restores every setting except, when given, the one that holds `keep`. @param {Theme} [keep] */
	const restore = keep => {
		const kept = keep && themeSetting(keep.dark);
		for (const [key, { target, value }] of originals) {
			if (key !== kept) {
				write(key, value, target);
			}
		}
		return queue;
	};

	return {
		preview,
		restore: () => restore(),
		/** @param {Theme} theme */
		commit: async theme => {
			await preview(theme);
			await restore(theme);
		},
	};
}

/**
 * Shows a quick pick that previews its active item, resolving to the accepted item, `'back'`, or
 * `undefined` when dismissed.
 * @template {vscode.QuickPickItem} T
 * @param {{ title: string; placeholder: string; items: (T | vscode.QuickPickItem)[]; active?: T; back?: boolean; preview: (item: T) => void }} options
 * @returns {Promise<T | 'back' | undefined>}
 */
function pick({ title, placeholder, items, active, back, preview }) {
	return new Promise(resolve => {
		const quickPick = vscode.window.createQuickPick();
		quickPick.title = title;
		quickPick.placeholder = placeholder;
		quickPick.matchOnDescription = true;
		quickPick.items = items;
		if (active) {
			quickPick.activeItems = [active];
		}
		if (back) {
			quickPick.buttons = [vscode.QuickInputButtons.Back];
		}
		/** @type {T | 'back' | undefined} */
		let result;
		const disposables = [
			quickPick.onDidChangeActive(([item]) => {
				if (item && item !== active) {
					active = /** @type {T} */ (item);
					preview(active);
				}
			}),
			quickPick.onDidAccept(() => {
				result = /** @type {T | undefined} */ (quickPick.activeItems[0]);
				quickPick.hide();
			}),
			quickPick.onDidTriggerButton(() => {
				result = 'back';
				quickPick.hide();
			}),
			quickPick.onDidHide(() => {
				disposables.forEach(d => d.dispose());
				quickPick.dispose();
				resolve(result);
			}),
		];
		quickPick.show();
	});
}

/** @param {Theme[]} themes */
async function chooseColorTheme(themes) {
	const session = createSession();
	const tones = [...new Set(themes.map(theme => theme.tone))];
	const current = themes.find(theme => theme.label === currentThemeLabel());

	/** The theme in `tone` closest to the current one: same kind, then same variant. @param {string} tone */
	const counterpart = tone => {
		const candidates = themes.filter(theme => theme.tone === tone);
		const sameKind = candidates.filter(theme => theme.dark === (current?.dark ?? true));
		return sameKind.find(theme => theme.variant === current?.variant) ?? sameKind[0] ?? candidates[0];
	};

	/** @param {Theme} theme */
	const toItem = theme => ({ label: theme.label, description: variantDescriptions[theme.variant] ?? '', theme });
	const separator = (/** @type {string} */ label) => ({ label, kind: vscode.QuickPickItemKind.Separator });
	const toneItems = tones.map(tone => ({ label: tone, description: toneDescriptions[tone] ?? '', tone }));

	let tone = current?.tone;
	for (;;) {
		const toneItem = await pick({
			title: 'Erdfox Color Theme (1/2)',
			placeholder: 'Select an earth tone (up/down keys to preview)',
			items: toneItems,
			active: toneItems.find(item => item.tone === tone),
			preview: item => session.preview(counterpart(item.tone)),
		});
		if (!toneItem || toneItem === 'back') {
			await session.restore();
			return;
		}
		tone = toneItem.tone;

		const ofTone = themes.filter(theme => theme.tone === tone);
		const dark = ofTone.filter(theme => theme.dark).map(toItem);
		const light = ofTone.filter(theme => !theme.dark).map(toItem);
		const start = counterpart(tone);
		const themeItem = await pick({
			title: `Erdfox ${tone} (2/2)`,
			placeholder: 'Select a variant (up/down keys to preview)',
			items: [
				...(dark.length ? [separator('dark themes'), ...dark] : []),
				...(light.length ? [separator('light themes'), ...light] : []),
			],
			active: [...dark, ...light].find(item => item.theme === start),
			back: true,
			preview: item => session.preview(item.theme),
		});
		if (themeItem === 'back') {
			continue;
		}
		if (!themeItem) {
			await session.restore();
			return;
		}
		await session.commit(themeItem.theme);
		return;
	}
}

/** @param {vscode.ExtensionContext} context */
function activate(context) {
	const themes = readThemes(context.extension.packageJSON);
	context.subscriptions.push(vscode.commands.registerCommand('erdfox.chooseColorTheme', () => chooseColorTheme(themes)));
}

module.exports = { activate };
