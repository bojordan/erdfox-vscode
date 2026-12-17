# Contributing to Erdfox

## How the themes are made

The themes are generated from Nordfox by [build/generate.mjs](build/generate.mjs). Every color is converted to [OKLCH](https://oklch.com), a perceptual color space, and keeps its exact lightness. That is what preserves Nordfox's contrast. Only hue and chroma change:

- **Neutrals** (backgrounds, borders, text, comments) rotate to the variant's hue. Their chroma is scaled so Nordfox's mid-tone neutral matches the Windows accent color's saturation.
- **The UI accent** (buttons, badges, active borders, links) becomes the variant's hue.
- **Syntax and status colors** keep their hue so errors stay red and added lines stay green. They are muted slightly, and Nordfox's blues are pulled partway toward the earth tone.
- **Palettes** replace that last rule for a variant that sets `palette`. Each syntax color takes the hue of its family (red, orange, yellow, green, cyan, blue or magenta, by the hue of Nordfox's color) from the palette, still keeping its lightness and muted chroma. A family the palette leaves out takes the hue between its neighbors. `accent` gives the UI accent a palette family's hue instead of the variant's. Slate uses the `susuwatari` palette, sampled from a keycap set.
- **Muted variants** then scale down the chroma of every color, so they keep the same contrast with less color. A variant can also pull its hue back toward Nordfox's blue-gray (`nordPull`) for a colder look.

The knobs live in the `tuning` object at the top of the generator, and new variants are one line in its `variants` list.

### Light themes

Light variants get the same hue treatment on a light base, chosen with a variant's `base`. Each base has Nordfox's exact structure, so Nordfox's color under the same key tells whether a color is a neutral, the UI accent or a syntax color. Neutrals and the UI accent take their chroma from Nordfox, so a light variant is as colorful as its dark sibling.

- **`mirror`** is Nordfox itself with lightness flipped, used by the Light Soft themes. Each color keeps its WCAG contrast ratio against the editor background, which becomes a light paper. Surfaces darker than the editor (side bar, title bar) stay darker than it, so text on them has less contrast than in Nordfox.
- **`dayfox`** and **`dawnfox`** are Nightfox's own light themes, vendored in `src/`. Colors keep their lightness, so the variant has that theme's contrast: crisp for Dayfox, soft for Dawnfox. The Light themes use Dayfox. No shipped theme uses Dawnfox, but it stays available as a base.

In every light variant, selections that sit on the side bar color (lists, menus, the quick pick) are set to a fixed contrast below the side bar (`lightRaisedContrast`). Nordfox's side bar is darker than its editor and its selections lighter; on a light base both end up just below the editor and would otherwise blend.

## Palettes for other apps

Alongside each theme, the build writes `palettes/erdfox-<id>.json`: the variant's colors by role rather than by VS Code key, for ports such as [Erdfox for Obsidian](https://github.com/bojordan/erdfox-obsidian). Each role is read from the generated theme, so a port shows exactly the colors VS Code does, and all color math stays in this generator. The files are committed; ports vendor a copy and record the commit they came from.

Every value is an opaque `#rrggbb` color:

| Field | Role | Nightfox |
| --- | --- | --- |
| `schema` | Format version, currently `1` | |
| `id`, `name`, `type` | Variant id, label, and `dark` or `light` | |
| `background.sunken` | Side bar, title bar and status bar | bg0 |
| `background.base` | Main surface (the editor) | bg1 |
| `background.raised` | Inputs and menus | bg2 |
| `background.overlay` | Hover and emphasized raised surfaces | bg3 |
| `border` | Borders, guides and rules | bg4 |
| `foreground.strong`, `.base`, `.muted`, `.faint` | Emphasized, body, secondary and disabled text | fg0–fg3 |
| `selection.base`, `.strong` | Selection and the stronger search-match selection | sel0, sel1 |
| `selection.onSunken` | Selected item on a sunken surface (lists) | sel0 |
| `accent.base`, `.hover`, `.foreground` | The UI accent (buttons, links), its hover, and text on it | |
| `hue.red` … `hue.pink` | Red, orange, yellow, green, cyan, blue, magenta and pink, with the syntax treatment | |
| `status.error`, `.warning`, `.info`, `.success` | Diagnostics | |
| `syntax.*` | `comment`, `keyword`, `operator`, `function`, `string`, `number`, `constant`, `type`, `property`, `parameter`, `variable`, `builtin`, `regexp` and `tag`, as VS Code highlights them | |

The UI accent is the variant's earth tone (Slate's is its powder blue), not `hue.blue`. The roles and their source keys are listed in `paletteRoles` in the generator. Each also names Nordfox's color under that key, and the build fails if Nordfox has a different color there. Adding a role is backward compatible; renaming or removing one needs a new `schema` version.

## Development

Requires Node.js 18 or later. There are no dependencies to install.

```sh
npm run build     # regenerate themes/*.json and palettes/*.json from the base themes in src/
npm run preview   # write out/preview.html comparing the base themes and every variant
npm run icon      # redraw images/icon.png from the generated Sage theme
npm run screenshots  # capture images/screenshots/*.png in a real VS Code window (Windows or macOS)
npm run package   # build a .vsix with @vscode/vsce
```

Press **F5** in VS Code to open an Extension Development Host with the themes loaded, then pick one with **Preferences: Color Theme**. Edit and rebuild; the host picks up theme file changes automatically.

Don't edit `themes/*.json` or `palettes/*.json` by hand; they are overwritten by `npm run build`. Change the generator instead.

The **Erdfox: Choose Color Theme...** command lives in [extension/extension.js](extension/extension.js), plain JavaScript with no build step that uses only the VS Code API (it is both the `main` and `browser` entry point). It builds its two levels from the theme labels in `package.json` (`Erdfox <Tone> [<Variant>]`), so a new variant appears in it automatically; give the variant a description in `variantDescriptions`, and a new tone one in `toneDescriptions`.

## Releasing

Publishing to the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox) is automated by [.github/workflows/publish.yml](.github/workflows/publish.yml):

1. Add a section for the new version to [CHANGELOG.md](CHANGELOG.md) and push it.
2. Create a GitHub release tagged `vX.Y.Z`, for example `gh release create v0.1.0 --generate-notes`.
3. The workflow sets `package.json` to the tag's version, checks that `themes/` and `palettes/` match the generator, packages and publishes the extension, and attaches the `.vsix` to the release.

The workflow needs a `VSCE_PAT` repository secret: an Azure DevOps personal access token with the **Marketplace (Manage)** scope for the `bojordan` publisher.
