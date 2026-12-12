// @ts-check
/**
 * Writes out/preview.html: the Nightfox base themes and every generated Erdfox variant side by side, with a
 * mock workbench (title, tabs, side bar, editor, terminal, status bar) using each theme's colors.
 * Run `npm run build` first, then `npm run preview` and open the file in a browser.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (/** @type {string} */ path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

const generated = read('package.json').contributes.themes.map((/** @type {{ path: string }} */ t) => read(t.path));
const ofType = (/** @type {string} */ type) => generated.filter((/** @type {{ type: string }} */ t) => t.type === type);
// Each row starts with the Nightfox themes it was generated from.
const rows = [
	[read('src/nordfox-color-theme.json'), ...ofType('dark')],
	[read('src/dawnfox-color-theme.json'), read('src/dayfox-color-theme.json'), ...ofType('light')],
];
const themes = rows.flat();

/** Mirrors VS Code's TextMate scope matching closely enough for a preview: longest matching prefix wins. */
function tokenColor(/** @type {any} */ theme, /** @type {string} */ scope) {
	let best = { length: -1, color: theme.colors['editor.foreground'], fontStyle: '' };
	for (const rule of theme.tokenColors) {
		for (const selector of [rule.scope].flat()) {
			if ((scope === selector || scope.startsWith(selector + '.')) && selector.length > best.length && rule.settings.foreground) {
				best = { length: selector.length, color: rule.settings.foreground, fontStyle: rule.settings.fontStyle ?? '' };
			}
		}
	}
	return best;
}

/** @type {[string, string | null][][]} */
const code = [
	[['// Fetch the user and greet them', 'comment']],
	[['import', 'keyword.control'], [' { ', null], ['readFile', 'variable'], [' } ', null], ['from', 'keyword.control'], [' ', null], ["'node:fs'", 'string']],
	[],
	[['export', 'keyword.control'], [' ', null], ['class', 'storage.type'], [' ', null], ['Greeter', 'entity.name.type.class'], [' {', null]],
	[['\tprivate', 'storage.modifier'], [' ', null], ['count', 'variable.other.object.property'], [' = ', null], ['42', 'constant.numeric'], [';', null]],
	[],
	[['\tasync', 'storage.modifier'], [' ', null], ['greet', 'entity.name.function'], ['(', null], ['name', 'variable.parameter'], [': ', null], ['string', 'support.type.primitive'], [') {', null]],
	[['\t\tconst', 'storage.type'], [' ', null], ['enabled', 'variable'], [' = ', null], ['true', 'constant.language.boolean'], [';', null]],
	[['\t\tif', 'keyword.control'], [' (', null], ['this', 'variable.language.this'], ['.', 'punctuation.accessor'], ['count', 'variable.other.object.property'], [' > ', 'keyword.operator'], ['0', 'constant.numeric'], [') {', null]],
	[['\t\t\treturn', 'keyword.control'], [' ', null], ['`Hello, ', 'string'], ['${', 'punctuation.section.embedded'], ['name', 'variable'], ['}', 'punctuation.section.embedded'], ['!`', 'string'], [';', null]],
	[['\t\t}', null]],
	[['\t\tthrow', 'keyword.control'], [' ', null], ['new', 'keyword.operator.new'], [' ', null], ['Error', 'support.class'], ['(', null], ["'no greetings left'", 'string'], [');', null]],
	[['\t}', null]],
	[['}', null]],
];

const escape = (/** @type {string} */ s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\t/g, '  ');

function renderTheme(/** @type {any} */ t) {
	const c = (/** @type {string} */ key) => t.colors[key];
	const lines = code.map((tokens, i) => {
		const spans = tokens.map(([text, scope]) => {
			if (!scope) {
				return escape(text);
			}
			const { color, fontStyle } = tokenColor(t, scope);
			const style = `color:${color};${fontStyle.includes('italic') ? 'font-style:italic;' : ''}${fontStyle.includes('bold') ? 'font-weight:bold;' : ''}`;
			return `<span style="${style}">${escape(text)}</span>`;
		}).join('');
		const active = i === 8;
		return `<div class="line" style="${active ? `background:${c('editor.lineHighlightBackground')}` : ''}"><span class="ln" style="color:${c(active ? 'editorLineNumber.activeForeground' : 'editorLineNumber.foreground')}">${i + 1}</span>${spans || '&nbsp;'}</div>`;
	}).join('');

	const ansi = ['Black', 'Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan', 'White'];
	const swatches = ['', 'Bright'].map(prefix => ansi.map(name => `<span class="sw" title="${prefix}${name}" style="background:${c(`terminal.ansi${prefix}${name}`)}"></span>`).join('')).join('<br>');

	return `<section class="win" style="background:${c('editor.background')};color:${c('foreground')}">
	<div class="title" style="background:${c('titleBar.activeBackground')};color:${c('titleBar.activeForeground')}">${escape(t.name)}</div>
	<div class="body">
		<div class="activity" style="background:${c('activityBar.background')};border-left:2px solid ${c('activityBar.activeBorder')}">
			<span class="badge" style="background:${c('activityBarBadge.background')};color:${c('activityBarBadge.foreground')}">3</span>
		</div>
		<div class="side" style="background:${c('sideBar.background')};color:${c('sideBar.foreground')}">
			<div class="hdr" style="color:${c('sideBarSectionHeader.foreground')}">EXPLORER</div>
			<div style="background:${c('list.activeSelectionBackground')};color:${c('list.activeSelectionForeground')}">greeter.ts</div>
			<div style="color:${c('gitDecoration.modifiedResourceForeground')}">config.ts&nbsp;M</div>
			<div style="color:${c('gitDecoration.untrackedResourceForeground')}">notes.md&nbsp;U</div>
			<div style="color:${c('gitDecoration.deletedResourceForeground')}">old.ts&nbsp;D</div>
			<div style="color:${c('gitDecoration.ignoredResourceForeground')}">dist</div>
			<button style="background:${c('button.background')};color:${c('button.foreground')}">Commit</button>
			<button style="background:${c('button.secondaryBackground')};color:${c('button.secondaryForeground')}">Cancel</button>
			<div style="color:${c('textLink.foreground')};text-decoration:underline">A text link</div>
		</div>
		<div class="main">
			<div class="tabs" style="background:${c('editorGroupHeader.tabsBackground')}">
				<span style="background:${c('tab.activeBackground')};color:${c('tab.activeForeground')};border-top:2px solid ${c('tab.activeBorderTop')}">greeter.ts</span>
				<span style="background:${c('tab.inactiveBackground')};color:${c('tab.inactiveForeground')}">config.ts</span>
			</div>
			<div class="editor" style="background:${c('editor.background')};color:${c('editor.foreground')}">
				${lines}
				<div class="line"><span class="ln"></span><span style="background:${c('editor.selectionBackground')}">selected text</span> <span style="background:${c('editor.findMatchBackground')}">find match</span> <span style="color:${c('editorError.foreground')};text-decoration:wavy underline">error</span> <span style="color:${c('editorWarning.foreground')};text-decoration:wavy underline">warning</span> <span style="color:${c('editorInfo.foreground')};text-decoration:wavy underline">info</span></div>
			</div>
			<div class="term" style="background:${c('terminal.background')};color:${c('terminal.foreground')};border-top:1px solid ${c('panel.border')}">${swatches}</div>
		</div>
	</div>
	<div class="status" style="background:${c('statusBar.background')};color:${c('statusBar.foreground')}"><span style="background:${c('statusBarItem.remoteBackground')};color:${c('statusBarItem.remoteForeground')}">&nbsp;remote&nbsp;</span> main <span style="color:${c('statusBarItem.errorForeground')}">⊗ 1</span> <span style="color:${c('statusBarItem.warningForeground')}">⚠ 2</span></div>
</section>`;
}

const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Erdfox preview</title><style>
body { margin: 0; padding: 16px; background: #111; font: 12px 'Segoe UI', sans-serif; }
.row { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 32px; }
.win { width: 400px; border-radius: 6px; overflow: hidden; }
.title { padding: 6px; text-align: center; }
.body { display: flex; height: 400px; }
.activity { width: 34px; position: relative; } .badge { position: absolute; top: 10px; left: 14px; border-radius: 8px; padding: 0 5px; font-size: 10px; }
.side { width: 84px; padding: 6px; display: flex; flex-direction: column; gap: 4px; } .hdr { font-weight: bold; font-size: 11px; }
.side button { border: 0; padding: 4px; border-radius: 2px; }
.main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.tabs { display: flex; } .tabs span { padding: 6px 10px; }
.editor { flex: 1; font: 12px Consolas, monospace; padding: 4px 0; overflow: hidden; }
.line { line-height: 18px; white-space: pre; } .ln { display: inline-block; width: 20px; text-align: right; margin-right: 8px; }
.term { padding: 6px; line-height: 0; } .sw { display: inline-block; width: 24px; height: 14px; margin: 1px; }
.status { padding: 3px 6px; display: flex; gap: 10px; }
</style></head><body>
${rows.map(row => `<div class="row">\n${row.map(renderTheme).join('\n')}\n</div>`).join('\n')}
</body></html>`;

mkdirSync(new URL('out/', root), { recursive: true });
writeFileSync(new URL('out/preview.html', root), html);
console.log(`Wrote out/preview.html (${themes.map(t => t.name).join(', ')})`);
