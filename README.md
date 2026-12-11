# Erdfox

*Nordfox, but with earthen tones.*

Erdfox is a family of low-contrast dark themes for VS Code. It keeps the exact contrast of [Nordfox](https://github.com/EdenEast/nightfox.nvim) and shifts its cool Nord blues to earth tones. "Erd" is German for *earth*, just as "Nord" is German for *north*.

| Theme | Based on | Character |
| --- | --- | --- |
| **Erdfox Sage** | Windows accent color *Sage* (`#525e54`) | Gray-green surfaces with a sage UI accent |
| **Erdfox Sage Muted** | Erdfox Sage at half saturation | Nearly gray surfaces with a hint of green; softer syntax colors |
| **Erdfox Desert** | Windows accent color *Camouflage Desert* (`#7e735f`) | Warm taupe surfaces with a tan UI accent |
| **Erdfox Desert Muted** | Erdfox Desert at half saturation | Nearly gray surfaces with a hint of warmth; softer syntax colors |

## How the themes are made

The themes are generated from Nordfox by [build/generate.mjs](build/generate.mjs). Every color is converted to [OKLCH](https://oklch.com), a perceptual color space, and keeps its exact lightness. That is what preserves Nordfox's contrast. Only hue and chroma change:

- **Neutrals** (backgrounds, borders, text, comments) rotate to the variant's hue. Their chroma is scaled so Nordfox's mid-tone neutral matches the Windows accent color's saturation.
- **The UI accent** (buttons, badges, active borders, links) becomes the variant's hue.
- **Syntax and status colors** keep their hue so errors stay red and added lines stay green. They are muted slightly, and Nordfox's blues are pulled partway toward the earth tone.
- **Muted variants** then halve the chroma of every color, so they keep the same contrast with less color.

The knobs live in the `tuning` object at the top of the generator, and new variants are one line in its `variants` list.

## Development

Requires Node.js 18 or later. There are no dependencies to install.

```sh
npm run build     # regenerate themes/*.json from src/nordfox-color-theme.json
npm run preview   # write out/preview.html comparing Nordfox and every variant
npm run package   # build a .vsix with @vscode/vsce
```

Press **F5** in VS Code to open an Extension Development Host with the themes loaded, then pick one with **Preferences: Color Theme**. Edit and rebuild; the host picks up theme file changes automatically.

Don't edit `themes/*.json` by hand; they are overwritten by `npm run build`. Change the generator instead.

## Credits

- [nightfox.nvim](https://github.com/EdenEast/nightfox.nvim) by EdenEast, the source of the Nordfox design (MIT).
- [Nightfox Themes for VSCode](https://github.com/malhar212/nightfox.vscode) by malhar212, the VS Code port that `src/nordfox-color-theme.json` comes from (MIT).
- [Nord](https://www.nordtheme.com) by Sven Greb, the palette Nordfox is built on (MIT).

Erdfox is not affiliated with or endorsed by these projects.
