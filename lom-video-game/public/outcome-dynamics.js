// +3 dB over the previous 2x outcome gain. Originals stay at media volume 1.
export const outcomeMusicGain=2*10**(3/20);

export function createOutcomeDynamics(context,level) {
  const fallback=()=>({input:level,gain:2,disconnect(){}});
  if (typeof context.createDynamicsCompressor!=='function') return fallback();
  let compressor,trim;
  try {
    compressor=context.createDynamicsCompressor();
    compressor.threshold.value=-10;
    compressor.knee.value=6;
    compressor.ratio.value=2;
    compressor.attack.value=.01;
    compressor.release.value=.25;
    trim=context.createGain();
    // Offset the native compressor's automatic makeup, rather than double-boosting quiet passages.
    trim.gain.value=10**(-2/20);
    compressor.connect(trim);
    trim.connect(level);
    return {input:compressor,gain:outcomeMusicGain,disconnect(){compressor.disconnect();trim.disconnect();}};
  } catch {
    compressor?.disconnect();
    trim?.disconnect();
    // Older/limited audio implementations retain the prior measured 2x playback path.
    return fallback();
  }
}
