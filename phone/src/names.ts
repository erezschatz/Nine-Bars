// Whether a new name may be one already kept (docs/SPEC.md §7.1). It only decides whether
// to ask: a question too many costs a tap, and nothing is merged by it.

// "José  Ramírez Jr." and "jose ramirez jr" are the same name.
export function plain(name: string): string {
  return name.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
}

const SUFFIXES = ['jr', 'sr', 'ii', 'iii', 'iv'];

export function close(one: string, other: string): boolean {
  // "Jr." is left off as often as not, and is no one's last name.
  const words = (name: string) => plain(name).split(' ').filter((word, i) => i === 0 || !SUFFIXES.includes(word));
  const [a, b] = [words(one), words(other)];
  return a[0] !== '' && b[0] !== '' && (within(a, b) || within(b, a));
}

// Whether the first may be the second with something left out.
function within(short: string[], long: string[]): boolean {
  // Words are put together before they are compared, since "Bluejays" is written too.
  // "Yankes" and "New York Yankees"; "Schmoe" and "John Schmoo".
  const ends = long.map((_, end) => long.slice(0, end + 1));
  if (ends.some(part => part.some((_, from) => nearly(short.join(''), part.slice(from).join(''))))) return true;
  // "New Yankees" and "New York Yankees": each word is there, a different one for each.
  const left = [...long];
  const taken = (word: string) => {
    const at = left.includes(word) ? left.indexOf(word) : left.findIndex(each => nearly(word, each));
    return at !== -1 && left.splice(at, 1).length === 1;
  };
  if (short.every(taken)) return true;
  // "John Schmoo", "Jim Schmoe" and "J. Schmoo"; "E. Delacruz" and "Elly De La Cruz": the
  // last names nearly the same, and the first ones with the same letter.
  const last = short.slice(1).join('');
  return last !== '' && short[0][0] === long[0][0] && long.some((_, from) => from > 0 && nearly(last, long.slice(from).join('')));
}

// One letter wrong in a word of four, two in a longer name.
function nearly(a: string, b: string): boolean {
  return distance(a, b) <= Math.min(2, Math.floor(Math.min(a.length, b.length) / 4));
}

// How many slips make one the other: a letter too many, too few or wrong, or two swapped.
function distance(a: string, b: string): number {
  let before: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), swapped ? before[j - 2] + 1 : Infinity));
    }
    before = row;
    row = next;
  }
  return row[b.length];
}
