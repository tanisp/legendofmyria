# Browser QA for visible game changes

Adapted from [OpenAI Game Playtest](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md). This is a short technical fixture check, not a campaign playtest.

1. Start the intended build with a clean profile and a disposable save or synthetic recap; never use a player's production save as the test fixture. Reproduce the exact user-visible state on the reported device class before changing it.
2. Use the existing browser harness or Playwright if available. Capture the same fixture before and after at the relevant phone and desktop viewports (e.g. 390 and 1440 CSS px when those represent the reported case). Inspect the screenshot, not just a passing selector; use computed geometry or input assertions for behavior screenshots cannot prove.
3. Exercise the user action and check its after-state. For overflow controls, test initial visibility, touch scrolling, the far end, restoring focus or selection, and wide layouts with no overflow. For sticky section navigation, the heading must remain visible and focus reachable after a jump. For controls, verify changing and restoring a selection. Test only the states affected by the patch.
4. Report the observed result and the limit of the proof. Browser emulation can confirm clipping, overflow, scroll, focus and layout behavior. It does not show whether a player on an actual phone notices a hint; don't call it an iPhone test unless one was used.
