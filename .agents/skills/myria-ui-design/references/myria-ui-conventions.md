# Myria UI conventions

Apply the relevant section only. These are reusable decisions from earlier fixes, not instructions to expand a new task.

## Mobile combat and cards

- A selected/eligible hand card's glow frames the visible card on **all four edges**, with matching corners. Anchor to the card art/render box rather than the full hand slot. A zoom value seen in a screenshot is not a cause. Verify the reported state at default zoom; if the treatment shares zoom or scroll transforms, compare a second supported zoom and a scrolled hand. Preserve the desktop treatment.
- Match card preview sizes across related mobile subviews; a group with fewer items should not inflate its cards just because there is spare grid space. The Energy/In-Play separator belongs between those groups; when one is empty, hide the divider and give the remaining group the row. A request for more space does not change which cards belong in a pile. Check empty, sparse, and crowded examples.
- For combat feedback, verify the effect the player sees and the event order. Treat time between hits, animation playback speed, and effect timing as separate controls. Keep the requested timing local to its cue. A layout or animation patch must not change when the engine applies effects or advances phases, unless that behavior change is requested. Use the real visible copy of an enemy when the animation temporarily uses a cloned element.

## Run recaps and stats

- Put a new metric beside the related metric the player already knows. For example, keep **Enemy Damage Mitigated** and **Location Damage Mitigated** separate and next to **Enemy Damage to Locations**. Visually group versions or upgrades of the same card when helpful, without double counting or merging distinct metrics.
- Use headings and labels that say what is measured; do not substitute a nearby metric (e.g. starting/ending HP is not healing). Keep the run overview scannable, then let the player open combat or card-level detail. Where relevant, preserve the **+** marker distinguishing a second fight from the first. Keep cross-run trends in Overall Stats rather than adding them to a specific run recap. Omit zero rows only where requested (such as Combats and Path Choices), not across every report.
- Keep success quiet. Do not leave a banner on the main menu for a finished run merely because the save dropped Undo history. A completed recap gets a small badge only for the content that is actually missing (e.g. incomplete replay); no badge for a complete recap. A genuine active-save failure still needs a distinct actionable warning. Check complete, partial, and failure states and reload when persistence is involved.

## Menus and title

- Preserve existing tab names, order and styling when adding functionality under them, unless the request explicitly changes those. When the title image or animation changes across sizes, anchor the subtitle to the displayed title rather than assuming both assets share the same height. Check mobile, desktop, and the still fallback when animation is involved.
