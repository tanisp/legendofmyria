const uint32 = value => Number.isInteger(value)&&value>=0&&value<=0xffffffff;

export function parseSeed(value) {
  if (value==null||value==='') return undefined;
  if (uint32(value)) return value;
  if (typeof value!=='string'||[...value].length>12) throw Error('Enter a seed of 1 to 12 characters.');
  const number=Number(value);
  return uint32(number)&&String(number)===value?number:value;
}

export function randomSeedValue(seed) {
  if (typeof seed==='number'||/^\d+$/.test(seed)&&uint32(Number(seed))) return Number(seed);
  let hash=2166136261;
  for (let i=0;i<seed.length;i++) hash=Math.imul(hash^seed.charCodeAt(i),16777619);
  return hash>>>0;
}

export function seedKey(seed) {
  if (typeof seed==='number') return String(seed);
  return 's'+seed.split('').map(unit=>unit.charCodeAt(0).toString(16).padStart(4,'0')).join('');
}

export function runId(run) {
  return `${seedKey(run.seed)}:${run.startedAt??run.finishedAt}`;
}
