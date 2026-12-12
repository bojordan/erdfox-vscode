# Contributing to Erdfox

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
