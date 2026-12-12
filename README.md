# [Erdfox](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox)

*Nordfox, but with earthen tones.*

[![Get it on the VS Code Marketplace](https://img.shields.io/badge/VS%20Code-Marketplace-525e54?logo=visualstudiocode)](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox) [![Preview in vscode.dev](https://img.shields.io/badge/preview%20in-vscode.dev-7e735f)](https://vscode.dev/theme/bojordan.erdfox) [![Version](https://vsmarketplacebadges.dev/version-short/bojordan.erdfox.svg)](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox) [![Installs](https://vsmarketplacebadges.dev/installs-short/bojordan.erdfox.svg)](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Erdfox is a family of low-contrast dark themes for VS Code. It keeps the exact contrast of [Nordfox](https://github.com/EdenEast/nightfox.nvim) and shifts its cool Nord blues to earth tones. "Erd" is German for *earth*, just as "Nord" is German for *north*.

![Erdfox Sage](images/screenshots/erdfox-sage.png)

## Install

- **[Install from the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox)**, or
- search for **Erdfox** in the Extensions view (`Ctrl+Shift+X`), or
- run `code --install-extension bojordan.erdfox`.

Then pick a theme with **Preferences: Color Theme** (`Ctrl+K Ctrl+T`).

## Themes

Two earth tones, each in three strengths. **Cool** and **Muted** shift the tone back toward Nordfox and lower its saturation; contrast is identical across all six.

| Sage | Desert |
| --- | --- |
| **Erdfox Sage**<br>![Erdfox Sage](images/screenshots/erdfox-sage.png) | **Erdfox Desert**<br>![Erdfox Desert](images/screenshots/erdfox-desert.png) |
| **Erdfox Sage Cool**<br>![Erdfox Sage Cool](images/screenshots/erdfox-sage-cool.png) | **Erdfox Desert Cool**<br>![Erdfox Desert Cool](images/screenshots/erdfox-desert-cool.png) |
| **Erdfox Sage Muted**<br>![Erdfox Sage Muted](images/screenshots/erdfox-sage-muted.png) | **Erdfox Desert Muted**<br>![Erdfox Desert Muted](images/screenshots/erdfox-desert-muted.png) |

| Theme | Based on | Character |
| --- | --- | --- |
| **Erdfox Sage** | Windows accent color *Sage* (`#525e54`) | Gray-green surfaces with a sage UI accent |
| **Erdfox Sage Cool** | Erdfox Sage at 70% saturation, hue pulled 30% back toward Nordfox | Cool green-gray surfaces with a gray-teal UI accent |
| **Erdfox Sage Muted** | Erdfox Sage at 35% saturation, hue pulled 30% back toward Nordfox | Cool, nearly gray surfaces with a hint of sage; softer syntax colors |
| **Erdfox Desert** | Windows accent color *Camouflage Desert* (`#7e735f`) | Warm taupe surfaces with a tan UI accent |
| **Erdfox Desert Cool** | Erdfox Desert at 70% saturation, hue pulled 15% back toward Nordfox | Khaki-olive surfaces with a khaki UI accent |
| **Erdfox Desert Muted** | Erdfox Desert at 35% saturation, hue pulled 15% back toward Nordfox | Cool khaki-gray surfaces; softer syntax colors |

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

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## Contributing

Issues and pull requests are welcome on [GitHub](https://github.com/bojordan/erdfox-vscode/issues). The themes are generated from Nordfox in the [OKLCH](https://oklch.com) color space; [CONTRIBUTING.md](CONTRIBUTING.md) explains how, and covers building, previewing, and releasing.

## Credits

- [nightfox.nvim](https://github.com/EdenEast/nightfox.nvim) by EdenEast, the source of the Nordfox design (MIT).
- [Nightfox Themes for VSCode](https://github.com/malhar212/nightfox.vscode) by malhar212, the VS Code port that `src/nordfox-color-theme.json` comes from (MIT).
- [Nord](https://www.nordtheme.com) by Sven Greb, the palette Nordfox is built on (MIT).

Erdfox is not affiliated with or endorsed by these projects.

## License

[MIT](LICENSE)
