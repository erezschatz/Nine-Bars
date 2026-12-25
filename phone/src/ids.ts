// A new id: a ULID (docs/SPEC.md §7), 48 bits of the time and 80 random ones, in the 32
// digits of Crockford's alphabet.

const DIGITS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function newId(now = Date.now()): string {
  let time = '';
  for (let left = now; time.length < 10; left = Math.floor(left / 32)) time = DIGITS[left % 32] + time;
  let random = '';
  while (random.length < 16) random += DIGITS[Math.floor(Math.random() * 32)];
  return time + random;
}
