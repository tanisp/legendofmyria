# Local Mods

In Legend of Myria, sign in to a Dev account, open **Mods**, and choose this folder. Enable the mods you want to use. The browser can remember the folder and enabled mods when its folder permissions allow. You can also reload the folder from the Mods menu after changing files.

Each immediate subfolder is a mod. Give it a stable folder name and a `mod.json` containing a display name and the filename of a square image in that folder. See `asset-text-replacer/mod.json` for an example.

Put replacement images under `art/` or `assets/` inside the mod, matching the path in the game's image URL after `/lom/game/`. For example:

- `art/logo.png` replaces the title logo.
- `art/boards/map.png` replaces the map board.
- `assets/token/keen.png` replaces the image served at `/assets/token/keen`.
- `assets/face/123.webp` replaces the image served at `/assets/face/123`.

Use PNG, JPEG, WebP, GIF, AVIF, SVG, or ICO files. For extensionless game URLs under `assets/`, keep the file's actual image extension in the mod. If multiple enabled mods replace the same image or text, the folder listed last wins.

Add an optional `text.json` to the mod folder with exact displayed text as keys and its replacement as values. Example:

```json
{
  "Start Adventure": "Begin Journey",
  "The Video Game": "Dev Preview"
}
```

Text replacements affect on-screen text, labels, and titles. For lettering printed into a card or board image, replace the image. Local mod files are kept on your device.
