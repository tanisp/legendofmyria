# Outcome music processing

Victory and defeat alone use `createOutcomeDynamics` from `public/outcome-dynamics.js`:

`original media → compressor → makeup trim → existing track fade → Music / 3 → Master`

The track fade targets `2 * 10 ** (5 / 20)` (about 3.557), exactly +5 dB over the preceding 2x gain. The native Web Audio compressor uses a −10 dB threshold, 6 dB knee, 2:1 ratio, 10 ms attack and 250 ms release. A −2 dB trim approximately offsets its automatic makeup gain; it is not another loudness boost. Compression is before the existing controls so their settings do not change the compressor's operating level.

If the compressor API is missing or initialization fails, the track bypasses this processing and retains the previous measured 2x gain. Partially initialized nodes are disconnected. Track cleanup also disconnects the processing nodes. Returning between an active result and its direct recap keeps the same track and processor; it does not recreate or reset either.

Normal music and SFX bypass this processor. The existing `(min-width:900px) and (pointer:fine)` music eligibility policy remains unchanged; narrow-phone checks do not establish music playback support.

## Validation reference

Measured in Chromium using the production module, the verified public recordings, maximum Master/Music, and the existing fade-in. FFmpeg measured the rendered float audio, including native makeup and the compensating trim:

| Music | Whole LUFS | First 10 seconds LUFS | True peak dBTP |
| --- | ---: | ---: | ---: |
| Victory, preceding 2x | −23.8 | −22.9 | −4.8 |
| Victory, preceding +3 dB/compressed | −21.0 | −20.0 | −3.6 |
| Victory, Beta v699 | −19.0 | −18.0 | −1.6 |
| Defeat, preceding 2x | −23.5 | −22.9 | −6.2 |
| Defeat, preceding +3 dB/compressed | −20.6 | −20.0 | −4.6 |
| Defeat, Beta v699 | −18.6 | −18.0 | −2.6 |

Normal soundtrack whole-file levels at these settings were approximately −20.5 to −18.7 LUFS. Beta v699 adds exactly 2 dB after the preceding compressed version, reaching the louder end of this range. The same gentle compressor parameters suffice, with no additional peak processing. The openings are louder than many normal-track intros. Whole-track loudness range changed from 8.4 to 8.0 LU for victory and 6.8 to 6.4 LU for defeat. Maximum-slider mixes of the actual result → recap → return → Sound UI sequence (hover, click and overlapping transition cues) peaked at −1.6/−2.6 dBTP for victory/defeat. Shifting that captured timing pattern onto each music peak as an explicit stress check peaked at −1.4/−2.3 dBTP. These tested mixes retain at least 1 dB margin; this is not a guarantee about every simultaneous cue or native implementation. The local route could not seek the fulfilled MP3, so the peak-aligned case is an offline replay of the measured cue sequence, not a real-time late-song interaction.

These are rendered-output measurements, not an actual iPhone listening test. Native implementations may differ; validate an actual supported device before treating subjective transparency or device output as confirmed. Original recordings are unchanged, and no derivative or additional gain should be applied on top of this path.
