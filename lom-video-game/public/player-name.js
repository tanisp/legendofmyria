export const playerNameLimit = 24;

export function multiplayerName(input) {
  if (typeof input !== 'string') return null;
  const name = input.trim().normalize('NFC');
  return name.length && name.length <= playerNameLimit && !/[\p{Cc}\p{Cf}]/u.test(name) ? name : null;
}
