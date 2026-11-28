// client/src/utils/password.ts

const SETS = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnopqrstuvwxyz', '23456789', '!@#$%&*?']; // no look-alikes (O/0, l/1)

const randomInt = (max: number) => {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max; // avoids modulo bias
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % max;
};

// 12 chars, at least one from each set, shuffled
export function generatePassword(length = 12): string {
  const all = SETS.join('');
  const chars = [...SETS.map((s) => s[randomInt(s.length)]), ...Array.from({ length: length - SETS.length }, () => all[randomInt(all.length)])];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
