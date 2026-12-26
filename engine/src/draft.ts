// The draft (docs/SPEC.md §3): the scorer's gestures since the last seal, read into the
// entries they would seal and the board as it stands. A gesture is a physical fact: a
// pitch, a chip moved to a base, a chip put out. What it means (which runners are forced,
// whether an out was a force, whether a runner stole or moved on the hit) is read here,
// each time, and never stored.

import { countEnds, countOf, type Count, type PitchOutcome } from './count.ts';
import { deriveResult, type PlateAppearanceResult } from './derive.ts';
import type { Advance, AdvanceCause, BaserunningEvent, EventId, GameEvent, PlateAppearanceEvent, PlayerId, Runner } from './entries.ts';
import { applyEvent, emptyGame, foldLog, lastSeq } from './fold.ts';
import { forceChain, type Bases } from './force.ts';
import { battingSide, batterUp, namedBatter, slotAfter, type GameState, type HalfInning } from './state.ts';

// A chip is named by the base it held when the draft began, 0 for the batter, and keeps
// that name until the seal, wherever it goes.
export type Gesture =
  | { kind: 'pitch'; outcome: PitchOutcome }
  | { kind: 'move'; chip: Runner; to: 1 | 2 | 3 | 4 }
  | { kind: 'out'; chip: Runner };

export interface DraftChip {
  chip: Runner;
  player: PlayerId | null;
  at: 0 | 1 | 2 | 3 | 4 | 'OUT';
  auto: boolean; // the force chain moved it last, and the scorer has not confirmed it
  from: 1 | 2 | 3 | null; // for such a chip, the base it left and can be sent back to
  scored: boolean; // his run is in, and counts
}

// What the draft comes to, as it stands.
export interface PlayRead {
  batter: PlayerId | null;
  result: PlateAppearanceResult | null; // null while his turn has none
  outs: number; // the outs made in it
  batterOut: boolean; // one of them is the result's own: he struck out, or was put out, and is not on a base
  scored: (PlayerId | null)[]; // who scored each run that counts
}

export interface DraftRead {
  entries: GameEvent[]; // what sealing would add to the log
  chips: DraftChip[]; // every chip of the draft, those out or home included; lead runner first
  half: HalfInning; // the half being played, also once its third out is made
  outs: number; // 0–3
  score: GameState['score']; // with the draft's runs
  play: PlayRead;
  count: Count; // of the pitches entered, also once they have ended the plate appearance
  prompt: GameState['prompt'];
  batterStays: boolean; // the half ended on the bases, and another follows: the batter leads off his side's next one (§4.5)
  onDeck: PlayerId | null; // who comes to the plate after this batter: the other side's, once the half is over
}

// The ids are the caller's: the engine makes none, since a real one needs a clock and a
// random number.
export function readDraft(sealed: GameEvent[], gestures: Gesture[], idAt: (seq: number) => EventId): DraftRead {
  const reading = new Reading(foldLog(sealed, emptyGame()).state, lastSeq(sealed), idAt);
  for (const gesture of gestures) reading.take(gesture);
  return reading.result();
}

// The draft with one more gesture, or the same draft when the gesture has nothing to act
// on: a pitch after the plate appearance is over, a chip already out, a chip sent back.
export function addGesture(sealed: GameEvent[], gestures: Gesture[], gesture: Gesture): Gesture[] {
  const reading = new Reading(foldLog(sealed, emptyGame()).state, 0, () => '');
  for (const earlier of gestures) reading.take(earlier);
  return reading.take(gesture) ? [...gestures, gesture] : gestures;
}

interface Piece extends Omit<DraftChip, 'from' | 'scored'> {
  runner: Runner; // the base it held when the entry being read began, as an advance names it
  settled: DraftChip['at']; // where he stands if the chain's last word on him is taken back
  autoThere: boolean; // whether an earlier landing had sent him there
  stood: number; // the base he stood on when the batter last landed
  landing: number; // which landing of the batter's the chain last moved him for
}

// An advance before its cause is known: that can depend on what follows it in the play.
type Move = Omit<Advance, 'cause'>;

class Reading {
  private readonly before: GameState; // the sealed state
  private state: GameState; // with the draft's finished baserunning entries folded in
  private readonly seq: number;
  private readonly idAt: (seq: number) => EventId;
  private readonly pieces: Piece[] = [];
  private readonly baserunning: BaserunningEvent[] = [];
  private readonly ranHome: (PlayerId | null)[] = []; // who scored in those
  private readonly pitches: PlateAppearanceEvent['pitches'] = [];
  private landings = 0; // of the batter's chip
  private moves: Move[] = []; // since the last pitch, or since the plate appearance ended

  constructor(before: GameState, last: number, idAt: (seq: number) => EventId) {
    this.before = before;
    this.state = before;
    this.seq = last;
    this.idAt = idAt;
    if (before.prompt === 'end-game') return;
    for (const base of [3, 2, 1] as const) {
      const player = before.bases[base];
      if (player !== null) this.pieces.push({ chip: base, runner: base, player, at: base, auto: false, settled: base, autoThere: false, stood: 0, landing: 0 });
    }
    this.pieces.push({ chip: 0, runner: 0, player: namedBatter(before), at: 0, auto: false, settled: 0, autoThere: false, stood: 0, landing: 0 });
  }

  // Whether the gesture had anything to act on.
  take(gesture: Gesture): boolean {
    if (this.before.prompt === 'end-game') return false;
    if (gesture.kind === 'pitch') return this.pitch(gesture.outcome);
    const piece = this.pieces.find(each => each.chip === gesture.chip);
    if (piece === undefined) return false;
    return gesture.kind === 'out' ? this.putOut(piece) : this.move(piece, gesture.to);
  }

  result(): DraftRead {
    const entries: GameEvent[] = [...this.baserunning];
    let state = this.state;
    const scored = [...this.ranHome];
    let result: PlayRead['result'] = null;
    let outs = this.before.outs + this.baserunning.reduce((sum, entry) => sum + outsOf(entry.advances), 0);
    const fold = (entry: GameEvent) => {
      const applied = applyEvent(state, entry);
      entries.push(entry);
      state = applied.state;
      outs += applied.outs;
      scored.push(...applied.scored);
    };
    // Runners who moved while the batter is still up make a baserunning entry; once he
    // has moved, or the count has ended his turn, they moved on his play.
    const ended = this.appearanceEnded();
    if (!ended && this.moves.length > 0) fold(this.baserunningEntry());
    // A half, or a game, that ended on the bases discards the batter's turn (§4.5).
    const discarded = !ended && state.prompt !== 'next-batter' && entries.length > 0;
    if (!discarded && this.before.prompt !== 'end-game') {
      const seq = this.seq + entries.length + 1;
      const turn: PlateAppearanceEvent = { kind: 'PA', id: this.idAt(seq), seq, pitches: [...this.pitches], advances: ended ? this.advances() : [] };
      fold(turn);
      result = deriveResult(turn);
    }
    return {
      entries,
      chips: this.pieces.map(({ chip, player, at, auto, settled }) => ({
        chip, player, at, auto,
        from: auto && settled !== at ? settled as 1 | 2 | 3 : null,
        scored: at === 4 && scored.includes(player),
      })),
      half: this.before.half,
      outs,
      score: state.score,
      play: { batter: this.batter?.player ?? null, result, outs: outs - this.before.outs, batterOut: (result === 'out' || result === 'strikeout') && this.batter.at === 'OUT', scored },
      count: countOf(this.pitches),
      prompt: state.prompt,
      batterStays: discarded && state.prompt === 'end-inning',
      onDeck: this.onDeck(state),
    };
  }

  // `after` is the state the draft leaves. No one is on deck when the game ends with it,
  // or when the player due is a chip already.
  private onDeck(after: GameState): PlayerId | null {
    if (after.prompt === 'end-game') return null;
    const side = battingSide(this.before.half);
    const next = after.prompt === 'end-inning'
      ? batterUp(after)
      : this.before.lineups[side][slotAfter(this.before.battingSlot[side]) - 1]?.player ?? null;
    return this.pieces.some(({ player }) => player === next) ? null : next;
  }

  private pitch(outcome: PitchOutcome): boolean {
    if (this.appearanceEnded()) return false;
    if (this.moves.length > 0) {
      const entry = this.baserunningEntry();
      const { state, issues, scored } = applyEvent(this.state, entry);
      if (state.prompt !== 'next-batter') return false; // the half is over: no one is up
      // Two runners on one base, or one past another: the pitch would close an entry no
      // seal takes, so it waits until the scorer has sorted them out.
      if (issues.length > 0) return false;
      this.baserunning.push(entry);
      this.ranHome.push(...scored);
      this.state = state;
      this.moves = [];
      for (const piece of this.pieces) {
        if (piece.at === 1 || piece.at === 2 || piece.at === 3) piece.runner = piece.at;
      }
    }
    this.pitches.push({ outcome });
    if (this.count() === 'strikeout') this.batter.at = 'OUT';
    if (this.count() === 'walk') {
      this.pushForced(1);
      this.batter.at = 1;
    }
    return true;
  }

  private move(piece: Piece, to: 1 | 2 | 3 | 4): boolean {
    // A strikeout may still be a dropped third strike: his advance overrides the out (§2.7).
    if (piece === this.batter && this.count() === 'strikeout' && !this.batterMoved()) piece.at = 0;
    // Sent to the base the chain already moved him to, he is confirmed there: the forced
    // advance stands, and what happens to him next happens from that base.
    if (piece.auto && piece.at === to) {
      piece.auto = false;
      piece.settled = to;
      return true;
    }
    if (piece.auto && piece.settled === to) {
      this.putBack(piece);
      return true;
    }
    if (piece.at === 'OUT' || piece.at >= to) return false;
    this.startOf(piece);
    const landing = piece === this.batter;
    if (landing) this.pushForced(to);
    this.push(piece, to);
    return true;
  }

  private putOut(piece: Piece): boolean {
    // Home on the force chain's word is not home on the scorer's: the force out at the
    // plate is tapped after the batter's chip as well as before it.
    if (piece.at === 'OUT' || (piece.at === 4 && !piece.auto)) return false;
    this.startOf(piece);
    this.push(piece, 'OUT');
    return true;
  }

  // Takes back what the chain did to this runner (§4.6). Those ahead of him whom the same
  // landing sent on are asked again whether they had to go, from the back: one who did
  // only because he was coming goes back too. No one else is touched, and no one is sent
  // further than he was. Who is ahead goes by where they stood when the batter landed: the
  // scorer may have moved one runner past another before it.
  private putBack(back: Piece): void {
    this.startOf(back);
    back.auto = false;
    const last = this.moves.findLast(move => move.runner === 0);
    // The highest base taken so far by the batter and the runners behind.
    let taken = Number((this.batter.at === 'OUT' ? last?.from : this.batter.at) ?? 0);
    const fromTheBack = this.pieces.filter(piece => piece !== this.batter).sort((a, b) => a.stood - b.stood || a.chip - b.chip);
    for (const piece of fromTheBack) {
      const ahead = fromTheBack.indexOf(piece) > fromTheBack.indexOf(back);
      if (piece.auto && ahead && piece.landing === back.landing) {
        const was = Number(piece.at);
        this.startOf(piece);
        if (Number(piece.at) <= taken) this.sendOn(piece, Math.min(taken + 1, was) as 2 | 3 | 4);
        else piece.auto = piece.autoThere;
      }
      if (piece.at !== 'OUT' && piece.at !== 4) taken = Math.max(taken, piece.at);
    }
  }

  // Makes the piece ready for the scorer's own advance. One the force chain moved is
  // theirs from where he was settled before it (§2.2). A batter who walked is given the advance
  // to first that the count alone gave him, since any advance of his overrides the count.
  private startOf(piece: Piece): void {
    if (piece.runner !== 0) {
      while (piece.at !== piece.settled) {
        const last = this.moves.findLastIndex(move => move.runner === piece.runner);
        piece.at = this.moves[last].from;
        this.moves.splice(last, 1);
      }
    } else if (piece.at === 1 && !this.batterMoved()) {
      this.moves.push({ runner: 0, from: 0, to: 1, origin: 'auto' });
    }
  }

  private push(piece: Piece, to: 1 | 2 | 3 | 4 | 'OUT'): void {
    this.moves.push({ runner: piece.runner, from: piece.at as Advance['from'], to, origin: 'human' });
    piece.at = to;
    piece.settled = to;
    piece.auto = false;
  }

  // The runners who must clear the way for the batter's chip, as the bases stand now. Two
  // chips may share a base in a draft (§3.1) where the chain knows one: the lead runner is
  // taken first, and the chain is run until no one is left to move. Every runner is
  // settled where he stands first: a batter who goes on to another base does so after the
  // runners he had pushed got there. Not at home: a run in on the machine's word can still
  // be put out, from the base he left for it.
  private pushForced(landing: 1 | 2 | 3 | 4): void {
    this.landings += 1;
    for (const piece of this.pieces) {
      if (piece.at === 4) continue;
      piece.settled = piece.at;
      piece.stood = Number(piece.at);
      piece.autoThere = piece.auto;
    }
    while (this.pushChain(landing));
  }

  private pushChain(landing: 1 | 2 | 3 | 4): boolean {
    const bases: Bases = { 1: null, 2: null, 3: null };
    const on = new Map<number, Piece>();
    for (const piece of this.pieces) {
      if (piece === this.batter || (piece.at !== 1 && piece.at !== 2 && piece.at !== 3)) continue;
      if (on.has(piece.at)) continue;
      bases[piece.at] = piece.player;
      on.set(piece.at, piece);
    }
    const chain = forceChain(bases, landing).reverse();
    for (const { from, to } of chain) {
      const piece = on.get(from);
      if (piece === undefined || to === 'OUT') continue;
      this.sendOn(piece, to as 2 | 3 | 4);
      piece.landing = this.landings;
    }
    return chain.length > 0;
  }

  private sendOn(piece: Piece, to: 2 | 3 | 4): void {
    this.moves.push({ runner: piece.runner, from: piece.at as Advance['from'], to, origin: 'auto' });
    piece.at = to;
    piece.auto = true;
  }

  private get batter(): Piece {
    return this.pieces[this.pieces.length - 1];
  }

  private batterMoved(): boolean {
    return this.moves.some(move => move.runner === 0);
  }

  private count(): 'walk' | 'strikeout' | null {
    return countEnds(this.pitches);
  }

  private appearanceEnded(): boolean {
    return this.count() !== null || this.batterMoved();
  }

  // Runners who moved with the batter still up. The gestures do not say why: an advance is
  // taken as a steal and an out as caught stealing, on the pitch just entered, or before
  // the first one when there is none (§3.4).
  private baserunningEntry(): BaserunningEvent {
    const seq = this.seq + this.baserunning.length + 1;
    const thrown = this.pitches.length;
    return {
      kind: 'BR', id: this.idAt(seq), seq,
      timing: thrown === 0 ? { pitchesThrown: 0, onPitch: false } : { pitchesThrown: thrown - 1, onPitch: true },
      advances: this.moves.map(move => ({ ...move, cause: move.to === 'OUT' ? 'caught' : 'stolen' })),
    };
  }

  // The play's advances with their causes.
  private advances(): Advance[] {
    const batters = this.moves.filter(move => move.runner === 0);
    // No out on a walk is a force. After a third strike there is one only when it was
    // dropped, and the batter ran.
    const running = this.count() === null || (this.count() === 'strikeout' && batters.length > 0);
    const forceOuts = running ? this.forceOuts() : new Set<Move>();
    const causeOf = (move: Move): AdvanceCause => {
      if (move.origin === 'auto' || forceOuts.has(move)) return 'forced';
      if (move === batters[0]) return move.to === 1 && forceOuts.size > 0 ? 'fielderschoice' : 'batted';
      if (this.count() === null) return 'discretionary';
      return move.to === 'OUT' ? 'caught' : 'stolen';
    };
    return this.moves.map(move => ({ ...move, cause: causeOf(move) }));
  }

  // The outs that were force plays: a runner who had to leave his base for the batter,
  // put out from it with no base taken in between. The force is off once the batter or a
  // runner behind him is out, and there is none beyond the next base: with the batter on
  // second or further, the runner was put out taking more than he was forced to.
  private forceOuts(): Set<Move> {
    const found = new Set<Move>();
    const landing = this.moves.find(move => move.runner === 0)?.to;
    if (landing !== 1 && landing !== 'OUT') return found;
    const bases = { ...this.state.bases };
    for (const move of this.moves) {
      if (move.to !== 'OUT') continue;
      if (move.runner === 0) break;
      const forced = forceChain(bases, 1).some(({ runner }) => runner === move.runner);
      if (forced && move.from === move.runner) found.add(move);
      bases[move.runner] = null;
    }
    return found;
  }
}

function outsOf(advances: Advance[]): number {
  return advances.filter(advance => advance.to === 'OUT').length;
}
