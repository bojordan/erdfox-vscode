# Erdfox

*Nordfox, but with earthen tones.*

Erdfox is a family of low-contrast dark themes for VS Code. It keeps the exact contrast of [Nordfox](https://github.com/EdenEast/nightfox.nvim) and shifts its cool Nord blues to earth tones. "Erd" is German for *earth*, just as "Nord" is German for *north*.

![Erdfox Sage](images/screenshots/erdfox-sage.png)

## Install

Search for **Erdfox** in the Extensions view, or run `ext install bojordan.erdfox` from Quick Open (`Ctrl+P`). Then pick a theme with **Preferences: Color Theme** (`Ctrl+K Ctrl+T`).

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

## How the themes are made

The themes are generated from Nordfox by [build/generate.mjs](build/generate.mjs). Every color is converted to [OKLCH](https://oklch.com), a perceptual color space, and keeps its exact lightness. That is what preserves Nordfox's contrast. Only hue and chroma change:

- **Neutrals** (backgrounds, borders, text, comments) rotate to the variant's hue. Their chroma is scaled so Nordfox's mid-tone neutral matches the Windows accent color's saturation.
- **The UI accent** (buttons, badges, active borders, links) becomes the variant's hue.
- **Syntax and status colors** keep their hue so errors stay red and added lines stay green. They are muted slightly, and Nordfox's blues are pulled partway toward the earth tone.
- **Muted variants** then scale down the chroma of every color, so they keep the same contrast with less color. A variant can also pull its hue back toward Nordfox's blue-gray (`nordPull`) for a colder look.

The knobs live in the `tuning` object at the top of the generator, and new variants are one line in its `variants` list.

## Development

Requires Node.js 18 or later. There are no dependencies to install.

```sh
npm run build     # regenerate themes/*.json from src/nordfox-color-theme.json
npm run preview   # write out/preview.html comparing Nordfox and every variant
npm run icon      # redraw images/icon.png from the generated Sage theme
npm run screenshots  # capture images/screenshots/*.png in a real VS Code window (Windows)
npm run package   # build a .vsix with @vscode/vsce
```

Press **F5** in VS Code to open an Extension Development Host with the themes loaded, then pick one with **Preferences: Color Theme**. Edit and rebuild; the host picks up theme file changes automatically.

Don't edit `themes/*.json` by hand; they are overwritten by `npm run build`. Change the generator instead.

## Releasing

Publishing to the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=bojordan.erdfox) is automated by [.github/workflows/publish.yml](.github/workflows/publish.yml):

1. Add a section for the new version to [CHANGELOG.md](CHANGELOG.md) and push it.
2. Create a GitHub release tagged `vX.Y.Z`, for example `gh release create v0.1.0 --generate-notes`.
3. The workflow sets `package.json` to the tag's version, checks that `themes/` matches the generator, packages and publishes the extension, and attaches the `.vsix` to the release.

The workflow needs a `VSCE_PAT` repository secret: an Azure DevOps personal access token with the **Marketplace (Manage)** scope for the `bojordan` publisher.

## Credits

- [nightfox.nvim](https://github.com/EdenEast/nightfox.nvim) by EdenEast, the source of the Nordfox design (MIT).
- [Nightfox Themes for VSCode](https://github.com/malhar212/nightfox.vscode) by malhar212, the VS Code port that `src/nordfox-color-theme.json` comes from (MIT).
- [Nord](https://www.nordtheme.com) by Sven Greb, the palette Nordfox is built on (MIT).

Erdfox is not affiliated with or endorsed by these projects.
