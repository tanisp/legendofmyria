# Local Mods

In Legend of Myria, sign in to a Creator account, open **Mods**, and choose this folder. Enable the mods you want to use. The browser can remember the folder and enabled mods when its folder permissions allow. You can also reload the folder from the Mods menu after changing files.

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

You can also choose an individual mod folder if its `mod.json` is at the top. Use optional `replacements` in the manifest to keep your original image names and folder layout:

```json
{
  "name": "Alternate Art",
  "icon": "Hero Art/Reaver.png",
  "replacements": {
    "art/logo.png": "LOM_Title.png",
    "assets/face/123": "Card Art/face-123.png"
  }
}
```

Add a `menuBackgrounds` array of relative image paths to rotate custom main-menu backgrounds in that order while the mod is enabled. For example, `"menuBackgrounds": ["Main Menu Background Art/Reaver_Action.png"]` displays a single background.

For each hero, `assets/hero/<id>` replaces the base hero image. Use `assets/hero-wide/<id>` for desktop backgrounds and the hero selection tiles, and `assets/hero-portrait/<id>` for mobile backgrounds. Unspecified variants use the base hero image. To use a separate slideshow on mobile, add a `menuBackgroundsMobile` array alongside `menuBackgrounds`.

### Enemy art variants

Place numbered packs such as `EnemyArtVariant01` and `EnemyArtVariant02` inside your main mod to enable them together. Packs beside your main mod can still be enabled separately in Mods. Each pack uses the usual enemy card and tray routes in `replacements`. Give a card and its tray the same pack number.

You can also add numbered files beside a mapped enemy image in one mod. For example, if the mapped card is `Grunt.png`, the loader finds `Grunt1.png` and `Grunt2.webp`. Use the same numbers for the corresponding tray files. For numeric base filenames, a separator keeps the name clear, as in `face-296-1.png`.

The game chooses from the main image and available alternates at spawn. It uses each eligible image once before reusing it, and avoids an image already on the board when another is available. Choices are stored locally for the run.
