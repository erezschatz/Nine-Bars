// The draft (docs/SPEC.md §3): gestures read into entries and a board.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addGesture, readDraft, type Gesture } from '../src/draft.ts';
import type { GameEvent } from '../src/entries.ts';
import { emptyGame, foldLog, sealIssues } from '../src/fold.ts';
import { namedBatter } from '../src/state.ts';
import { adv, pa, pitches, quietInnings } from './build.ts';
import { auto, double, gameOf, idAt, loaded, out, pitch, read, single, to, triple, walk } from './gestures.ts';

test('an empty draft is the sealed board with the batter at the plate', () => {
  const draft = read(gameOf(double));
  assert.deepEqual(draft.chips, [
    { chip: 2, player: 'a1', at: 2, auto: false, from: null, scored: false },
    { chip: 0, player: 'a2', at: 0, auto: false, from: null, scored: false },
  ]);
  assert.deepEqual([draft.outs, draft.count, draft.prompt], [0, { balls: 0, strikes: 0 }, 'next-batter']);
});

test('four balls put the batter on first and move the forced runners', () => {
  const draft = read(gameOf(...loaded), pitch('bbbb'));
  assert.deepEqual(draft.at, { 0: 1, 1: 2, 2: 3, 3: 4 });
  assert.deepEqual(draft.autos, [3, 2, 1]);
  assert.deepEqual(draft.advances, [[auto(3, 4), auto(2, 3), auto(1, 2)]]);
  const { state, last } = draft.seal();
  assert.equal(last, 'walk');
  assert.equal(state.score.away, 1);
});

test('a walk leaves a runner who is not forced', () => {
  assert.deepEqual(read(gameOf(double), pitch('bbbb')).at, { 0: 1, 2: 2 });
});

test('three strikes retire the batter, and a foul with two strikes changes nothing', () => {
  const two = read(gameOf(), pitch('cff'));
  assert.deepEqual([two.count, two.at], [{ balls: 0, strikes: 2 }, { 0: 0 }]);
  const three = read(gameOf(), pitch('cffs'));
  assert.deepEqual([three.outs, three.at, three.seal().last], [1, { 0: 'OUT' }, 'strikeout']);
});

test('the batter landing moves the runners he forces, on any base', () => {
  const both = gameOf(triple, single);
  assert.deepEqual(read(both, to(0, 1)).at, { 0: 1, 1: 2, 3: 3 });
  assert.deepEqual(read(both, to(0, 2)).at, { 0: 2, 1: 3, 3: 4 });
  assert.deepEqual(read(gameOf(triple), to(0, 2)).at, { 0: 2, 3: 3 }, 'a runner held on third on a double');
  const homer = read(gameOf(...loaded), to(0, 4));
  assert.deepEqual([homer.seal().state.score.away, homer.seal().last], [4, 'home-run']);
});

test('a runner the chain moved and the scorer sends further is the scorer\'s advance', () => {
  const draft = read(gameOf(single), to(0, 1), to(1, 3));
  assert.deepEqual(draft.advances, [[adv(0, 0, 1), adv(1, 1, 3, 'discretionary')]]);
  assert.deepEqual(draft.autos, []);
  assert.equal(draft.seal().last, 'single');
});

test('a batter who takes second on the throw has a single, and pushes the runner on', () => {
  const draft = read(gameOf(single), to(0, 1), to(0, 2));
  assert.deepEqual(draft.at, { 0: 2, 1: 3 });
  assert.equal(draft.seal().last, 'single');
});

test('a runner forced out is a force and the batter\'s a fielder\'s choice, in either order', () => {
  for (const gestures of [[out(1), to(0, 1)], [to(0, 1), out(1)]]) {
    const draft = read(gameOf(single), gestures);
    assert.deepEqual(draft.at, { 0: 1, 1: 'OUT' });
    assert.deepEqual(draft.advances[0].find(advance => advance.runner === 1), adv(1, 1, 'OUT', 'forced'));
    assert.equal(draft.seal().last, 'fielders-choice');
  }
});

test('two chips on one base are both moved when the batter needs it', () => {
  const corners = gameOf(triple, single);
  for (const landing of [3, 4] as const) {
    const draft = read(corners, to(1, 3), to(0, landing));
    assert.deepEqual([draft.at[3], draft.at[1]], [4, 4]);
    assert.equal(draft.seal().state.score.away, landing === 4 ? 3 : 2);
  }
  const second = read(gameOf(double, walk()), to(1, 2), to(0, 2));
  assert.deepEqual(second.at, { 0: 2, 1: 3, 2: 4 });
  second.seal();
  assert.deepEqual(read(corners, to(1, 3), to(0, 1)).at, { 0: 1, 1: 3, 3: 3 }, 'not reached, not moved');
});

test('an entry with no place in the log does not stop the scoring', () => {
  for (const bad of [null, { kind: 'PA' }, { ...gameOf()[0], id: 'x', seq: 2.5 }]) {
    const log = [...gameOf(double), bad as unknown as GameEvent];
    const draft = read(log, to(0, 1));
    assert.deepEqual(draft.entries.map(entry => [entry.id, entry.seq]), [['e3', 3]]);
    assert.deepEqual(sealIssues(log, draft.entries), []);
    assert.equal(foldLog([...log, ...draft.entries], emptyGame()).issues.length, 1);
  }
});

test('a double play is a force out only when the runner is out before the batter', () => {
  const ground = read(gameOf(single), out(1), out());
  const fly = read(gameOf(single), out(), out(1));
  assert.deepEqual([ground.outs, fly.outs], [2, 2]);
  // On the grounder the batter's move joins what came before it: one play, not a steal.
  assert.deepEqual(ground.advances, [[adv(1, 1, 'OUT', 'forced'), adv(0, 0, 'OUT')]]);
  assert.deepEqual(fly.advances, [[adv(0, 0, 'OUT'), adv(1, 1, 'OUT', 'discretionary')]]);
});

test('with the runner behind him already out, a runner is not forced', () => {
  const draft = read(gameOf(double, walk()), out(1), out(2), to(0, 1));
  assert.deepEqual(draft.advances[0].map(advance => advance.cause), ['forced', 'discretionary', 'fielderschoice']);
});

test('a run on a third out by force does not count; on a tag it does', () => {
  const twoOut = gameOf(triple, single, pa('ccc'), pa('ccc'));
  const force = read(twoOut, out(1), to(0, 1), to(3, 4));
  assert.deepEqual([force.prompt, force.outs, force.seal().state.score.away], ['end-inning', 3, 0]);
  const tag = read(twoOut, to(0, 1), to(3, 4), to(1, 3), out(1));
  assert.deepEqual([tag.prompt, tag.seal().state.score.away], ['end-inning', 1]);
});

test('a runner who moves before the next pitch makes a baserunning entry of his own', () => {
  const draft = read(gameOf(single), pitch('b'), to(1, 2), pitch('c'), to(0, 1));
  assert.deepEqual(draft.entries.map(entry => [entry.kind, entry.id, entry.seq]), [['BR', 'e3', 3], ['PA', 'e4', 4]]);
  assert.deepEqual(draft.advances, [[adv(1, 1, 2, 'stolen')], [adv(0, 0, 1)]]);
  const [steal] = draft.entries;
  assert.deepEqual(steal.kind === 'BR' && steal.timing, { pitchesThrown: 0, onPitch: true });
  assert.deepEqual(draft.at, { 0: 1, 1: 2 }, 'he stole second, so the single forces no one');
  draft.seal();
});

test('a chip keeps its name after a steal, and the entry names it by the base it holds', () => {
  const draft = read(gameOf(single), pitch('b'), to(1, 2), pitch('b'), to(0, 2), to(1, 4));
  assert.deepEqual(draft.advances[1], [adv(0, 0, 2), adv(2, 2, 4, 'discretionary')]);
  assert.equal(draft.seal().state.score.away, 1);
});

test('two runners put out in a half on the bases, with pitches between, are both counted', () => {
  const draft = read(gameOf(double, walk()), pitch('b'), out(2), pitch('b'), out(1), pitch('b'));
  assert.deepEqual([draft.outs, draft.prompt, draft.entries.map(entry => entry.kind)], [2, 'next-batter', ['BR', 'BR', 'PA']]);
});

test('a third out on the bases ends the half, and the batter leads off the next', () => {
  const sealed = gameOf(pa('ccc'), pa('ccc'), single);
  const draft = read(sealed, pitch('bb'), out(1));
  assert.deepEqual([draft.prompt, draft.outs, draft.batterStays], ['end-inning', 3, true]);
  assert.deepEqual(draft.half, { inning: 1, side: 'top' });
  assert.deepEqual(draft.entries.map(entry => entry.kind), ['BR']);
  assert.equal(draft.seal().state.battingSlot.away, 4);
  const gestures: Gesture[] = [...pitch('bb'), out(1)];
  assert.equal(addGesture(sealed, gestures, pitch('b')[0]), gestures, 'no pitch after it');
  // The same out with the batter then on first was a force: his turn is over.
  const force = read(sealed, pitch('bb'), out(1), to(0, 1));
  assert.deepEqual([force.batterStays, force.seal().state.battingSlot.away], [false, 5]);
});

test('a runner who goes on strike three or ball four moves on that play', () => {
  const caught = read(gameOf(single), pitch('ccc'), out(1));
  assert.deepEqual([caught.outs, caught.advances], [2, [[adv(1, 1, 'OUT', 'caught')]]]);
  assert.equal(caught.seal().last, 'strikeout');
  const further = read(gameOf(single), pitch('bbbb'), to(1, 3));
  assert.deepEqual(further.advances, [[adv(1, 1, 3, 'stolen')]]);
  assert.equal(further.seal().last, 'walk');
});

test('a batter who walks and goes on, or is put out after it, still walked', () => {
  const on = read(gameOf(single), pitch('bbbb'), to(0, 2));
  assert.deepEqual(on.at, { 0: 2, 1: 3 });
  assert.deepEqual([on.seal().last, on.seal().state.bases[2]], ['walk', 'a2']);
  const tagged = read(gameOf(), pitch('bbbb'), out());
  assert.deepEqual([tagged.outs, tagged.seal().last], [1, 'walk']);
});

test('a dropped third strike puts the batter on first, and is a strikeout', () => {
  const draft = read(gameOf(), pitch('ccs'), to(0, 1));
  assert.deepEqual([draft.outs, draft.at, draft.seal().last], [0, { 0: 1 }, 'strikeout']);
});

test('a gesture with nothing to act on leaves the draft as it was', () => {
  const refused = (sealed: GameEvent[], draft: Gesture[], gesture: Gesture) =>
    assert.equal(addGesture(sealed, draft, gesture), draft, JSON.stringify(gesture));
  refused(gameOf(), pitch('bbbb'), pitch('c')[0]);
  refused(gameOf(), [to(0, 1)], pitch('c')[0]);
  refused(gameOf(), [out()], out());
  refused(gameOf(), [out()], to(0, 1));
  refused(gameOf(), pitch('ccc'), out());
  refused(gameOf(), [to(0, 4)], out());
  refused(gameOf(triple), [to(3, 4)], out(3));
  refused(gameOf(), [to(0, 2)], to(0, 1));
  refused(gameOf(), [], out(1));
  const over = gameOf(...quietInnings(8), pa('ccc'), pa('ccc'), pa('ccc'), pa('', adv(0, 0, 4)));
  assert.equal(foldLog(over, emptyGame()).state.prompt, 'end-game');
  refused(over, [], pitch('b')[0]);
  assert.deepEqual([readDraft(over, [], idAt).chips, readDraft(over, [], idAt).entries], [[], []]);
});

test('an illegal draft is read as it stands, and the seal says why', () => {
  const sealed = gameOf(triple, double);
  const draft = read(sealed, to(2, 3), to(0, 1));
  assert.deepEqual(draft.at, { 0: 1, 2: 3, 3: 3 });
  assert.deepEqual(sealIssues(sealed, draft.entries).map(issue => issue.message), [
    'the runner from second and the runner from third are both on third',
  ]);
});

test('winning run in the ninth: the prompt is end-game', () => {
  const ninth = gameOf(...quietInnings(8), pa('ccc'), pa('ccc'), pa('ccc'), triple);
  const hit = read(ninth, to(0, 1), to(3, 4));
  assert.deepEqual([hit.prompt, hit.batterStays], ['end-game', false]);
});

test('a game that ends on the bases has no next time for the batter to lead off', () => {
  const steal = read(gameOf(...quietInnings(8), pa('ccc'), pa('ccc'), pa('ccc'), triple), pitch('b'), to(3, 4));
  const caught = read(gameOf(...quietInnings(7), pa('ccc'), pa('ccc'), pa('ccc'), pa('', adv(0, 0, 4)), pa('ccc'), pa('ccc'), pa('ccc'), pa('ccc'), pa('ccc'), single), pitch('b'), out(1));
  for (const draft of [steal, caught]) {
    assert.deepEqual([draft.prompt, draft.batterStays, draft.entries.map(entry => entry.kind)], ['end-game', false, ['BR']]);
    draft.seal();
  }
});

// The board is drawn from the chips and sealed from the fold: they have to agree. Every
// draft of three gestures over several boards, wherever it could be sealed.
test('the chips stand where the fold puts them', () => {
  const chips = [0, 1, 2, 3] as const;
  const all: Gesture[] = [
    ...pitch('b'), ...pitch('c'), ...chips.map(chip => out(chip)),
    ...chips.flatMap(chip => ([1, 2, 3, 4] as const).map(base => to(chip, base))),
  ];
  let compared = 0;
  for (const sealed of [gameOf(), gameOf(single), gameOf(triple, single), gameOf(...loaded)]) {
    for (const start of [[], pitch('bbb'), pitch('cc')]) {
      for (const a of all) for (const b of all) for (const c of all) {
        const gestures = [a, b, c].reduce((draft, next) => addGesture(sealed, draft, next), start as Gesture[]);
        const draft = readDraft(sealed, gestures, idAt);
        const open = draft.entries.at(-1);
        const { state, issues } = foldLog([...sealed, ...draft.entries], emptyGame());
        const unfinished = issues.length === 1 && issues[0].seq === open?.seq && /no result: no batter/.test(issues[0].message);
        if (draft.prompt !== 'next-batter' || (issues.length > 0 && !unfinished)) continue;
        for (const base of [1, 2, 3] as const) {
          const there = draft.chips.find(chip => chip.at === base)?.player ?? null;
          assert.equal(state.bases[base], there, JSON.stringify(gestures));
        }
        assert.equal(state.outs, draft.outs, JSON.stringify(gestures));
        compared += 1;
      }
    }
  }
  assert.ok(compared > 10000, `${compared} compared`);
});

test('on deck is who comes to the plate once the batter is done', () => {
  const upNext = (sealed: GameEvent[], ...gestures: Gesture[][]) => {
    const draft = read(sealed, ...gestures);
    return [draft.onDeck, namedBatter(foldLog([...sealed, ...draft.entries], emptyGame()).state)];
  };
  const flyOut = pa('', adv(0, 0, 'OUT'));
  assert.equal(read(gameOf()).onDeck, 'a2');
  assert.equal(read(gameOf(single), pitch('b'), to(1, 2)).onDeck, 'a3', 'the batter is still up');
  assert.deepEqual(upNext(gameOf(), [to(0, 1)]), ['a2', 'a2']);
  const twoOut = gameOf(single, flyOut, flyOut);
  assert.deepEqual(upNext(twoOut, [out()]), ['h1', 'h1']);
  assert.deepEqual(upNext(twoOut, pitch('b'), [out(1)]), ['h1', 'h1'], 'the batter who stays is not up next');
  const homers = gameOf(...Array.from({ length: 8 }, () => pa('', adv(0, 0, 4))));
  assert.equal(read(homers).onDeck, 'a1', 'the first bats after the ninth');
});

test('no one is on deck when the play ends the game', () => {
  const flyOut = pa('', adv(0, 0, 'OUT'));
  const ninth = gameOf(...quietInnings(8), flyOut, flyOut, flyOut);
  assert.notEqual(read(ninth).onDeck, null);
  const walkOff = read(ninth, to(0, 4));
  assert.deepEqual([walkOff.prompt, walkOff.onDeck], ['end-game', null]);
  assert.equal(read(walkOff.seal().log).onDeck, null);
});

test('a pitch waits until the runners before it are sorted out', () => {
  const two = gameOf(double, walk());
  const crowded = [...pitch('b'), to(1, 2)];
  assert.equal(addGesture(two, crowded, pitch('b')[0]), crowded);
  assert.match(sealIssues(two, readDraft(two, crowded, idAt).entries)[0].message, /both on second/);
  const passed = [...pitch('b'), to(1, 3)];
  assert.equal(addGesture(two, passed, pitch('b')[0]), passed);
  const steal = read(two, crowded, to(2, 3), pitch('b'), to(0, 1));
  assert.deepEqual([steal.at, steal.entries.map(entry => entry.kind)], [{ 0: 1, 1: 2, 2: 3 }, ['BR', 'PA']]);
  steal.seal();
  const caught = read(two, crowded, out(1), pitch('b'), to(0, 1), out(2));
  assert.deepEqual([caught.at, caught.outs], [{ 0: 1, 1: 'OUT', 2: 'OUT' }, 2]);
  caught.seal();
});

test('a runner the chain moved is put back when he is sent to the base he left', () => {
  const at = (sealed: GameEvent[], ...gestures: Parameters<typeof read>[1][]) => read(sealed, ...gestures).at;
  const full = gameOf(...loaded);
  assert.deepEqual(at(full, to(0, 1)), { 0: 1, 1: 2, 2: 3, 3: 4 });
  // Those ahead who went because he was coming go back with him; those behind do not.
  assert.deepEqual(at(full, to(0, 1), to(1, 1)), { 0: 1, 1: 1, 2: 2, 3: 3 });
  assert.deepEqual(at(full, to(0, 1), to(2, 2)), { 0: 1, 1: 2, 2: 2, 3: 3 });
  assert.deepEqual(at(full, to(0, 1), to(3, 3)), { 0: 1, 1: 2, 2: 3, 3: 3 });
  assert.deepEqual(at(full, pitch('bbbb'), to(3, 3)), { 0: 1, 1: 2, 2: 3, 3: 3 });
  // One the batter forces anyway stays where he was sent.
  assert.deepEqual(at(full, to(0, 2), to(1, 1)), { 0: 2, 1: 1, 2: 3, 3: 4 });
  // Put back, then out: the force at home.
  const forced = read(full, to(0, 1), to(3, 3), out(3));
  assert.deepEqual([forced.at, forced.outs, forced.seal().last], [{ 0: 1, 1: 2, 2: 3, 3: 'OUT' }, 1, 'fielders-choice']);
  assert.deepEqual(forced.seal().state, read(full, to(0, 1), out(3)).seal().state);
});

test('a runner put back leaves a draft that says who is in the way', () => {
  const back = read(gameOf(single), to(0, 1), to(1, 1));
  assert.match(sealIssues(gameOf(single), back.entries)[0].message, /the batter and the runner from first are both on first/);
  assert.deepEqual(back.chips.map(({ auto, from }) => [auto, from]), [[false, null], [false, null]]);
  assert.deepEqual(read(gameOf(single), to(0, 1)).chips[0], { chip: 1, player: 'a1', at: 2, auto: true, from: 1, scored: false });
  // The batter going on takes him along again.
  assert.deepEqual(read(gameOf(single), to(0, 1), to(1, 1), to(0, 2)).at, { 0: 2, 1: 3 });
});

test('every runner put back stays where he was put, in any order', () => {
  const orders = [[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]] as const;
  const full = gameOf(...loaded);
  for (const landing of [1, 2, 3, 4] as const) {
    for (const order of orders) {
      let draft = [to(0, landing)];
      const put: number[] = [];
      for (const chip of order) {
        // One who went only because of a runner put back before him is back already.
        const from = readDraft(full, draft, idAt).chips.find(each => each.chip === chip)?.from;
        if (from) draft = addGesture(full, draft, to(chip, from));
        put.push(chip);
        const { chips } = readDraft(full, draft, idAt);
        for (const each of put) assert.equal(chips.find(({ chip: name }) => name === each)?.at, each, `${landing}: ${order}`);
      }
    }
  }
  const two = gameOf(double, walk());
  assert.deepEqual(read(two, to(0, 3), to(1, 1), to(1, 2), to(2, 2)).at, { 0: 3, 1: 2, 2: 2 }, 'moved on by hand, he stays there');
  assert.deepEqual(read(two, to(0, 2), to(1, 1), to(2, 2), to(0, 3)).at, { 0: 3, 1: 4, 2: 4 }, 'the batter going on takes them along');
});

test('a runner is never offered the base he stands on', () => {
  // The batter to first and on to second, the runner from first out between: the runner on
  // third did not have to go again.
  const settled = read(gameOf(double, walk()), to(0, 1), out(1), to(0, 2));
  assert.deepEqual(settled.chips[0], { chip: 2, player: 'a1', at: 3, auto: true, from: null, scored: false });
  const twice = read(gameOf(single), to(0, 1), to(0, 2));
  assert.deepEqual([twice.at, twice.chips[0].from], [{ 0: 2, 1: 3 }, 2]);
});

test('putting one back touches only those the same landing sent on because of him', () => {
  const full = gameOf(...loaded);
  const chips = (...gestures: Parameters<typeof read>[1][]) => Object.fromEntries(read(full, ...gestures).chips.map(({ chip, at, auto }) => [chip, `${at}${auto ? ' auto' : ''}`]));
  // Forced in by the batter's landing on first, he is home whatever happens on second.
  assert.deepEqual(chips(to(0, 1), to(0, 2), to(1, 2)), { 0: '2', 1: '2', 2: '3 auto', 3: '4 auto' });
  assert.deepEqual(chips(to(0, 1), to(0, 2), to(2, 3)), { 0: '2', 1: '3 auto', 2: '3', 3: '4 auto' });
  assert.deepEqual(chips(to(0, 1), to(0, 2), to(3, 3)), { 0: '2', 1: '3 auto', 2: '4 auto', 3: '3' });
  const thrownOut = [to(0, 1), out(2), to(0, 2), to(1, 2), out()];
  assert.equal(read(full, thrownOut).at[3], 4);
  // One confirmed or moved by hand still pushes the runner ahead of him.
  assert.deepEqual(chips(to(0, 1), to(1, 2), to(3, 3)), { 0: '1', 1: '2', 2: '3 auto', 3: '3' });
  assert.deepEqual(chips(to(0, 1), to(1, 2), to(2, 2)), { 0: '1', 1: '2', 2: '2', 3: '3' });
  // One who did not have to go again keeps his outline.
  assert.deepEqual(chips(to(0, 1), out(1), to(0, 2), to(3, 3)), { 0: '2', 1: 'OUT', 2: '3 auto', 3: '3' });
});

test('who is ahead of one put back goes by where they stood, not by where they started', () => {
  const two = gameOf(double, walk());
  const chips = (...gestures: Parameters<typeof read>[1][]) => Object.fromEntries(read(two, ...gestures).chips.map(({ chip, at }) => [chip, at]));
  // The runner from first was sent past the one from second before the batter landed.
  assert.deepEqual(chips(to(1, 3), to(0, 2)), { 0: 2, 1: 4, 2: 3 });
  assert.deepEqual(chips(to(1, 3), to(0, 2), to(1, 3)), { 0: 2, 1: 3, 2: 3 }, 'no one is sent home by it');
  assert.deepEqual(chips(to(1, 3), to(0, 2), to(2, 2)), { 0: 2, 1: 3, 2: 2 }, 'he went only because the other was coming');
  assert.deepEqual(chips(to(1, 3), to(0, 3), to(1, 3)), { 0: 3, 1: 3, 2: 4 }, 'the batter on third sends him in either way');
});

test('the draft says what the play comes to, and the score with its runs', () => {
  const full = gameOf(walk());
  const before = foldLog(full, emptyGame()).state;
  const still = read(full);
  assert.deepEqual([still.play, still.score], [{ batter: namedBatter(before), result: null, outs: 0, batterOut: false, scored: [] }, before.score]);
  const loadedNow = gameOf(walk(), walk(auto(1, 2)), walk(auto(1, 2), auto(2, 3)));
  const forced = read(loadedNow, to(0, 1));
  assert.deepEqual(forced.play, { batter: 'a4', result: 'single', outs: 0, batterOut: false, scored: ['a1'] });
  assert.deepEqual(forced.score, { away: 1, home: 0 });
  assert.deepEqual(forced.chips.filter(chip => chip.scored).map(chip => chip.player), ['a1']);
  // Put out at the plate he is not in, and the score is as it was.
  const thrown = read(loadedNow, to(0, 1), out(3));
  assert.deepEqual([thrown.play.outs, thrown.play.scored, thrown.score.away], [1, [], 0]);
  assert.ok(thrown.chips.every(chip => !chip.scored));
});

test('a run stolen before the last pitch is part of what the play comes to', () => {
  const third = gameOf(triple);
  const { play, score, chips } = read(third, pitch('b'), to(3, 4), pitch('css'));
  assert.deepEqual([play, score.away], [{ batter: 'a2', result: 'strikeout', outs: 1, batterOut: true, scored: ['a1'] }, 1]);
  assert.ok(chips.find(chip => chip.player === 'a1')?.scored);
});

test('a run that does not count is not said to be in', () => {
  const twoOut = gameOf(pa('sss'), pa('sss'), walk(), walk(auto(1, 2)), walk(auto(1, 2), auto(2, 3)));
  const { play, score, chips } = read(twoOut, to(0, 1), out(1));
  assert.deepEqual([play.outs, play.scored, score.away], [1, [], 0]);
  const home = chips.find(chip => chip.at === 4);
  assert.deepEqual([home?.player, home?.scored], ['a3', false]);
});

test('the one out of a strikeout is the batter\'s only when he is out', () => {
  const on = gameOf(walk());
  const is = (...taps: Parameters<typeof read>[1][]) => { const { outs, batterOut, result } = read(on, ...taps).play; return [result, outs, batterOut]; };
  assert.deepEqual(is(pitch('sss')), ['strikeout', 1, true]);
  assert.deepEqual(is(pitch('sss'), to(0, 1), out(1)), ['strikeout', 1, false]);
  assert.deepEqual(is(pitch('s'), out(1), pitch('ss'), to(0, 1)), ['strikeout', 1, false]);
  assert.deepEqual(is(pitch('sss'), out(1)), ['strikeout', 2, true]);
  assert.deepEqual(is(to(0, 1), out(0)), ['single', 1, false], 'a single, and out going on');
});
