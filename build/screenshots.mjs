// @ts-check
/**
 * Captures README screenshots of every Erdfox theme in a real VS Code window.
 *
 * Launches VS Code with a throwaway profile whose only extension is this repo, opens a small
 * sample project, then switches `workbench.colorTheme` for each theme in package.json and
 * captures images/screenshots/<theme>.png over the Chrome DevTools Protocol.
 *
 * Usage: npm run screenshots (Windows or macOS)
 * Set VSCODE_PATH to use a VS Code executable other than the default install.
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const readJson = (/** @type {string} */ path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const pkg = readJson('package.json');
const isMac = process.platform === 'darwin';
const codePath = process.env.VSCODE_PATH ?? (isMac
	? '/Applications/Visual Studio Code.app/Contents/MacOS/Code'
	: join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Microsoft VS Code', 'Code.exe'));
// CDP modifier bits. Shortcuts that use Ctrl on Windows use Cmd on macOS, except the few
// that macOS VS Code also binds to Ctrl (toggle terminal, go to line).
const ctrl = 2;
const primary = isMac ? 4 : ctrl;
const port = 9333;
const windowSize = { width: 1280, height: 800 };

const work = join(tmpdir(), 'erdfox-screenshots');
const userData = join(work, 'user-data');
const extensions = join(work, 'extensions');
const project = join(work, 'trail-planner');
const outDir = join(root, 'images', 'screenshots');

const sleep = (/** @type {number} */ ms) => new Promise(resolve => setTimeout(resolve, ms));

// #region Sample project

const files = {
	'src/types.ts': `export type Elevation = number;

export interface Waypoint {
	readonly label: string;
	readonly distanceKm: number;
	readonly elevation: Elevation;
}
`,
	'src/trailPlanner.ts': `import type { Elevation, Waypoint } from './types';

/** Terrain the trail passes through, used to estimate pace. */
export enum Terrain {
	Desert = 'desert',
	Sagebrush = 'sagebrush',
	Forest = 'forest',
}

const PACE_KM_PER_HOUR: Record<Terrain, number> = {
	[Terrain.Desert]: 3.5,
	[Terrain.Sagebrush]: 4.2,
	[Terrain.Forest]: 3.8,
};

export interface Trail {
	readonly name: string;
	readonly terrain: Terrain;
	waypoints: Waypoint[];
}

export class TrailPlanner {
	private readonly trails = new Map<string, Trail>();

	constructor(private readonly startElevation: Elevation = 1200) { }

	async load(url: string): Promise<number> {
		const response = await fetch(url);
		for (const trail of (await response.json()) as Trail[]) {
			this.trails.set(trail.name.toLowerCase(), trail);
		}
		return this.trails.size;
	}

	estimateHours(name: string): number {
		const trail = this.trails.get(name.toLowerCase());
		if (!trail) {
			throw new Error(\`Unknown trail: \${name}\`);
		}
		// Add an hour for every 600 m of climbing.
		const distance = trail.waypoints.reduce((sum, point) => sum + point.distanceKm, 0);
		const summit = trail.waypoints.at(-1)?.elevation ?? this.startElevation;
		const climb = Math.max(0, summit - this.startElevation);
		return distance / PACE_KM_PER_HOUR[trail.terrain] + climb / 600;
	}
}
`,
	'package.json': `{
	"name": "trail-planner",
	"version": "1.0.0",
	"type": "module"
}
`,
	'tsconfig.json': `{
	"compilerOptions": {
		"target": "ES2022",
		"lib": ["ES2022", "DOM"],
		"module": "ESNext",
		"moduleResolution": "Bundler",
		"strict": true
	}
}
`,
	'README.md': '# Trail Planner\n\nEstimates hiking time from distance, terrain and climbing.\n',
};

function git(/** @type {string[]} */ ...args) {
	execFileSync('git', ['-c', 'user.name=Erdfox', '-c', 'user.email=erdfox@example.com', ...args], { cwd: project, stdio: 'ignore' });
}

function write(/** @type {string} */ path, /** @type {string} */ content) {
	mkdirSync(join(project, path, '..'), { recursive: true });
	writeFileSync(join(project, path), content);
}

function createProject() {
	mkdirSync(project, { recursive: true });
	git('init', '-q', '-b', 'main');
	write('README.md', files['README.md']);
	write('package.json', files['package.json']);
	write('tsconfig.json', files['tsconfig.json']);
	git('add', '-A');
	git('commit', '-q', '-m', 'Initial project');
	write('src/types.ts', files['src/types.ts']);
	git('add', '-A');
	git('commit', '-q', '-m', 'Add waypoint types');
	write('src/trailPlanner.ts', files['src/trailPlanner.ts']);
	git('add', '-A');
	git('commit', '-q', '-m', 'Estimate hiking time per terrain');
	// Uncommitted changes so the explorer shows modified and untracked decorations.
	write('src/types.ts', files['src/types.ts'].replace('readonly elevation: Elevation;', 'readonly elevation: Elevation;\n\treadonly note?: string;'));
	write('notes.md', '- Check water sources on the desert loop\n');
}

// #endregion

// #region Chrome DevTools Protocol

/** @param {string} url */
async function connect(url) {
	const socket = new WebSocket(url);
	await new Promise((resolve, reject) => {
		socket.addEventListener('open', resolve, { once: true });
		socket.addEventListener('error', reject, { once: true });
	});
	let nextId = 1;
	/** @type {Map<number, { resolve: (value: any) => void; reject: (error: Error) => void }>} */
	const pending = new Map();
	socket.addEventListener('message', event => {
		const message = JSON.parse(String(event.data));
		const request = pending.get(message.id);
		if (request) {
			pending.delete(message.id);
			if (message.error) {
				request.reject(new Error(message.error.message));
			} else {
				request.resolve(message.result);
			}
		}
	});
	socket.addEventListener('close', () => {
		for (const request of pending.values()) {
			request.reject(new Error('DevTools connection closed.'));
		}
		pending.clear();
	});
	return {
		/** @returns {Promise<any>} */
		send(/** @type {string} */ method, /** @type {object} */ params = {}) {
			const id = nextId++;
			socket.send(JSON.stringify({ id, method, params }));
			return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
		},
		close: () => socket.close(),
	};
}

async function findWorkbench() {
	for (let attempt = 0; attempt < 120; attempt++) {
		try {
			const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
			const page = targets.find((/** @type {any} */ t) => t.type === 'page' && t.url.includes('workbench'));
			if (page) {
				return page.webSocketDebuggerUrl;
			}
		} catch {
			// VS Code is still starting.
		}
		await sleep(500);
	}
	throw new Error('Timed out waiting for the VS Code workbench.');
}

// #endregion

/**
 * Seeds the profile's saved window state so VS Code opens the first window at `windowSize`.
 * Resizing the page's viewport instead distorts the workbench.
 */
function writeWindowState() {
	const state = JSON.stringify({
		windowsState: {
			lastActiveWindow: {
				folder: pathToFileURL(project).href,
				uiState: { mode: 1, x: 80, y: 60, ...windowSize },
			},
			openedWindows: [],
		},
	});
	mkdirSync(join(userData, 'User', 'globalStorage'), { recursive: true });
	writeFileSync(join(userData, 'User', 'globalStorage', 'storage.json'), state);
}

/** @param {string} theme */
function writeSettings(theme) {
	mkdirSync(join(userData, 'User'), { recursive: true });
	writeFileSync(join(userData, 'User', 'settings.json'), JSON.stringify({
		'workbench.colorTheme': theme,
		'workbench.startupEditor': 'none',
		'workbench.tips.enabled': false,
		'workbench.enableExperiments': false,
		'workbench.secondarySideBar.defaultVisibility': 'hidden',
		'workbench.layoutControl.enabled': false,
		'chat.disableAIFeatures': true,
		'security.workspace.trust.enabled': false,
		'telemetry.telemetryLevel': 'off',
		'update.mode': 'none',
		'extensions.autoCheckUpdates': false,
		'extensions.autoUpdate': false,
		'extensions.ignoreRecommendations': true,
		'git.openRepositoryInParentFolders': 'never',
		'editor.fontFamily': '\'Cascadia Code\', Consolas, Menlo, monospace',
		'editor.fontSize': 14,
		'editor.lineHeight': 21,
		'editor.stickyScroll.enabled': false,
		'terminal.integrated.fontFamily': '\'Cascadia Mono\', Consolas, Menlo, monospace',
		'terminal.integrated.fontSize': 13,
		'terminal.integrated.defaultProfile.windows': 'Command Prompt',
		'terminal.integrated.env.windows': { PROMPT: 'trail-planner $G ' },
		'terminal.integrated.enablePersistentSessions': false,
		// macOS: a zsh that skips the user's startup files, with the same plain prompt.
		...(isMac ? {
			'terminal.integrated.profiles.osx': { plain: { path: '/bin/zsh', args: ['-f'] } },
			'terminal.integrated.defaultProfile.osx': 'plain',
			'terminal.integrated.env.osx': { PROMPT: 'trail-planner > ' },
			'terminal.integrated.shellIntegration.enabled': false,
		} : {}),
	}, null, '\t'));
}

async function main() {
	if (!existsSync(codePath)) {
		throw new Error(`VS Code not found at ${codePath}. Set VSCODE_PATH.`);
	}
	/** @type {{ label: string; path: string }[]} */
	const themes = pkg.contributes.themes;

	rmSync(work, { recursive: true, force: true });
	mkdirSync(extensions, { recursive: true });
	symlinkSync(root, join(extensions, `${pkg.publisher}.${pkg.name}-${pkg.version}`), 'junction');
	createProject();
	writeWindowState();
	writeSettings(themes[0].label);

	// Strip variables inherited from a parent VS Code so the executable starts a normal, separate instance.
	const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(ELECTRON_|VSCODE_)/.test(key)));
	const code = spawn(codePath, [
		`--user-data-dir=${userData}`,
		`--extensions-dir=${extensions}`,
		`--remote-debugging-port=${port}`,
		// Match the 1.25x scaling of the Windows captures, whatever the display's own scaling.
		...(isMac ? ['--force-device-scale-factor=1.25'] : []),
		'--disable-workspace-trust',
		'--skip-release-notes',
		'--new-window',
		project,
		join(project, 'src', 'types.ts'),
		join(project, 'src', 'trailPlanner.ts'),
	], { env, stdio: 'ignore' });
	code.on('exit', exitCode => console.log(`VS Code exited (${exitCode}).`));

	const cdp = await connect(await findWorkbench());
	console.log('Connected to VS Code; waiting for the editor...');
	try {
		const evaluate = async (/** @type {string} */ expression) => (await cdp.send('Runtime.evaluate', { expression, returnByValue: true })).result.value;
		const key = (/** @type {string} */ k, /** @type {string} */ codeName, /** @type {number} */ vk, modifiers = 0) => Promise.all(['rawKeyDown', 'keyUp'].map(type =>
			cdp.send('Input.dispatchKeyEvent', { type, key: k, code: codeName, windowsVirtualKeyCode: vk, modifiers })));

		const waitFor = async (/** @type {string} */ description, /** @type {string} */ expression) => {
			for (let attempt = 0; attempt < 120; attempt++) {
				if (await evaluate(expression)) {
					return;
				}
				await sleep(500);
			}
			throw new Error(`Timed out waiting for ${description}.`);
		};

		await waitFor('an editor', `!!document.querySelector('.part.editor .monaco-editor .view-lines')`);
		await sleep(2000);
		console.log(`Workbench ready at ${await evaluate('`${innerWidth}x${innerHeight} @${devicePixelRatio}x`')}.`);

		// Make trailPlanner.ts the active editor; command-line file order doesn't reliably decide that.
		await key('p', 'KeyP', 80, primary);
		await sleep(1000);
		await cdp.send('Input.insertText', { text: 'trailPlanner.ts' });
		await sleep(1500);
		await key('Enter', 'Enter', 13);
		await waitFor('trailPlanner.ts', `!!document.querySelector('.part.editor .monaco-editor .view-lines')?.textContent.includes('TrailPlanner')`);

		// Open the terminal, clear the shell's banner, and print some colored git output.
		await key('`', 'Backquote', 192, ctrl);
		await sleep(3000);
		await cdp.send('Input.insertText', { text: isMac ? 'clear' : 'cls' });
		await key('Enter', 'Enter', 13);
		await sleep(1000);
		await cdp.send('Input.insertText', { text: `git --no-pager log --oneline --graph --decorate --color=always ${isMac ? ';' : '&'} git -c color.status=always status -s` });
		await key('Enter', 'Enter', 13);
		await sleep(2000);

		// Focus the editor, scroll so the TrailPlanner class fills it, then move the cursor down
		// to the climbing comment (line 40) without scrolling.
		await key('1', 'Digit1', 49, primary);
		await key('g', 'KeyG', 71, ctrl);
		await sleep(500);
		await cdp.send('Input.insertText', { text: '34' });
		await key('Enter', 'Enter', 13);
		await sleep(500);
		for (let i = 0; i < 6; i++) {
			await key('ArrowDown', 'ArrowDown', 40);
		}
		await key('Escape', 'Escape', 27);
		await sleep(6000);

		mkdirSync(outDir, { recursive: true });
		for (const theme of themes) {
			writeSettings(theme.label);
			const expected = readJson(theme.path).colors['editor.background'];
			let applied = false;
			for (let attempt = 0; attempt < 40 && !applied; attempt++) {
				const actual = await evaluate(`getComputedStyle(document.querySelector('.monaco-workbench')).getPropertyValue('--vscode-editor-background').trim()`);
				applied = actual?.toLowerCase() === expected.toLowerCase();
				if (!applied) {
					await sleep(250);
				}
			}
			if (!applied) {
				throw new Error(`${theme.label} was not applied.`);
			}
			await sleep(1500);
			const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
			const file = theme.path.replace(/^.*\//, '').replace('-color-theme.json', '.png');
			writeFileSync(join(outDir, file), Buffer.from(data, 'base64'));
			console.log(`${theme.label}: images/screenshots/${file}`);
		}
	} finally {
		cdp.close();
		code.kill();
	}
}

await main();
