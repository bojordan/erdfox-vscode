# [Erdfox](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox)

*Nordfox, but with earthen tones.*

[![Get it on the VS Code Marketplace](https://img.shields.io/badge/VS%20Code-Marketplace-525e54?logo=visualstudiocode)](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox) [![Preview in vscode.dev](https://img.shields.io/badge/preview%20in-vscode.dev-7e735f)](https://vscode.dev/theme/bojordan.erdfox) [![Version](https://vsmarketplacebadges.dev/version-short/bojordan.erdfox.svg)](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox) [![Installs](https://vsmarketplacebadges.dev/installs-short/bojordan.erdfox.svg)](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Erdfox is a family of muted, earthy dark and light themes for VS Code. The dark themes take [Nordfox](https://github.com/EdenEast/nightfox.nvim), keep its exact lightness, and shift its cool Nord blues to earth tones. The light themes bring the same earth tones to light backgrounds. "Erd" is German for *earth*, just as "Nord" is German for *north*.

![Erdfox Sage](images/screenshots/erdfox-sage.png)

> **A note on the lineup:** I've trimmed the themes to the ones I prefer and will focus on refining them. If you miss one that was removed, please [speak up](https://github.com/bojordan/erdfox-vscode/issues).

## Install

- **[Install from the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox)**, or
- search for **Erdfox** in the Extensions view (`Ctrl+Shift+X`), or
- run `code --install-extension bojordan.erdfox`.

Then pick a theme with **Preferences: Color Theme** (`Ctrl+K Ctrl+T`), or run **Erdfox: Choose Color Theme...** from the Command Palette to pick an earth tone first and then one of its dark and light variants. Both preview the highlighted theme as you move through the list.

Erdfox also supports VS Code's Agents window, including the two-step theme picker. No `extensions.supportAgentsWindow` override is needed.

## Dark themes

Sage and Desert each come in two strengths. **Muted** shifts the tone back toward Nordfox and lowers its saturation. **Lichen** and **Limestone** are grayer takes on Sage and Desert that match the light themes of the same name. **Slate** is a cool charcoal with its own muted syntax palette. Contrast is identical across all seven.

| Sage | Desert |
| --- | --- |
| **Erdfox Sage**<br>![Erdfox Sage](images/screenshots/erdfox-sage.png) | **Erdfox Desert**<br>![Erdfox Desert](images/screenshots/erdfox-desert.png) |
| **Erdfox Sage Muted**<br>![Erdfox Sage Muted](images/screenshots/erdfox-sage-muted.png) | **Erdfox Desert Muted**<br>![Erdfox Desert Muted](images/screenshots/erdfox-desert-muted.png) |
| **Erdfox Lichen**<br>![Erdfox Lichen](images/screenshots/erdfox-lichen.png) | **Erdfox Limestone**<br>![Erdfox Limestone](images/screenshots/erdfox-limestone.png) |
| **Erdfox Slate**<br>![Erdfox Slate](images/screenshots/erdfox-slate.png) | |

| Theme | Based on | Character |
| --- | --- | --- |
| **Erdfox Sage** | Windows accent color *Sage* (`#525e54`) | Gray-green surfaces with a sage UI accent |
| **Erdfox Sage Muted** | Erdfox Sage at 35% saturation, hue pulled 30% back toward Nordfox | Cool, nearly gray surfaces with a hint of sage; softer syntax colors |
| **Erdfox Desert** | Windows accent color *Camouflage Desert* (`#7e735f`) | Warm taupe surfaces with a tan UI accent |
| **Erdfox Desert Muted** | Erdfox Desert at 35% saturation, hue pulled 15% back toward Nordfox | Cool khaki-gray surfaces; softer syntax colors |
| **Erdfox Lichen** | Erdfox Sage with surfaces and text at 60% saturation, hue pushed 15% away from Nordfox | Warm gray-green surfaces with an olive-green UI accent; full-strength syntax colors |
| **Erdfox Limestone** | Erdfox Desert with surfaces and text at 60% saturation, hue pulled 10% back toward Nordfox | Gray-khaki surfaces with a khaki UI accent; full-strength syntax colors |
| **Erdfox Slate** | The gray alphas of the Drop + Matt3o MT3 Susuwatari keycaps (`#898d96`), with syntax hues from their legends | Cool charcoal surfaces with a powder-blue UI accent; rose, sage, cream and powder-blue syntax colors |

## Light themes

Five earth tones, each in two styles:

| Style | Built from | Character |
| --- | --- | --- |
| **Light** | [Dayfox](https://github.com/EdenEast/nightfox.nvim), Nightfox's crisp light theme | Darker text and brighter syntax, for bright rooms and glossy screens |
| **Light Soft** | Nordfox with its lightness flipped | Toned paper with dark olive, brown and teal syntax. Text and syntax keep the dark themes' contrast against the editor background. |

| | Light | Light Soft |
| --- | --- | --- |
| **Sage** | ![Erdfox Sage Light](images/screenshots/erdfox-sage-light.png) | ![Erdfox Sage Light Soft](images/screenshots/erdfox-sage-light-soft.png) |
| **Desert** | ![Erdfox Desert Light](images/screenshots/erdfox-desert-light.png) | ![Erdfox Desert Light Soft](images/screenshots/erdfox-desert-light-soft.png) |
| **Lichen** | ![Erdfox Lichen Light](images/screenshots/erdfox-lichen-light.png) | ![Erdfox Lichen Light Soft](images/screenshots/erdfox-lichen-light-soft.png) |
| **Limestone** | ![Erdfox Limestone Light](images/screenshots/erdfox-limestone-light.png) | ![Erdfox Limestone Light Soft](images/screenshots/erdfox-limestone-light-soft.png) |
| **Slate** | ![Erdfox Slate Light](images/screenshots/erdfox-slate-light.png) | ![Erdfox Slate Light Soft](images/screenshots/erdfox-slate-light-soft.png) |

| Tone | Themes | Character |
| --- | --- | --- |
| **Sage** | Erdfox Sage Light, Light Soft | Pale gray-green paper with a sage UI accent |
| **Desert** | Erdfox Desert Light, Light Soft | Warm parchment paper with a tan UI accent |
| **Lichen** | Erdfox Lichen Light, Light Soft | Sage with grayer surfaces and a slightly warmer hue; olive-green UI accent |
| **Limestone** | Erdfox Limestone Light, Light Soft | Desert with grayer surfaces and a slightly cooler hue; khaki UI accent |
| **Slate** | Erdfox Slate Light, Light Soft | Cool gray paper with a deep teal UI accent and Slate's syntax palette |

## Customizing

Override any [theme color](https://code.visualstudio.com/api/references/theme-color) for one Erdfox variant with `workbench.colorCustomizations` in your `settings.json`:

```jsonc
"workbench.colorCustomizations": {
  "[Erdfox Sage]": {
    "editor.background": "#262b27",
    "statusBar.background": "#3b443d"
  }
}
```

Syntax colors work the same way with `editor.tokenColorCustomizations`. Run **Developer: Inspect Editor Tokens and Scopes** to find the scope under the cursor:

```jsonc
"editor.tokenColorCustomizations": {
  "[Erdfox Desert]": {
    "comments": { "fontStyle": "italic" },
    "textMateRules": [
      { "scope": "keyword.control", "settings": { "fontStyle": "italic" } }
    ]
  }
}
```

## Other apps

Each variant's colors are also written by role to `palettes/erdfox-<id>.json` for ports to other apps, such as [Erdfox for Obsidian](https://github.com/bojordan/erdfox-obsidian). [CONTRIBUTING.md](CONTRIBUTING.md#palettes-for-other-apps) describes the format.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## Contributing

Issues and pull requests are welcome on [GitHub](https://github.com/bojordan/erdfox-vscode/issues). The themes are generated from Nordfox in the [OKLCH](https://oklch.com) color space; [CONTRIBUTING.md](CONTRIBUTING.md) explains how, and covers building, previewing, and releasing.

## Credits

- [nightfox.nvim](https://github.com/EdenEast/nightfox.nvim) by EdenEast, the source of the Nordfox, Dawnfox and Dayfox designs (MIT).
- [Nightfox Themes for VSCode](https://github.com/malhar212/nightfox.vscode) by malhar212, the VS Code port that the base themes in `src/` come from (MIT).
- [Nord](https://www.nordtheme.com) by Sven Greb, the palette Nordfox is built on (MIT).

Erdfox is not affiliated with or endorsed by these projects.

## License

[MIT](LICENSE)
